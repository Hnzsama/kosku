<?php

use App\Enums\InvoiceStatus;
use App\Enums\PaymentStatus;
use App\Enums\RoomStatus;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Payment;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\Tenant;
use App\Models\Ticket;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('owner and staff can view complete admin dashboard summary', function (): void {
    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $tenantUser = User::factory()->tenant()->create();
    $tenantUser->assignRole(UserRole::Tenant->value);
    $tenant = Tenant::factory()->create(['user_id' => $tenantUser->id]);

    $roomType = RoomType::factory()->create();
    $occupiedRoom = Room::factory()->create([
        'room_type_id' => $roomType->id,
        'status' => RoomStatus::Occupied,
    ]);
    Room::factory()->create([
        'room_type_id' => $roomType->id,
        'status' => RoomStatus::Available,
    ]);

    $lease = Lease::factory()->create([
        'room_id' => $occupiedRoom->id,
        'tenant_id' => $tenant->id,
    ]);

    $paidInvoice = Invoice::factory()->create([
        'lease_id' => $lease->id,
        'tenant_id' => $tenant->id,
        'status' => InvoiceStatus::Paid,
        'total_amount' => 1200000,
    ]);

    Payment::factory()->create([
        'invoice_id' => $paidInvoice->id,
        'status' => PaymentStatus::Settlement,
        'amount' => 1200000,
        'paid_at' => now('Asia/Jakarta'),
    ]);

    Expense::factory()->create([
        'amount' => 200000,
        'expense_date' => now('Asia/Jakarta')->toDateString(),
        'recorded_by' => $staff->id,
    ]);

    Invoice::factory()->create([
        'lease_id' => $lease->id,
        'tenant_id' => $tenant->id,
        'status' => InvoiceStatus::Overdue,
        'total_amount' => 800000,
    ]);

    Ticket::factory()->create([
        'room_id' => $occupiedRoom->id,
        'tenant_id' => $tenant->id,
        'status' => TicketStatus::Open,
    ]);

    $this->actingAs($tenantUser)
        ->get(route('admin.dashboard'))
        ->assertForbidden();

    $this->actingAs($staff)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/dashboard')
            ->where('occupancy.total_rooms', 2)
            ->where('occupancy.occupied_rooms', 1)
            ->where('occupancy.occupancy_rate', 50)
            ->where('finance.income_this_month', 1200000)
            ->where('finance.expense_this_month', 200000)
            ->where('finance.net_this_month', 1000000)
            ->where('finance.overdue_invoices_count', 1)
            ->where('operations.open_tickets_count', 1)
            ->has('cashFlowTrend', 6)
        );
});
