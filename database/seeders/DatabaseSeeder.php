<?php

namespace Database\Seeders;

use App\Enums\ExpenseCategory;
use App\Enums\InventoryCondition;
use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\LeaseStatus;
use App\Enums\NotificationChannel;
use App\Enums\NotificationStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\RoomStatus;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\UserRole;
use App\Models\Announcement;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\NotificationLog;
use App\Models\Payment;
use App\Models\Room;
use App\Models\RoomInventory;
use App\Models\RoomType;
use App\Models\Tenant;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Image\RoomImageService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with realistic 6-month operational history.
     */
    public function run(): void
    {
        $this->call([
            RoleAndPermissionSeeder::class,
            SettingSeeder::class,
        ]);

        $now = CarbonImmutable::now('Asia/Jakarta');

        // 1. Core Accounts (Owner, Active Staffs, Inactive Staff, Demo Tenant)
        $owner = User::factory()->owner()->create([
            'name' => 'Owner KosKu',
            'email' => 'owner@kosku.test',
            'phone' => '081111111111',
        ]);
        $owner->assignRole(UserRole::Owner->value);

        $staff = User::factory()->staff()->create([
            'name' => 'Penjaga KosKu',
            'email' => 'staff@kosku.test',
            'phone' => '082222222222',
        ]);
        $staff->assignRole(UserRole::Staff->value);

        $staffSiti = User::factory()->staff()->create([
            'name' => 'Siti Aminah',
            'email' => 'siti.staff@kosku.test',
            'phone' => '082233445566',
        ]);
        $staffSiti->assignRole(UserRole::Staff->value);

        $inactiveStaff = User::factory()->staff()->inactive()->create([
            'name' => 'Agus Pratama (Nonaktif)',
            'email' => 'agus.staff@kosku.test',
            'phone' => '082299887766',
        ]);
        $inactiveStaff->assignRole(UserRole::Staff->value);

        $demoTenantUser = User::factory()->tenant()->create([
            'name' => 'Penghuni Demo',
            'email' => 'tenant@kosku.test',
            'phone' => '083333333333',
        ]);
        $demoTenantUser->assignRole(UserRole::Tenant->value);

        $demoTenant = Tenant::factory()->create([
            'user_id' => $demoTenantUser->id,
            'nik' => '3174000000000001',
            'emergency_contact_name' => 'Orang Tua Demo',
            'emergency_contact_phone' => '081299998888',
            'occupation' => 'Karyawan Swasta',
        ]);

        // 2. Room Types
        $standard = RoomType::factory()->create([
            'name' => 'Standard Non-AC',
            'description' => 'Kamar nyaman dengan kipas angin, lemari, meja belajar, dan kamar mandi dalam.',
            'base_monthly_price' => 1_000_000,
            'deposit_amount' => 500_000,
            'facilities' => ['Kasur Single', 'Kipas Angin', 'Lemari', 'Meja Belajar', 'Kamar Mandi Dalam'],
        ]);

        $deluxe = RoomType::factory()->create([
            'name' => 'Deluxe AC',
            'description' => 'Kamar luas dilengkapi AC, Wi-Fi kencang, meja kerja, dan water heater.',
            'base_monthly_price' => 1_650_000,
            'deposit_amount' => 1_000_000,
            'facilities' => ['AC', 'Kasur Queen', 'Lemari', 'Meja Kerja', 'Kamar Mandi Dalam', 'Water Heater'],
        ]);

        $vip = RoomType::factory()->create([
            'name' => 'VIP Suite',
            'description' => 'Suite eksklusif lantai 3 dengan smart TV, kulkas mini, balkon, dan kamar mandi luas.',
            'base_monthly_price' => 2_400_000,
            'deposit_amount' => 1_500_000,
            'facilities' => ['AC', 'Smart TV', 'Kulkas Mini', 'Kasur King', 'Balkon', 'Water Heater'],
        ]);

        // 3. Rooms + Inventories (12 Units)
        $rooms = collect();

        foreach (range(1, 5) as $number) {
            $stdRoom = Room::factory()->create([
                'room_type_id' => $standard->id,
                'code' => sprintf('A-1%02d', $number),
                'floor' => 1,
                'status' => RoomStatus::Available,
            ]);
            RoomInventory::factory()->create(['room_id' => $stdRoom->id, 'item_name' => 'Kasur Single']);
            RoomInventory::factory()->create(['room_id' => $stdRoom->id, 'item_name' => 'Lemari Pakaian']);
            RoomInventory::factory()->create(['room_id' => $stdRoom->id, 'item_name' => 'Kipas Angin Dinding']);
            $rooms->push($stdRoom);

            $dlxRoom = Room::factory()->create([
                'room_type_id' => $deluxe->id,
                'code' => sprintf('B-2%02d', $number),
                'floor' => 2,
                'status' => RoomStatus::Available,
            ]);
            RoomInventory::factory()->create(['room_id' => $dlxRoom->id, 'item_name' => 'Kasur Queen']);
            RoomInventory::factory()->create(['room_id' => $dlxRoom->id, 'item_name' => 'Unit AC 1/2 PK']);
            RoomInventory::factory()->create(['room_id' => $dlxRoom->id, 'item_name' => 'Meja & Kursi Kerja']);
            $rooms->push($dlxRoom);
        }

        foreach (range(1, 2) as $number) {
            $vipRoom = Room::factory()->create([
                'room_type_id' => $vip->id,
                'code' => sprintf('C-3%02d', $number),
                'floor' => 3,
                'status' => RoomStatus::Available,
            ]);
            RoomInventory::factory()->create(['room_id' => $vipRoom->id, 'item_name' => 'Smart TV 43 Inch']);
            RoomInventory::factory()->create(['room_id' => $vipRoom->id, 'item_name' => 'Kulkas Mini']);
            RoomInventory::factory()->create(['room_id' => $vipRoom->id, 'item_name' => 'Unit AC 1 PK']);
            $rooms->push($vipRoom);
        }

        // Seed 2 standardized 1200x800 WebP photos for every room
        $roomImageService = app(RoomImageService::class);
        foreach ($rooms as $room) {
            $typeName = match ($room->room_type_id) {
                $standard->id => $standard->name,
                $deluxe->id => $deluxe->name,
                default => $vip->name,
            };
            foreach ([1, 2] as $photoIdx) {
                $roomImageService->createSeededRoomImage($room, $photoIdx, $typeName);
            }
        }

        $invoiceCounter = 1;
        $nextInvoiceNumber = function (CarbonImmutable $month) use (&$invoiceCounter): string {
            return sprintf('INV-%s-%04d', $month->format('Ym'), $invoiceCounter++);
        };

        // 4. Demo Tenant (B-201) with 5 months paid history + current unpaid/overdue invoices
        /** @var Room $demoRoom */
        $demoRoom = $rooms->firstWhere('code', 'B-201');
        $demoRoom->update(['status' => RoomStatus::Occupied]);

        $demoLease = Lease::factory()->create([
            'room_id' => $demoRoom->id,
            'tenant_id' => $demoTenant->id,
            'status' => LeaseStatus::Active,
            'check_in_date' => $now->subMonths(5)->startOfMonth()->toDateString(),
            'due_day' => 5,
            'monthly_rent' => $deluxe->base_monthly_price,
            'deposit_amount' => $deluxe->deposit_amount,
            'deposit_paid' => $deluxe->deposit_amount,
            'created_by' => $staff->id,
        ]);

        foreach (range(5, 1) as $monthsAgo) {
            $period = $now->subMonths($monthsAgo);
            $paidAt = $period->day(4)->setTime(14, 20);
            $inv = Invoice::factory()->paid()->create([
                'invoice_number' => $nextInvoiceNumber($period),
                'lease_id' => $demoLease->id,
                'tenant_id' => $demoTenant->id,
                'type' => InvoiceType::MonthlyRent,
                'period_month' => $period->format('Y-m'),
                'amount' => $deluxe->base_monthly_price,
                'total_amount' => $deluxe->base_monthly_price,
                'paid_amount' => $deluxe->base_monthly_price,
                'due_date' => $period->day(5)->toDateString(),
                'paid_at' => $paidAt,
            ]);

            Payment::factory()->create([
                'invoice_id' => $inv->id,
                'method' => $monthsAgo % 2 === 0 ? PaymentMethod::Midtrans : PaymentMethod::Cash,
                'payment_channel' => $monthsAgo % 2 === 0 ? 'qris' : null,
                'amount' => $deluxe->base_monthly_price,
                'status' => PaymentStatus::Settlement,
                'recorded_by' => $monthsAgo % 2 === 0 ? null : $staff->id,
                'paid_at' => $paidAt,
            ]);
        }

        // Current Unpaid & Overdue Invoices for Demo Tenant
        $demoUnpaid = Invoice::factory()->create([
            'invoice_number' => $nextInvoiceNumber($now),
            'lease_id' => $demoLease->id,
            'tenant_id' => $demoTenant->id,
            'type' => InvoiceType::MonthlyRent,
            'period_month' => $now->format('Y-m'),
            'amount' => $deluxe->base_monthly_price,
            'total_amount' => $deluxe->base_monthly_price,
            'status' => InvoiceStatus::Unpaid,
            'due_date' => $now->addDays(3)->toDateString(),
        ]);

        Invoice::factory()->create([
            'invoice_number' => $nextInvoiceNumber($now),
            'lease_id' => $demoLease->id,
            'tenant_id' => $demoTenant->id,
            'type' => InvoiceType::Other,
            'period_month' => $now->format('Y-m'),
            'amount' => 150_000,
            'total_amount' => 150_000,
            'status' => InvoiceStatus::Unpaid,
            'due_date' => $now->addDays(5)->toDateString(),
            'notes' => 'Tambahan biaya listrik & parkir motor',
        ]);

        Invoice::factory()->create([
            'invoice_number' => $nextInvoiceNumber($now),
            'lease_id' => $demoLease->id,
            'tenant_id' => $demoTenant->id,
            'type' => InvoiceType::Penalty,
            'period_month' => $now->subMonth()->format('Y-m'),
            'amount' => 75_000,
            'total_amount' => 75_000,
            'status' => InvoiceStatus::Overdue,
            'due_date' => $now->subDays(2)->toDateString(),
            'notes' => 'Biaya laundry & kebersihan tambahan',
        ]);

        // 5. 8 Additional Active Tenants across Standard, Deluxe, and VIP rooms
        $activeOccupants = [
            ['code' => 'A-101', 'type' => $standard, 'name' => 'Rizky Ramadhan', 'email' => 'rizky@kosku.test', 'job' => 'Mahasiswa UI', 'months' => 5, 'current_status' => 'paid'],
            ['code' => 'A-102', 'type' => $standard, 'name' => 'Nadia Putri', 'email' => 'nadia@kosku.test', 'job' => 'Desainer Grafis', 'months' => 4, 'current_status' => 'paid'],
            ['code' => 'A-103', 'type' => $standard, 'name' => 'Dimas Pratama', 'email' => 'dimas@kosku.test', 'job' => 'Staff Akuntansi', 'months' => 3, 'current_status' => 'unpaid'],
            ['code' => 'B-202', 'type' => $deluxe, 'name' => 'Ayu Lestari', 'email' => 'ayu@kosku.test', 'job' => 'Product Analyst', 'months' => 5, 'current_status' => 'paid'],
            ['code' => 'B-203', 'type' => $deluxe, 'name' => 'Fajar Nugroho', 'email' => 'fajar@kosku.test', 'job' => 'Software Engineer', 'months' => 4, 'current_status' => 'paid'],
            ['code' => 'B-204', 'type' => $deluxe, 'name' => 'Salsabila Dewi', 'email' => 'salsa@kosku.test', 'job' => 'Dokter Muda', 'months' => 3, 'current_status' => 'overdue'],
            ['code' => 'B-205', 'type' => $deluxe, 'name' => 'Bagus Santoso', 'email' => 'bagus@kosku.test', 'job' => 'Konsultan Pajak', 'months' => 2, 'current_status' => 'paid'],
            ['code' => 'C-301', 'type' => $vip, 'name' => 'Citra Maharani', 'email' => 'citra@kosku.test', 'job' => 'Manajer Pemasaran', 'months' => 5, 'current_status' => 'paid'],
        ];

        $seededTenants = [$demoTenant];

        foreach ($activeOccupants as $occ) {
            /** @var Room|null $room */
            $room = $rooms->firstWhere('code', $occ['code']);
            if (! $room) {
                continue;
            }
            $room->update(['status' => RoomStatus::Occupied]);

            $user = User::factory()->tenant()->create([
                'name' => $occ['name'],
                'email' => $occ['email'],
            ]);
            $user->assignRole(UserRole::Tenant->value);

            $tenant = Tenant::factory()->create([
                'user_id' => $user->id,
                'occupation' => $occ['job'],
            ]);
            $seededTenants[] = $tenant;

            /** @var RoomType $roomType */
            $roomType = $occ['type'];

            $lease = Lease::factory()->create([
                'room_id' => $room->id,
                'tenant_id' => $tenant->id,
                'status' => LeaseStatus::Active,
                'check_in_date' => $now->subMonths($occ['months'])->startOfMonth()->toDateString(),
                'due_day' => 5,
                'monthly_rent' => $roomType->base_monthly_price,
                'deposit_amount' => $roomType->deposit_amount,
                'deposit_paid' => $roomType->deposit_amount,
                'created_by' => $staff->id,
            ]);

            // Historical paid months
            foreach (range($occ['months'], 1) as $monthsAgo) {
                $period = $now->subMonths($monthsAgo);
                $paidAt = $period->day(fake()->numberBetween(2, 6))->setTime(10, 30);

                $inv = Invoice::factory()->paid()->create([
                    'invoice_number' => $nextInvoiceNumber($period),
                    'lease_id' => $lease->id,
                    'tenant_id' => $tenant->id,
                    'type' => InvoiceType::MonthlyRent,
                    'period_month' => $period->format('Y-m'),
                    'amount' => $roomType->base_monthly_price,
                    'total_amount' => $roomType->base_monthly_price,
                    'paid_amount' => $roomType->base_monthly_price,
                    'due_date' => $period->day(5)->toDateString(),
                    'paid_at' => $paidAt,
                ]);

                $isMidtrans = $monthsAgo % 2 === 1;
                Payment::factory()->create([
                    'invoice_id' => $inv->id,
                    'method' => $isMidtrans ? PaymentMethod::Midtrans : PaymentMethod::Cash,
                    'payment_channel' => $isMidtrans ? 'bca_va' : null,
                    'amount' => $roomType->base_monthly_price,
                    'status' => PaymentStatus::Settlement,
                    'recorded_by' => $isMidtrans ? null : $staff->id,
                    'paid_at' => $paidAt,
                ]);
            }

            // Current month invoice
            if ($occ['current_status'] === 'paid') {
                $paidAt = $now->startOfMonth()->addDays(1)->setTime(11, 15);
                $inv = Invoice::factory()->paid()->create([
                    'invoice_number' => $nextInvoiceNumber($now),
                    'lease_id' => $lease->id,
                    'tenant_id' => $tenant->id,
                    'type' => InvoiceType::MonthlyRent,
                    'period_month' => $now->format('Y-m'),
                    'amount' => $roomType->base_monthly_price,
                    'total_amount' => $roomType->base_monthly_price,
                    'paid_amount' => $roomType->base_monthly_price,
                    'due_date' => $now->day(5)->toDateString(),
                    'paid_at' => $paidAt,
                ]);

                Payment::factory()->create([
                    'invoice_id' => $inv->id,
                    'method' => PaymentMethod::Midtrans,
                    'payment_channel' => 'qris',
                    'amount' => $roomType->base_monthly_price,
                    'status' => PaymentStatus::Settlement,
                    'paid_at' => $paidAt,
                ]);
            } else {
                Invoice::factory()->create([
                    'invoice_number' => $nextInvoiceNumber($now),
                    'lease_id' => $lease->id,
                    'tenant_id' => $tenant->id,
                    'type' => InvoiceType::MonthlyRent,
                    'period_month' => $now->format('Y-m'),
                    'amount' => $roomType->base_monthly_price,
                    'total_amount' => $roomType->base_monthly_price,
                    'status' => $occ['current_status'] === 'overdue' ? InvoiceStatus::Overdue : InvoiceStatus::Unpaid,
                    'due_date' => $occ['current_status'] === 'overdue'
                        ? $now->subDays(3)->toDateString()
                        : $now->addDays(4)->toDateString(),
                ]);
            }
        }

        // 6. Booked Room (A-105), Maintenance Room (C-302), Ended Lease History (A-104 remains Available)
        $bookedRoom = $rooms->firstWhere('code', 'A-105');
        if ($bookedRoom) {
            $bookedRoom->update(['status' => RoomStatus::Booked]);
            $bookedUser = User::factory()->tenant()->create(['name' => 'Hendra Wijaya', 'email' => 'hendra@kosku.test']);
            $bookedUser->assignRole(UserRole::Tenant->value);
            $bookedTenant = Tenant::factory()->create(['user_id' => $bookedUser->id, 'occupation' => 'Mahasiswa']);

            Lease::factory()->booked()->create([
                'room_id' => $bookedRoom->id,
                'tenant_id' => $bookedTenant->id,
                'booking_date' => $now->toDateString(),
                'monthly_rent' => $standard->base_monthly_price,
                'deposit_amount' => $standard->deposit_amount,
                'created_by' => $staff->id,
            ]);
        }

        $maintenanceRoom = $rooms->firstWhere('code', 'C-302');
        if ($maintenanceRoom) {
            $maintenanceRoom->update([
                'status' => RoomStatus::Maintenance,
                'notes' => 'Perbaikan cat dinding & servis AC berkala.',
            ]);
            RoomInventory::factory()->create([
                'room_id' => $maintenanceRoom->id,
                'item_name' => 'Unit AC 1 PK',
                'condition' => InventoryCondition::Damaged,
                'notes' => 'Menunggu penggantian kapasitor kompresor.',
            ]);
        }

        $availableRoom = $rooms->firstWhere('code', 'A-104');
        if ($availableRoom) {
            $formerUser = User::factory()->tenant()->create(['name' => 'Rina Kartika', 'email' => 'rina.alumni@kosku.test']);
            $formerUser->assignRole(UserRole::Tenant->value);
            $formerTenant = Tenant::factory()->create(['user_id' => $formerUser->id, 'occupation' => 'Alumni Kos']);

            Lease::factory()->ended()->create([
                'room_id' => $availableRoom->id,
                'tenant_id' => $formerTenant->id,
                'check_in_date' => $now->subMonths(6)->startOfMonth()->toDateString(),
                'end_date' => $now->subMonth()->endOfMonth()->toDateString(),
                'monthly_rent' => $standard->base_monthly_price,
                'deposit_amount' => $standard->deposit_amount,
                'deposit_paid' => $standard->deposit_amount,
                'deposit_refunded' => $standard->deposit_amount,
                'created_by' => $owner->id,
            ]);
        }

        // 7. Tickets (Open, InProgress, Resolved)
        Ticket::factory()->create([
            'room_id' => $demoRoom->id,
            'tenant_id' => $demoTenant->id,
            'category' => TicketCategory::Ac,
            'priority' => TicketPriority::Medium,
            'title' => 'AC kurang dingin',
            'description' => 'Sejak kemarin sore AC di kamar B-201 kurang dingin dan perlu cuci filter.',
            'status' => TicketStatus::Open,
        ]);

        $roomB204 = $rooms->firstWhere('code', 'B-204');
        if ($roomB204) {
            Ticket::factory()->inProgress()->create([
                'room_id' => $roomB204->id,
                'tenant_id' => $seededTenants[6]->id ?? $demoTenant->id,
                'assigned_to' => $staff->id,
                'category' => TicketCategory::Plumbing,
                'priority' => TicketPriority::High,
                'title' => 'Air shower kecil di kamar mandi',
                'description' => 'Aliran air panas di kamar mandi melambat sejak pagi.',
            ]);
        }

        $roomA102 = $rooms->firstWhere('code', 'A-102');
        if ($roomA102) {
            Ticket::factory()->resolved()->create([
                'room_id' => $roomA102->id,
                'tenant_id' => $seededTenants[2]->id ?? $demoTenant->id,
                'assigned_to' => $staffSiti->id,
                'category' => TicketCategory::Electrical,
                'priority' => TicketPriority::Low,
                'title' => 'Ganti lampu LED kamar mandi',
                'description' => 'Lampu kamar mandi mati total.',
            ]);
        }

        // 8. 6 Months of Realistic Operational Expenses
        $monthlyExpenses = [
            ['category' => ExpenseCategory::Electricity, 'title' => 'Tagihan Listrik Induk & Token Koridor', 'amount' => 1_850_000, 'day' => 5],
            ['category' => ExpenseCategory::Water, 'title' => 'Tagihan Air PDAM KosKu', 'amount' => 420_000, 'day' => 7],
            ['category' => ExpenseCategory::Internet, 'title' => 'WiFi Biznet Dedicated 150 Mbps', 'amount' => 550_000, 'day' => 10],
            ['category' => ExpenseCategory::Salary, 'title' => 'Gaji Penjaga Kos (2 Staff)', 'amount' => 3_200_000, 'day' => 25],
            ['category' => ExpenseCategory::Cleaning, 'title' => 'Kebersihan & Pengangkutan Sampah', 'amount' => 250_000, 'day' => 15],
        ];

        foreach (range(5, 0) as $monthsAgo) {
            $month = $now->subMonths($monthsAgo);
            foreach ($monthlyExpenses as $exp) {
                $expDate = $month->day(min($exp['day'], $month->daysInMonth));
                if ($expDate->isFuture()) {
                    continue;
                }
                Expense::factory()->create([
                    'category' => $exp['category'],
                    'title' => $exp['title'],
                    'amount' => $exp['amount'],
                    'expense_date' => $expDate->toDateString(),
                    'recorded_by' => $monthsAgo === 0 ? $staff->id : $owner->id,
                ]);
            }
        }

        Expense::factory()->create([
            'category' => ExpenseCategory::Maintenance,
            'title' => 'Servis Rutin & Cuci 6 Unit AC Lantai 2',
            'amount' => 450_000,
            'expense_date' => $now->toDateString(),
            'recorded_by' => $staff->id,
        ]);

        // 9. Announcements
        Announcement::factory()->create([
            'title' => 'Jadwal Fogging & Pembersihan Toren Air',
            'body' => 'Diberitahukan kepada seluruh penghuni bahwa pembersihan toren air dan fogging area kos akan dilakukan hari Minggu pukul 09.00–11.00 WIB.',
            'is_pinned' => true,
            'published_at' => $now->subDays(2),
            'created_by' => $owner->id,
        ]);

        Announcement::factory()->create([
            'title' => 'Pembayaran Tagihan Kini Tersedia via QRIS & VA BCA/BRI',
            'body' => 'Penghuni sekarang dapat membayar tagihan bulanan langsung melalui Portal Penghuni menggunakan QRIS atau Virtual Account BCA/BRI.',
            'is_pinned' => false,
            'published_at' => $now->subDay(),
            'created_by' => $owner->id,
        ]);

        Announcement::factory()->create([
            'title' => 'Jam Malam & Keamanan Gerbang Utama',
            'body' => 'Mohon selalu mengunci kembali gerbang utama setelah pukul 22.30 WIB dan memastikan kendaraan terkunci stang.',
            'is_pinned' => false,
            'published_at' => $now->subDays(7),
            'created_by' => $staff->id,
        ]);

        // 10. Notification Logs (Sent Email, Sent WhatsApp, Failed for Owner Retry demo)
        NotificationLog::factory()->create([
            'invoice_id' => $demoUnpaid->id,
            'tenant_id' => $demoTenant->id,
            'channel' => NotificationChannel::Email,
            'template_key' => 'reminder_h_minus_3',
            'recipient' => $demoTenantUser->email,
            'status' => NotificationStatus::Sent,
            'sent_at' => $now->subHours(5),
        ]);

        NotificationLog::factory()->whatsapp()->create([
            'invoice_id' => $demoUnpaid->id,
            'tenant_id' => $demoTenant->id,
            'template_key' => 'reminder_h_minus_3',
            'recipient' => $demoTenantUser->phone,
            'status' => NotificationStatus::Sent,
            'sent_at' => $now->subHours(5),
        ]);

        NotificationLog::factory()->whatsapp()->failed()->create([
            'invoice_id' => $demoUnpaid->id,
            'tenant_id' => $demoTenant->id,
            'template_key' => 'reminder_due_date',
            'recipient' => '081200000000',
        ]);
    }
}
