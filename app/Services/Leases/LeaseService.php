<?php

namespace App\Services\Leases;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\LeaseStatus;
use App\Enums\RoomStatus;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Room;
use App\Models\User;
use App\Services\Billing\InvoiceNumberGenerator;
use App\Services\Billing\ProrateCalculator;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class LeaseService
{
    public function __construct(
        protected InvoiceNumberGenerator $invoiceNumberGenerator,
        protected ProrateCalculator $prorateCalculator,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function createBooking(array $data, User $actor): Lease
    {
        return DB::transaction(function () use ($data, $actor): Lease {
            /** @var Room $room */
            $room = Room::query()->lockForUpdate()->findOrFail($data['room_id']);

            if ($room->status !== RoomStatus::Available) {
                throw new InvalidArgumentException('Kamar tidak tersedia untuk dibooking.');
            }

            $lease = Lease::query()->create([
                'room_id' => $room->id,
                'tenant_id' => $data['tenant_id'],
                'status' => LeaseStatus::Booked,
                'booking_date' => $data['booking_date'],
                'check_in_date' => $data['check_in_date'],
                'due_day' => $data['due_day'],
                'monthly_rent' => $data['monthly_rent'],
                'deposit_amount' => $data['deposit_amount'],
                'created_by' => $actor->id,
            ]);

            $room->update(['status' => RoomStatus::Booked]);

            if ($data['dp_amount'] > 0) {
                Invoice::query()->create([
                    'invoice_number' => $this->invoiceNumberGenerator->generate(),
                    'lease_id' => $lease->id,
                    'tenant_id' => $lease->tenant_id,
                    'type' => InvoiceType::BookingDp,
                    'amount' => $data['dp_amount'],
                    'late_fee_amount' => 0,
                    'total_amount' => $data['dp_amount'],
                    'paid_amount' => 0,
                    'due_date' => $data['booking_date'],
                    'status' => InvoiceStatus::Unpaid,
                    'notes' => "Uang muka booking kamar {$room->code}",
                ]);
            }

            return $lease;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function checkIn(array $data, User $actor): Lease
    {
        return DB::transaction(function () use ($data, $actor): Lease {
            /** @var Room $room */
            $room = Room::query()->with('inventories')->lockForUpdate()->findOrFail($data['room_id']);

            $inventorySnapshot = $room->inventories->map(fn ($inv): array => [
                'id' => $inv->id,
                'item_name' => $inv->item_name,
                'quantity' => $inv->quantity,
                'condition' => $inv->condition->value,
            ])->values()->all();

            if (! empty($data['lease_id'])) {
                /** @var Lease $lease */
                $lease = Lease::query()->lockForUpdate()->findOrFail($data['lease_id']);

                if ($lease->status !== LeaseStatus::Booked) {
                    throw new InvalidArgumentException('Hanya kontrak berstatus Booked yang dapat diproses check-in.');
                }

                $lease->update([
                    'status' => LeaseStatus::Active,
                    'check_in_date' => $data['check_in_date'],
                    'due_day' => $data['due_day'],
                    'end_date' => $data['end_date'] ?? null,
                    'monthly_rent' => $data['monthly_rent'],
                    'deposit_amount' => $data['deposit_amount'],
                    'prorate_first_month' => $data['prorate_first_month'],
                    'check_in_inventory_snapshot' => $inventorySnapshot,
                ]);
            } else {
                if ($room->status !== RoomStatus::Available) {
                    throw new InvalidArgumentException('Kamar tidak berstatus Kosong untuk walk-in check-in.');
                }

                $lease = Lease::query()->create([
                    'room_id' => $room->id,
                    'tenant_id' => $data['tenant_id'],
                    'status' => LeaseStatus::Active,
                    'check_in_date' => $data['check_in_date'],
                    'due_day' => $data['due_day'],
                    'end_date' => $data['end_date'] ?? null,
                    'monthly_rent' => $data['monthly_rent'],
                    'deposit_amount' => $data['deposit_amount'],
                    'prorate_first_month' => $data['prorate_first_month'],
                    'check_in_inventory_snapshot' => $inventorySnapshot,
                    'created_by' => $actor->id,
                ]);
            }

            $room->update(['status' => RoomStatus::Occupied]);

            $checkInCarbon = CarbonImmutable::parse($data['check_in_date']);
            $paidDp = (int) $lease->invoices()
                ->where('type', InvoiceType::BookingDp->value)
                ->where('status', InvoiceStatus::Paid->value)
                ->sum('paid_amount');

            if ($data['prorate_first_month']) {
                $prorate = $this->prorateCalculator->calculate(
                    $data['monthly_rent'],
                    $checkInCarbon,
                    $data['due_day'],
                );
                $rentAmount = max(0, $prorate['amount'] - $paidDp);

                if ($rentAmount > 0) {
                    Invoice::query()->create([
                        'invoice_number' => $this->invoiceNumberGenerator->generate(),
                        'lease_id' => $lease->id,
                        'tenant_id' => $lease->tenant_id,
                        'type' => InvoiceType::ProrateRent,
                        'period_month' => $checkInCarbon->format('Y-m'),
                        'amount' => $rentAmount,
                        'late_fee_amount' => 0,
                        'total_amount' => $rentAmount,
                        'paid_amount' => 0,
                        'due_date' => $checkInCarbon->toDateString(),
                        'status' => InvoiceStatus::Unpaid,
                        'notes' => "Sewa prorata {$prorate['days_used']} hari kamar {$room->code}",
                    ]);
                }
            } else {
                $rentAmount = max(0, $data['monthly_rent'] - $paidDp);

                if ($rentAmount > 0) {
                    Invoice::query()->create([
                        'invoice_number' => $this->invoiceNumberGenerator->generate(),
                        'lease_id' => $lease->id,
                        'tenant_id' => $lease->tenant_id,
                        'type' => InvoiceType::MonthlyRent,
                        'period_month' => $checkInCarbon->format('Y-m'),
                        'amount' => $rentAmount,
                        'late_fee_amount' => 0,
                        'total_amount' => $rentAmount,
                        'paid_amount' => 0,
                        'due_date' => $checkInCarbon->toDateString(),
                        'status' => InvoiceStatus::Unpaid,
                        'notes' => "Sewa bulan pertama kamar {$room->code}".($paidDp > 0 ? ' (dipotong DP)' : ''),
                    ]);
                }
            }

            $remainingDeposit = max(0, $data['deposit_amount'] - $lease->deposit_paid);
            if ($remainingDeposit > 0) {
                Invoice::query()->create([
                    'invoice_number' => $this->invoiceNumberGenerator->generate(),
                    'lease_id' => $lease->id,
                    'tenant_id' => $lease->tenant_id,
                    'type' => InvoiceType::Deposit,
                    'amount' => $remainingDeposit,
                    'late_fee_amount' => 0,
                    'total_amount' => $remainingDeposit,
                    'paid_amount' => 0,
                    'due_date' => $checkInCarbon->toDateString(),
                    'status' => InvoiceStatus::Unpaid,
                    'notes' => "Uang jaminan (deposit) kamar {$room->code}",
                ]);
            }

            return $lease;
        });
    }

    public function cancelBooking(Lease $lease): void
    {
        DB::transaction(function () use ($lease): void {
            /** @var Lease $lockedLease */
            $lockedLease = Lease::query()->lockForUpdate()->findOrFail($lease->id);

            if ($lockedLease->status !== LeaseStatus::Booked) {
                throw new InvalidArgumentException('Hanya kontrak berstatus Booked yang dapat dibatalkan.');
            }

            $lockedLease->update(['status' => LeaseStatus::Cancelled]);

            $lockedLease->invoices()
                ->whereIn('status', [InvoiceStatus::Unpaid->value, InvoiceStatus::PendingPayment->value])
                ->update(['status' => InvoiceStatus::Cancelled->value]);

            $lockedLease->room()->update(['status' => RoomStatus::Available->value]);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function checkOut(Lease $lease, array $data): Lease
    {
        return DB::transaction(function () use ($lease, $data): Lease {
            /** @var Lease $lockedLease */
            $lockedLease = Lease::query()->with('room.inventories')->lockForUpdate()->findOrFail($lease->id);

            if ($lockedLease->status !== LeaseStatus::Active) {
                throw new InvalidArgumentException('Hanya kontrak aktif yang dapat diproses check-out.');
            }

            $deduction = max(0, $data['deposit_deduction']);
            $depositPaid = $lockedLease->deposit_paid;
            $refunded = max(0, $depositPaid - $deduction);

            $snapshot = $data['check_out_inventory_snapshot']
                ?? $lockedLease->room->inventories->map(fn ($inv): array => [
                    'id' => $inv->id,
                    'item_name' => $inv->item_name,
                    'quantity' => $inv->quantity,
                    'condition' => $inv->condition->value,
                ])->values()->all();

            $lockedLease->update([
                'status' => LeaseStatus::Ended,
                'end_date' => $data['end_date'],
                'deposit_deduction' => $deduction,
                'deposit_refunded' => $refunded,
                'deposit_notes' => $data['deposit_notes'] ?? null,
                'check_out_inventory_snapshot' => $snapshot,
            ]);

            if ($deduction > $depositPaid) {
                $excess = $deduction - $depositPaid;
                Invoice::query()->create([
                    'invoice_number' => $this->invoiceNumberGenerator->generate(),
                    'lease_id' => $lockedLease->id,
                    'tenant_id' => $lockedLease->tenant_id,
                    'type' => InvoiceType::Other,
                    'amount' => $excess,
                    'late_fee_amount' => 0,
                    'total_amount' => $excess,
                    'paid_amount' => 0,
                    'due_date' => $data['end_date'],
                    'status' => InvoiceStatus::Unpaid,
                    'notes' => 'Selisih potongan kerusakan/tunggakan saat check-out',
                ]);
            }

            // Cancel future unpaid recurring invoices after check-out date
            $lockedLease->invoices()
                ->whereIn('status', [InvoiceStatus::Unpaid->value, InvoiceStatus::PendingPayment->value])
                ->whereDate('due_date', '>', $data['end_date'])
                ->update(['status' => InvoiceStatus::Cancelled->value]);

            $targetRoomStatus = $data['room_status_after'] === RoomStatus::Maintenance->value
                ? RoomStatus::Maintenance
                : RoomStatus::Available;

            $lockedLease->room()->update(['status' => $targetRoomStatus->value]);

            return $lockedLease;
        });
    }
}
