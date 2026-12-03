<?php

use App\Enums\InvoiceStatus;
use App\Enums\LeaseStatus;
use App\Enums\RoomStatus;
use App\Enums\UserRole;
use App\Enums\VisitStatus;
use App\Models\Announcement;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Payment;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\RoomVisit;
use App\Models\Tenant;
use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Support\Facades\Http;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('tenant can view portal dashboard with lease invoices announcements and submit ticket', function (): void {
    $tenantUser = User::factory()->tenant()->create();
    $tenantUser->assignRole(UserRole::Tenant->value);
    $tenant = Tenant::factory()->create(['user_id' => $tenantUser->id]);

    $roomType = RoomType::factory()->create();
    $room = Room::factory()->create(['room_type_id' => $roomType->id]);
    $lease = Lease::factory()->create([
        'tenant_id' => $tenant->id,
        'room_id' => $room->id,
        'status' => LeaseStatus::Active,
    ]);

    Invoice::factory()->create([
        'lease_id' => $lease->id,
        'tenant_id' => $tenant->id,
        'status' => InvoiceStatus::Unpaid,
        'total_amount' => 1500000,
    ]);

    Announcement::factory()->create(['published_at' => now()]);

    $this->actingAs($tenantUser)
        ->get(route('tenant.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('tenant/dashboard')
            ->where('activeLease.room_code', $room->code)
            ->has('invoices', 1)
            ->has('announcements', 1)
            ->where('can.view_invoices', true)
            ->where('can.create_ticket', true)
        );

    $this->actingAs($tenantUser)
        ->post(route('tenant.tickets.store'), [
            'title' => 'Lampu kamar redup',
            'category' => 'electrical',
            'description' => 'Lampu utama berkedip sejak kemarin malam.',
        ])
        ->assertRedirect();

    expect(Ticket::query()->where('tenant_id', $tenant->id)->count())->toBe(1);

    $this->actingAs($tenantUser)
        ->get(route('tenant.invoices.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('tenant/invoices')->has('invoices', 1));

    $this->actingAs($tenantUser)
        ->get(route('tenant.rooms.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('tenant/rooms')
            ->has('rooms', 1)
            ->has('rooms.0.facilities')
            ->has('rooms.0.inventories')
            ->has('roomTypes', 1)
        );

    $this->actingAs($tenantUser)
        ->get(route('tenant.tickets.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('tenant/tickets')->has('tickets', 1));

    $this->actingAs($tenantUser)
        ->get(route('tenant.announcements.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('tenant/announcements')->has('announcements', 1));

    $this->actingAs($tenantUser)
        ->get(route('tenant.profile'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('tenant/profile'));

    $this->actingAs($tenantUser)
        ->patch(route('tenant.profile.update'), [
            'name' => 'Penghuni Baru',
            'email' => $tenantUser->email,
            'phone' => '081234567890',
        ])
        ->assertRedirect();

    expect($tenantUser->fresh()?->name)->toBe('Penghuni Baru');
});

test('tenant can pay invoice with qris or virtual account via custom midtrans core api page', function (): void {
    config()->set('services.midtrans.server_key', 'SB-Mid-server-test-key');
    config()->set('services.midtrans.is_production', false);

    Http::fake([
        'https://api.sandbox.midtrans.com/v2/charge' => Http::sequence()
            ->push([
                'status_code' => '201',
                'transaction_id' => 'trx-qris-1',
                'payment_type' => 'qris',
                'qr_string' => '000201010212',
                'expiry_time' => now()->addMinutes(15)->format('Y-m-d H:i:s'),
                'actions' => [
                    [
                        'name' => 'generate-qr-code',
                        'method' => 'GET',
                        'url' => 'https://api.sandbox.midtrans.com/v2/qris/qr-code.png',
                    ],
                ],
            ])
            ->push([
                'status_code' => '201',
                'transaction_id' => 'trx-bca-1',
                'payment_type' => 'bank_transfer',
                'expiry_time' => now()->addHours(24)->format('Y-m-d H:i:s'),
                'va_numbers' => [
                    ['bank' => 'bca', 'va_number' => '12345678901'],
                ],
            ]),
        'https://api.sandbox.midtrans.com/v2/*/status' => Http::response([
            'status_code' => '200',
            'transaction_status' => 'settlement',
            'payment_type' => 'bank_transfer',
            'transaction_id' => 'trx-bca-1',
        ]),
    ]);

    $tenantUser = User::factory()->tenant()->create();
    $tenantUser->assignRole(UserRole::Tenant->value);
    $tenant = Tenant::factory()->create(['user_id' => $tenantUser->id]);

    $roomType = RoomType::factory()->create();
    $room = Room::factory()->create(['room_type_id' => $roomType->id]);
    $lease = Lease::factory()->create([
        'tenant_id' => $tenant->id,
        'room_id' => $room->id,
        'status' => LeaseStatus::Active,
    ]);

    $invoice = Invoice::factory()->create([
        'lease_id' => $lease->id,
        'tenant_id' => $tenant->id,
        'status' => InvoiceStatus::Unpaid,
        'total_amount' => 1000000,
        'paid_amount' => 0,
    ]);

    $this->actingAs($tenantUser)
        ->get(route('tenant.invoices.show-pay', $invoice))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('tenant/pay')
            ->where('channels.0.admin_fee', 7000)
            ->where('channels.1.admin_fee', 4000)
            ->where('channels.2.admin_fee', 4000)
        );

    // Charge QRIS (0.7% of 1,000,000 = 7,000)
    $this->actingAs($tenantUser)
        ->post(route('tenant.invoices.pay', $invoice), ['channel' => 'qris'])
        ->assertRedirect();

    $qrisPayment = Payment::query()->where('invoice_id', $invoice->id)->latest('id')->first();
    expect($qrisPayment?->payment_channel)->toBe('qris');
    expect($qrisPayment?->admin_fee)->toBe(7000);
    expect($qrisPayment?->amount)->toBe(1007000);
    expect($qrisPayment?->qris_url)->toBe('https://api.sandbox.midtrans.com/v2/qris/qr-code.png');

    // Switch to BCA VA (Rp 4,000)
    $this->actingAs($tenantUser)
        ->post(route('tenant.invoices.pay', $invoice), ['channel' => 'bca_va'])
        ->assertRedirect();

    $vaPayment = Payment::query()->where('invoice_id', $invoice->id)->latest('id')->first();
    expect($vaPayment?->payment_channel)->toBe('bca_va');
    expect($vaPayment?->admin_fee)->toBe(4000);
    expect($vaPayment?->amount)->toBe(1004000);
    expect($vaPayment?->va_number)->toBe('12345678901');

    // Check status -> settles invoice principal (1,000,000)
    $this->actingAs($tenantUser)
        ->post(route('tenant.invoices.check-status', $invoice))
        ->assertRedirect();

    expect($invoice->fresh()?->status)->toBe(InvoiceStatus::Paid);
    expect($invoice->fresh()?->paid_amount)->toBe(1000000);
});

test('tenant can schedule room visit with admin response and book available room via web', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $tenantUser = User::factory()->tenant()->create();
    $tenantUser->assignRole(UserRole::Tenant->value);
    $tenant = Tenant::factory()->create(['user_id' => $tenantUser->id]);

    $roomType = RoomType::factory()->create([
        'base_monthly_price' => 1500000,
        'deposit_amount' => 500000,
    ]);
    $room = Room::factory()->create([
        'room_type_id' => $roomType->id,
        'status' => RoomStatus::Available,
    ]);

    // 1. Schedule visit via web
    $this->actingAs($tenantUser)
        ->post(route('tenant.rooms.visit', $room), [
            'preferred_date' => now()->addDay()->toDateString(),
            'preferred_time' => '10:00',
            'notes' => 'Ingin lihat kamar pagi',
        ])
        ->assertRedirect();

    $visit = RoomVisit::query()->where('user_id', $tenantUser->id)->firstOrFail();
    expect($visit->status)->toBe(VisitStatus::Pending);

    // 2. Staff reschedules with reason + new estimated time
    $this->actingAs($staff)
        ->post(route('admin.visits.respond', $visit), [
            'status' => VisitStatus::Rescheduled->value,
            'rescheduled_date' => now()->addDays(2)->toDateString(),
            'rescheduled_time' => '15:30',
            'admin_notes' => 'Penjaga sedang mengantar tamu lain di jam 10:00.',
        ])
        ->assertRedirect();

    expect($visit->fresh()?->status)->toBe(VisitStatus::Rescheduled);
    expect($visit->fresh()?->rescheduled_time)->toBe('15:30');

    // 3. Tenant books available room via web -> auto-creates Lease & DP Invoice -> redirects to payment page
    $response = $this->actingAs($tenantUser)
        ->post(route('tenant.rooms.book', $room), [
            'check_in_date' => now()->addDays(3)->toDateString(),
            'notes' => 'Masuk awal bulan',
        ]);

    $dpInvoice = Invoice::query()->where('tenant_id', $tenant->id)->latest('id')->firstOrFail();
    $response->assertRedirect(route('tenant.invoices.show-pay', $dpInvoice));

    expect($room->fresh()?->status)->toBe(RoomStatus::Booked);
    expect($dpInvoice->total_amount)->toBe(500000);
});

test('owner staff and tenant can view digital receipt with proper authorization', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $tenantUser = User::factory()->tenant()->create();
    $tenantUser->assignRole(UserRole::Tenant->value);
    $tenant = Tenant::factory()->create(['user_id' => $tenantUser->id]);

    $otherTenantUser = User::factory()->tenant()->create();
    $otherTenantUser->assignRole(UserRole::Tenant->value);
    Tenant::factory()->create(['user_id' => $otherTenantUser->id]);

    $roomType = RoomType::factory()->create();
    $room = Room::factory()->create(['room_type_id' => $roomType->id]);
    $lease = Lease::factory()->create([
        'tenant_id' => $tenant->id,
        'room_id' => $room->id,
        'status' => LeaseStatus::Active,
    ]);
    $invoice = Invoice::factory()->paid()->create([
        'lease_id' => $lease->id,
        'tenant_id' => $tenant->id,
        'total_amount' => 1500000,
        'paid_amount' => 1500000,
    ]);
    $payment = Payment::factory()->cash()->create([
        'invoice_id' => $invoice->id,
        'amount' => 1500000,
        'recorded_by' => $staff->id,
    ]);

    $this->actingAs($staff)
        ->get(route('admin.payments.receipt', $payment))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/payments/receipt')
            ->where('receipt.is_valid', true)
            ->where('receipt.order_id', $payment->order_id)
        );

    $this->actingAs($tenantUser)
        ->get(route('tenant.payments.receipt', $payment))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('tenant/receipt')
            ->where('receipt.is_valid', true)
            ->where('receipt.invoice.invoice_number', $invoice->invoice_number)
        );

    $this->actingAs($otherTenantUser)
        ->get(route('tenant.payments.receipt', $payment))
        ->assertForbidden();

    $adminPdf = $this->actingAs($staff)
        ->get(route('admin.payments.receipt.pdf', $payment))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf');
    expect($adminPdf->getContent())->toStartWith('%PDF-1.4');

    $tenantPdf = $this->actingAs($tenantUser)
        ->get(route('tenant.payments.receipt.pdf', $payment))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf');
    expect($tenantPdf->getContent())->toStartWith('%PDF-1.4');

    $this->actingAs($otherTenantUser)
        ->get(route('tenant.payments.receipt.pdf', $payment))
        ->assertForbidden();
});
