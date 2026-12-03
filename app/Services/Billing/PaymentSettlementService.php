<?php

namespace App\Services\Billing;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\LeaseStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Payment;
use App\Models\Setting;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class PaymentSettlementService
{
    public function __construct(
        protected InvoiceNumberGenerator $invoiceNumberGenerator,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function recordManualPayment(Invoice $invoice, array $data, User $actor): Payment
    {
        return DB::transaction(function () use ($invoice, $data, $actor): Payment {
            /** @var Invoice $lockedInvoice */
            $lockedInvoice = Invoice::query()->lockForUpdate()->findOrFail($invoice->id);

            if (in_array($lockedInvoice->status, [InvoiceStatus::Paid, InvoiceStatus::Cancelled], true)) {
                throw new InvalidArgumentException('Tagihan ini sudah lunas atau dibatalkan.');
            }

            $amount = (int) $data['amount'];
            $remaining = max(0, $lockedInvoice->total_amount - $lockedInvoice->paid_amount);

            if ($amount <= 0 || $amount > $remaining) {
                throw new InvalidArgumentException('Nominal pembayaran harus lebih dari 0 dan tidak melebihi sisa tagihan.');
            }

            $lockedInvoice->payments()
                ->where('method', PaymentMethod::Midtrans->value)
                ->where('status', PaymentStatus::Pending->value)
                ->update([
                    'status' => PaymentStatus::Cancelled->value,
                    'notes' => 'Dibatalkan otomatis karena pembayaran manual oleh staff.',
                ]);

            $payment = Payment::query()->create([
                'invoice_id' => $lockedInvoice->id,
                'order_id' => 'MAN-'.$lockedInvoice->id.'-'.now()->timestamp.'-'.random_int(100, 999),
                'method' => PaymentMethod::from((string) $data['method']),
                'amount' => $amount,
                'status' => PaymentStatus::Settlement,
                'recorded_by' => $actor->id,
                'paid_at' => now(),
                'notes' => $data['notes'] ?? null,
            ]);

            $this->applyPaidAmount($lockedInvoice, $amount);

            return $payment;
        });
    }

    public function applyPaidAmount(Invoice $invoice, int $amount): void
    {
        $newPaidAmount = $invoice->paid_amount + $amount;
        $isFullyPaid = $newPaidAmount >= $invoice->total_amount;

        $invoice->update([
            'paid_amount' => $newPaidAmount,
            'status' => $isFullyPaid ? InvoiceStatus::Paid : $invoice->status,
            'paid_at' => $isFullyPaid ? now() : $invoice->paid_at,
        ]);

        if ($invoice->type === InvoiceType::Deposit) {
            $invoice->lease()->increment('deposit_paid', $amount);
        }
    }

    public function generateMonthlyInvoices(?CarbonImmutable $today = null): int
    {
        $now = $today ?? CarbonImmutable::now('Asia/Jakarta');
        $created = 0;

        $activeLeases = Lease::query()
            ->with('room:id,code')
            ->where('status', LeaseStatus::Active->value)
            ->get();

        foreach ($activeLeases as $lease) {
            $safeDueDay = max(1, min(28, $lease->due_day));
            $dueDate = $now->day($safeDueDay);

            if ($now->day > $safeDueDay) {
                $dueDate = $dueDate->addMonthNoOverflow();
            }

            if ($now->diffInDays($dueDate, false) > 7) {
                continue;
            }

            if ($lease->end_date && $dueDate->gt($lease->end_date)) {
                continue;
            }

            $periodMonth = $dueDate->format('Y-m');

            $exists = Invoice::query()
                ->where('lease_id', $lease->id)
                ->where('type', InvoiceType::MonthlyRent->value)
                ->where('period_month', $periodMonth)
                ->where('status', '!=', InvoiceStatus::Cancelled->value)
                ->exists();

            if ($exists) {
                continue;
            }

            Invoice::query()->create([
                'invoice_number' => $this->invoiceNumberGenerator->generate(),
                'lease_id' => $lease->id,
                'tenant_id' => $lease->tenant_id,
                'type' => InvoiceType::MonthlyRent,
                'period_month' => $periodMonth,
                'amount' => $lease->monthly_rent,
                'late_fee_amount' => 0,
                'total_amount' => $lease->monthly_rent,
                'paid_amount' => 0,
                'due_date' => $dueDate->toDateString(),
                'status' => InvoiceStatus::Unpaid,
                'notes' => "Sewa bulanan kamar {$lease->room->code} periode {$periodMonth}",
            ]);

            $created++;
        }

        return $created;
    }

    public function applyLateFees(?CarbonImmutable $today = null): int
    {
        $now = ($today ?? CarbonImmutable::now('Asia/Jakarta'))->startOfDay();
        $enabled = Setting::getValue('late_fee_enabled', 'false') === 'true';
        $graceDays = (int) Setting::getValue('late_fee_grace_days', '3');
        $feeType = (string) Setting::getValue('late_fee_type', 'fixed_per_day');
        $feeAmount = (int) Setting::getValue('late_fee_amount', '10000');

        $updated = 0;

        $overdueInvoices = Invoice::query()
            ->whereIn('status', [
                InvoiceStatus::Unpaid->value,
                InvoiceStatus::PendingPayment->value,
                InvoiceStatus::Overdue->value,
            ])
            ->whereDate('due_date', '<', $now->toDateString())
            ->get();

        foreach ($overdueInvoices as $invoice) {
            $dueDate = CarbonImmutable::parse($invoice->due_date->toDateString(), $now->getTimezone())->startOfDay();
            $daysPastDue = (int) $dueDate->diffInDays($now);

            $lateFee = $invoice->late_fee_amount;
            if ($enabled && $daysPastDue > $graceDays) {
                $lateDays = $daysPastDue - $graceDays;
                $lateFee = match ($feeType) {
                    'fixed_per_day' => $lateDays * $feeAmount,
                    'fixed_once' => $feeAmount,
                    'percentage_once' => (int) round(($invoice->amount * $feeAmount) / 100),
                    default => $invoice->late_fee_amount,
                };
            }

            $invoice->update([
                'status' => InvoiceStatus::Overdue,
                'late_fee_amount' => $lateFee,
                'total_amount' => $invoice->amount + $lateFee,
            ]);

            $updated++;
        }

        return $updated;
    }
}
