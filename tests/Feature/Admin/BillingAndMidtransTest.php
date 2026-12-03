<?php

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\LeaseStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Payment;
use App\Models\Setting;
use App\Models\User;
use App\Services\Billing\MidtransService;
use App\Services\Billing\PaymentSettlementService;
use Carbon\CarbonImmutable;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Support\Facades\Http;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
    config()->set('services.midtrans.server_key', 'SB-Mid-server-test-key');
    config()->set('services.midtrans.is_production', false);
});

test('staff can record manual cash payment and cancels pending midtrans payment', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $lease = Lease::factory()->create([
        'status' => LeaseStatus::Active,
        'deposit_paid' => 0,
        'created_by' => $staff->id,
    ]);

    $invoice = Invoice::factory()->create([
        'lease_id' => $lease->id,
        'tenant_id' => $lease->tenant_id,
        'type' => InvoiceType::Deposit,
        'amount' => 500_000,
        'total_amount' => 500_000,
        'status' => InvoiceStatus::PendingPayment,
    ]);

    $pendingMidtrans = Payment::factory()->create([
        'invoice_id' => $invoice->id,
        'method' => PaymentMethod::Midtrans,
        'amount' => 500_000,
        'status' => PaymentStatus::Pending,
    ]);

    $this->actingAs($staff)
        ->post(route('admin.invoices.record-payment', $invoice), [
            'method' => PaymentMethod::Cash->value,
            'amount' => 500_000,
            'notes' => 'Tunai ke penjaga',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Paid);
    expect($lease->fresh()->deposit_paid)->toBe(500_000);
    expect($pendingMidtrans->fresh()->status)->toBe(PaymentStatus::Cancelled);
});

test('midtrans snap creates token and webhook settles invoice idempotently', function (): void {
    Http::fake([
        'https://app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
            'token' => 'snap-token-123',
            'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-123',
        ], 201),
    ]);

    $invoice = Invoice::factory()->create([
        'amount' => 1_500_000,
        'total_amount' => 1_500_000,
        'status' => InvoiceStatus::Unpaid,
    ]);

    /** @var MidtransService $midtrans */
    $midtrans = app(MidtransService::class);
    $payment = $midtrans->createSnapTransaction($invoice);

    expect($payment->snap_token)->toBe('snap-token-123');
    expect($invoice->fresh()->status)->toBe(InvoiceStatus::PendingPayment);

    // Calling createSnapTransaction again reuses existing pending token
    $reusedPayment = $midtrans->createSnapTransaction($invoice->fresh());
    expect($reusedPayment->id)->toBe($payment->id);

    $grossAmount = '1500000.00';
    $statusCode = '200';
    $signature = hash('sha512', $payment->order_id.$statusCode.$grossAmount.'SB-Mid-server-test-key');

    $payload = [
        'order_id' => $payment->order_id,
        'status_code' => $statusCode,
        'gross_amount' => $grossAmount,
        'transaction_status' => 'settlement',
        'payment_type' => 'qris',
        'transaction_id' => 'mid-trx-001',
        'signature_key' => $signature,
    ];

    $this->postJson(route('webhooks.midtrans'), $payload)->assertOk();
    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Paid);
    expect($invoice->fresh()->paid_amount)->toBe(1_500_000);

    // Idempotency check: duplicate webhook must not double-credit paid_amount
    $this->postJson(route('webhooks.midtrans'), $payload)->assertOk();
    expect($invoice->fresh()->paid_amount)->toBe(1_500_000);
});

test('midtrans webhook rejects invalid signature with 403', function (): void {
    $this->postJson(route('webhooks.midtrans'), [
        'order_id' => 'KOS-1-123456',
        'status_code' => '200',
        'gross_amount' => '1500000.00',
        'transaction_status' => 'settlement',
        'signature_key' => 'invalid-signature',
    ])->assertForbidden();
});

test('monthly invoice generator and late fee command work without duplication', function (): void {
    $lease = Lease::factory()->create([
        'status' => LeaseStatus::Active,
        'due_day' => 10,
        'monthly_rent' => 1_200_000,
    ]);

    Setting::setValue('late_fee_enabled', 'true', 'billing');
    Setting::setValue('late_fee_type', 'fixed_per_day', 'billing');
    Setting::setValue('late_fee_amount', '10000', 'billing');
    Setting::setValue('late_fee_grace_days', '2', 'billing');

    /** @var PaymentSettlementService $service */
    $service = app(PaymentSettlementService::class);
    $today = CarbonImmutable::parse('2026-12-05', 'Asia/Jakarta');

    expect($service->generateMonthlyInvoices($today))->toBe(1);
    expect($service->generateMonthlyInvoices($today))->toBe(0);

    $invoice = Invoice::query()->where('lease_id', $lease->id)->firstOrFail();
    expect($invoice->due_date->toDateString())->toBe('2026-12-10');

    // 5 days past due_date (grace 2 days -> 3 late days * 10000 = 30000)
    $service->applyLateFees(CarbonImmutable::parse('2026-12-15', 'Asia/Jakarta'));

    expect($invoice->fresh())
        ->status->toBe(InvoiceStatus::Overdue)
        ->late_fee_amount->toBe(30_000)
        ->total_amount->toBe(1_230_000);
});

test('invoices can be filtered by date preset and custom date range', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    Invoice::factory()->create([
        'invoice_number' => 'INV-TODAY',
        'due_date' => now('Asia/Jakarta')->toDateString(),
    ]);

    Invoice::factory()->create([
        'invoice_number' => 'INV-OLD',
        'due_date' => '2025-01-15',
    ]);

    $this->actingAs($staff)
        ->get(route('admin.invoices.index', ['date_preset' => 'today']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('invoices.data', 1)
            ->where('invoices.data.0.invoice_number', 'INV-TODAY')
        );

    $this->actingAs($staff)
        ->get(route('admin.invoices.index', [
            'date_preset' => 'custom',
            'date_from' => '2025-01-01',
            'date_to' => '2025-01-31',
        ]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('invoices.data', 1)
            ->where('invoices.data.0.invoice_number', 'INV-OLD')
        );
});
