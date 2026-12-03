<?php

namespace App\Services\Billing;

use App\Enums\InvoiceStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Invoice;
use App\Models\Payment;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class MidtransService
{
    public function __construct(
        protected PaymentSettlementService $settlementService,
    ) {}

    public function calculateAdminFee(int $baseAmount, string $channel): int
    {
        return match ($channel) {
            'qris' => (int) ceil($baseAmount * 0.007),
            'bca_va', 'bri_va' => 4000,
            default => throw new InvalidArgumentException('Metode pembayaran tidak didukung.'),
        };
    }

    public function createCoreApiCharge(Invoice $invoice, string $channel): Payment
    {
        if (! in_array($channel, ['qris', 'bca_va', 'bri_va'], true)) {
            throw new InvalidArgumentException('Metode pembayaran tidak didukung.');
        }

        return DB::transaction(function () use ($invoice, $channel): Payment {
            /** @var Invoice $lockedInvoice */
            $lockedInvoice = Invoice::query()
                ->with(['tenant.user', 'lease.room'])
                ->lockForUpdate()
                ->findOrFail($invoice->id);

            if (in_array($lockedInvoice->status, [InvoiceStatus::Paid, InvoiceStatus::Cancelled], true)) {
                throw new InvalidArgumentException('Tagihan sudah lunas atau dibatalkan.');
            }

            $remainingAmount = max(0, $lockedInvoice->total_amount - $lockedInvoice->paid_amount);
            if ($remainingAmount <= 0) {
                throw new InvalidArgumentException('Tidak ada sisa tagihan yang perlu dibayar.');
            }

            $adminFee = $this->calculateAdminFee($remainingAmount, $channel);
            $grossAmount = $remainingAmount + $adminFee;

            /** @var Payment|null $existingPending */
            $existingPending = $lockedInvoice->payments()
                ->where('method', PaymentMethod::Midtrans->value)
                ->where('payment_channel', $channel)
                ->where('status', PaymentStatus::Pending->value)
                ->where('amount', $grossAmount)
                ->where(function ($q): void {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->latest('id')
                ->first();

            if ($existingPending && ($existingPending->qris_url !== null || $existingPending->va_number !== null)) {
                return $existingPending;
            }

            $lockedInvoice->payments()
                ->where('method', PaymentMethod::Midtrans->value)
                ->where('status', PaymentStatus::Pending->value)
                ->update(['status' => PaymentStatus::Cancelled->value]);

            $orderId = 'KOS-'.$lockedInvoice->id.'-'.now()->timestamp.'-'.strtoupper(Str::random(4));
            $serverKey = (string) config('services.midtrans.server_key');

            if ($serverKey === '') {
                throw new RuntimeException('Konfigurasi MIDTRANS_SERVER_KEY belum diisi.');
            }

            $coreUrl = config('services.midtrans.is_production')
                ? 'https://api.midtrans.com/v2/charge'
                : 'https://api.sandbox.midtrans.com/v2/charge';

            $payload = [
                'transaction_details' => [
                    'order_id' => $orderId,
                    'gross_amount' => $grossAmount,
                ],
                'customer_details' => [
                    'first_name' => $lockedInvoice->tenant->user->name,
                    'email' => $lockedInvoice->tenant->user->email,
                    'phone' => $lockedInvoice->tenant->user->phone ?? '',
                ],
                'item_details' => [
                    [
                        'id' => $lockedInvoice->invoice_number,
                        'price' => $remainingAmount,
                        'quantity' => 1,
                        'name' => mb_substr("Tagihan {$lockedInvoice->invoice_number}", 0, 50),
                    ],
                    [
                        'id' => 'ADMIN-FEE',
                        'price' => $adminFee,
                        'quantity' => 1,
                        'name' => $channel === 'qris' ? 'Biaya Admin QRIS (0.7%)' : 'Biaya Admin Virtual Account',
                    ],
                ],
            ];

            if ($channel === 'qris') {
                $payload['payment_type'] = 'qris';
                $payload['qris'] = ['acquirer' => 'gopay'];
            } else {
                $bank = $channel === 'bca_va' ? 'bca' : 'bri';
                $payload['payment_type'] = 'bank_transfer';
                $payload['bank_transfer'] = ['bank' => $bank];
            }

            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->timeout(15)
                ->post($coreUrl, $payload);

            if (! $response->successful()) {
                Log::error('Midtrans Core API error', [
                    'invoice_id' => $lockedInvoice->id,
                    'channel' => $channel,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                throw new RuntimeException('Gagal membuat kode pembayaran di Midtrans.');
            }

            /** @var array<string, mixed> $body */
            $body = $response->json() ?? [];
            $statusCode = (string) ($body['status_code'] ?? '');
            if (! in_array($statusCode, ['200', '201'], true)) {
                Log::error('Midtrans Core API rejected charge', [
                    'invoice_id' => $lockedInvoice->id,
                    'channel' => $channel,
                    'body' => $body,
                ]);

                throw new RuntimeException((string) ($body['status_message'] ?? 'Transaksi ditolak oleh Midtrans.'));
            }

            $vaNumber = null;
            if (isset($body['va_numbers'][0]['va_number'])) {
                $vaNumber = (string) $body['va_numbers'][0]['va_number'];
            }

            $qrisUrl = null;
            if (isset($body['actions']) && is_array($body['actions'])) {
                foreach ($body['actions'] as $action) {
                    if (is_array($action) && ($action['name'] ?? '') === 'generate-qr-code') {
                        $qrisUrl = (string) ($action['url'] ?? '');
                        break;
                    }
                }
            }

            $qrisString = isset($body['qr_string']) ? (string) $body['qr_string'] : null;
            $expiresAt = isset($body['expiry_time'])
                ? CarbonImmutable::parse((string) $body['expiry_time'], 'Asia/Jakarta')
                : now()->addHours(24);

            $payment = Payment::query()->create([
                'invoice_id' => $lockedInvoice->id,
                'order_id' => $orderId,
                'method' => PaymentMethod::Midtrans,
                'payment_channel' => $channel,
                'amount' => $grossAmount,
                'admin_fee' => $adminFee,
                'status' => PaymentStatus::Pending,
                'va_number' => $vaNumber,
                'qris_url' => $qrisUrl,
                'qris_string' => $qrisString,
                'midtrans_transaction_id' => isset($body['transaction_id']) ? (string) $body['transaction_id'] : null,
                'midtrans_payment_type' => isset($body['payment_type']) ? (string) $body['payment_type'] : null,
                'raw_webhook_payload' => $body,
                'expires_at' => $expiresAt,
            ]);

            $lockedInvoice->update(['status' => InvoiceStatus::PendingPayment]);

            return $payment;
        });
    }

    public function checkTransactionStatus(Payment $payment): Payment
    {
        $serverKey = (string) config('services.midtrans.server_key');
        if ($serverKey === '') {
            throw new RuntimeException('Konfigurasi MIDTRANS_SERVER_KEY belum diisi.');
        }

        $statusUrl = config('services.midtrans.is_production')
            ? "https://api.midtrans.com/v2/{$payment->order_id}/status"
            : "https://api.sandbox.midtrans.com/v2/{$payment->order_id}/status";

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(15)
            ->get($statusUrl);

        if (! $response->successful()) {
            throw new RuntimeException('Gagal memeriksa status pembayaran ke Midtrans.');
        }

        /** @var array<string, mixed> $body */
        $body = $response->json() ?? [];
        $this->processGatewayStatus($payment, $body);

        return $payment->fresh() ?? $payment;
    }

    public function createSnapTransaction(Invoice $invoice): Payment
    {
        return DB::transaction(function () use ($invoice): Payment {
            /** @var Invoice $lockedInvoice */
            $lockedInvoice = Invoice::query()
                ->with(['tenant.user', 'lease.room'])
                ->lockForUpdate()
                ->findOrFail($invoice->id);

            if (in_array($lockedInvoice->status, [InvoiceStatus::Paid, InvoiceStatus::Cancelled], true)) {
                throw new InvalidArgumentException('Tagihan sudah lunas atau dibatalkan.');
            }

            $remainingAmount = max(0, $lockedInvoice->total_amount - $lockedInvoice->paid_amount);
            if ($remainingAmount <= 0) {
                throw new InvalidArgumentException('Tidak ada sisa tagihan yang perlu dibayar.');
            }

            /** @var Payment|null $existingPending */
            $existingPending = $lockedInvoice->payments()
                ->where('method', PaymentMethod::Midtrans->value)
                ->where('status', PaymentStatus::Pending->value)
                ->where('created_at', '>=', now()->subHours(23))
                ->latest('id')
                ->first();

            if ($existingPending && $existingPending->amount === $remainingAmount && $existingPending->snap_token) {
                return $existingPending;
            }

            $lockedInvoice->payments()
                ->where('method', PaymentMethod::Midtrans->value)
                ->where('status', PaymentStatus::Pending->value)
                ->update(['status' => PaymentStatus::Cancelled->value]);

            $orderId = 'KOS-'.$lockedInvoice->id.'-'.now()->timestamp.'-'.strtoupper(Str::random(4));
            $serverKey = (string) config('services.midtrans.server_key');

            if ($serverKey === '') {
                throw new RuntimeException('Konfigurasi MIDTRANS_SERVER_KEY belum diisi.');
            }

            $baseUrl = config('services.midtrans.is_production')
                ? 'https://app.midtrans.com/snap/v1/transactions'
                : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->timeout(15)
                ->post($baseUrl, [
                    'transaction_details' => [
                        'order_id' => $orderId,
                        'gross_amount' => $remainingAmount,
                    ],
                    'customer_details' => [
                        'first_name' => $lockedInvoice->tenant->user->name,
                        'email' => $lockedInvoice->tenant->user->email,
                        'phone' => $lockedInvoice->tenant->user->phone ?? '',
                    ],
                    'item_details' => [
                        [
                            'id' => $lockedInvoice->invoice_number,
                            'price' => $remainingAmount,
                            'quantity' => 1,
                            'name' => mb_substr("Tagihan {$lockedInvoice->invoice_number}", 0, 50),
                        ],
                    ],
                ]);

            if (! $response->successful()) {
                Log::error('Midtrans Snap API error', [
                    'invoice_id' => $lockedInvoice->id,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                throw new RuntimeException('Gagal membuat transaksi pembayaran Midtrans.');
            }

            $snapToken = (string) $response->json('token');
            $redirectUrl = (string) $response->json('redirect_url');

            $payment = Payment::query()->create([
                'invoice_id' => $lockedInvoice->id,
                'order_id' => $orderId,
                'method' => PaymentMethod::Midtrans,
                'amount' => $remainingAmount,
                'status' => PaymentStatus::Pending,
                'snap_token' => $snapToken,
                'snap_redirect_url' => $redirectUrl,
            ]);

            $lockedInvoice->update(['status' => InvoiceStatus::PendingPayment]);

            return $payment;
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function verifySignature(array $payload): bool
    {
        $orderId = (string) ($payload['order_id'] ?? '');
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signatureKey = (string) ($payload['signature_key'] ?? '');
        $serverKey = (string) config('services.midtrans.server_key');

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signatureKey === '' || $serverKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function handleWebhook(array $payload): void
    {
        if (! $this->verifySignature($payload)) {
            throw new InvalidArgumentException('Signature Midtrans tidak valid.');
        }

        $orderId = (string) $payload['order_id'];
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? '');
        $grossAmount = (int) round((float) ($payload['gross_amount'] ?? 0));

        DB::transaction(function () use ($orderId, $transactionStatus, $fraudStatus, $grossAmount, $payload): void {
            /** @var Payment|null $payment */
            $payment = Payment::query()->where('order_id', $orderId)->lockForUpdate()->first();

            if (! $payment) {
                Log::warning('Midtrans webhook untuk order_id tidak ditemukan', ['order_id' => $orderId]);

                return;
            }

            if ($payment->status === PaymentStatus::Settlement) {
                return;
            }

            if ($grossAmount !== $payment->amount) {
                Log::critical('Midtrans webhook gross_amount mismatch', [
                    'order_id' => $orderId,
                    'expected' => $payment->amount,
                    'actual' => $grossAmount,
                ]);

                return;
            }

            $this->applyGatewayPayload($payment, $transactionStatus, $fraudStatus, $payload);
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function processGatewayStatus(Payment $payment, array $payload): void
    {
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? '');

        DB::transaction(function () use ($payment, $transactionStatus, $fraudStatus, $payload): void {
            /** @var Payment $lockedPayment */
            $lockedPayment = Payment::query()->lockForUpdate()->findOrFail($payment->id);

            if ($lockedPayment->status === PaymentStatus::Settlement) {
                return;
            }

            $this->applyGatewayPayload($lockedPayment, $transactionStatus, $fraudStatus, $payload);
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function applyGatewayPayload(Payment $payment, string $transactionStatus, string $fraudStatus, array $payload): void
    {
        /** @var Invoice $invoice */
        $invoice = Invoice::query()->lockForUpdate()->findOrFail($payment->invoice_id);

        $isSettled = $transactionStatus === 'settlement'
            || ($transactionStatus === 'capture' && $fraudStatus === 'accept');

        if ($isSettled) {
            $isOverpayment = $invoice->status === InvoiceStatus::Paid;

            $payment->update([
                'status' => PaymentStatus::Settlement,
                'midtrans_transaction_id' => $payload['transaction_id'] ?? $payment->midtrans_transaction_id,
                'midtrans_payment_type' => $payload['payment_type'] ?? $payment->midtrans_payment_type,
                'raw_webhook_payload' => $payload,
                'paid_at' => now(),
                'notes' => $isOverpayment
                    ? 'OVERPAYMENT / DOUBLE PAYMENT: Invoice sudah lunas sebelumnya.'
                    : $payment->notes,
            ]);

            if (! $isOverpayment) {
                $principalPaid = max(0, $payment->amount - $payment->admin_fee);
                $this->settlementService->applyPaidAmount($invoice, $principalPaid);
            }

            return;
        }

        if (in_array($transactionStatus, ['expire', 'cancel', 'deny'], true)) {
            $newStatus = match ($transactionStatus) {
                'expire' => PaymentStatus::Expired,
                'cancel' => PaymentStatus::Cancelled,
                default => PaymentStatus::Failed,
            };

            $payment->update([
                'status' => $newStatus,
                'raw_webhook_payload' => $payload,
            ]);

            if ($invoice->status === InvoiceStatus::PendingPayment) {
                $dueDate = CarbonImmutable::parse($invoice->due_date);
                $invoice->update([
                    'status' => $dueDate->isPast() ? InvoiceStatus::Overdue : InvoiceStatus::Unpaid,
                ]);
            }
        }
    }
}
