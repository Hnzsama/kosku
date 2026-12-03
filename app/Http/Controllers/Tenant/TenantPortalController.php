<?php

namespace App\Http\Controllers\Tenant;

use App\Enums\InvoiceStatus;
use App\Enums\InvoiceType;
use App\Enums\LeaseStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\RoomStatus;
use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use App\Enums\VisitStatus;
use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Invoice;
use App\Models\Lease;
use App\Models\Payment;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\RoomVisit;
use App\Models\Setting;
use App\Models\Tenant;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Billing\MidtransService;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class TenantPortalController extends Controller
{
    public function dashboard(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $tenant = $user->tenant;

        $canViewInvoices = $user->can('invoices.view');
        $canViewTickets = $user->can('tickets.view');
        $canCreateTicket = $user->can('tickets.create');
        $canViewAnnouncements = $user->can('announcements.view');

        $activeLease = $this->resolveActiveLease($tenant);

        $invoices = $tenant !== null && $canViewInvoices
            ? $this->queryInvoices($tenant, 5)
            : [];

        $tickets = $tenant !== null && $canViewTickets
            ? $this->queryTickets($tenant, 4)
            : [];

        $announcements = $canViewAnnouncements
            ? $this->queryAnnouncements(3)
            : [];

        return Inertia::render('tenant/dashboard', [
            'activeLease' => $activeLease,
            'invoices' => $invoices,
            'tickets' => $tickets,
            'announcements' => $announcements,
            'contactPerson' => $this->resolveContactPerson(),
            'can' => [
                'view_invoices' => $canViewInvoices,
                'view_tickets' => $canViewTickets,
                'create_ticket' => $canCreateTicket && $activeLease !== null,
                'view_announcements' => $canViewAnnouncements,
            ],
        ]);
    }

    public function rooms(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $roomTypes = RoomType::query()
            ->withCount([
                'rooms as total_rooms',
                'rooms as available_rooms' => fn ($q) => $q->where('status', RoomStatus::Available),
            ])
            ->orderBy('base_monthly_price')
            ->get()
            ->map(fn (RoomType $type): array => [
                'id' => $type->id,
                'name' => $type->name,
                'description' => $type->description,
                'base_monthly_price' => $type->base_monthly_price,
                'deposit_amount' => $type->deposit_amount,
                'facilities' => $type->facilities ?? [],
                'available_rooms' => (int) $type->getAttribute('available_rooms'),
                'total_rooms' => (int) $type->getAttribute('total_rooms'),
            ])
            ->values()
            ->all();

        $rooms = Room::query()
            ->with(['roomType', 'images', 'inventories'])
            ->orderBy('floor')
            ->orderBy('code')
            ->get()
            ->map(fn (Room $room): array => [
                'id' => $room->id,
                'code' => $room->code,
                'floor' => $room->floor,
                'status' => $room->status->value,
                'room_type_id' => $room->room_type_id,
                'room_type_name' => $room->roomType->name,
                'room_type_description' => $room->roomType->description,
                'monthly_price' => $room->monthly_price ?? $room->roomType->base_monthly_price,
                'deposit_amount' => $room->roomType->deposit_amount,
                'facilities' => $room->roomType->facilities ?? [],
                'inventories' => $room->inventories->map(fn ($inv): array => [
                    'id' => $inv->id,
                    'item_name' => $inv->item_name,
                    'quantity' => $inv->quantity,
                    'condition' => $inv->condition->value,
                ])->values()->all(),
                'notes' => $room->notes,
                'images' => $room->images->map(fn ($img): array => [
                    'id' => $img->id,
                    'url' => $img->url,
                ])->values()->all(),
            ])
            ->values()
            ->all();

        $visits = RoomVisit::query()
            ->with('room:id,code')
            ->where('user_id', $user->id)
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn (RoomVisit $visit): array => [
                'id' => $visit->id,
                'room_code' => $visit->room->code,
                'preferred_date' => $visit->preferred_date->toDateString(),
                'preferred_time' => $visit->preferred_time,
                'status' => $visit->status->value,
                'notes' => $visit->notes,
                'admin_notes' => $visit->admin_notes,
                'rescheduled_date' => $visit->rescheduled_date?->toDateString(),
                'rescheduled_time' => $visit->rescheduled_time,
            ])
            ->values()
            ->all();

        return Inertia::render('tenant/rooms', [
            'roomTypes' => $roomTypes,
            'rooms' => $rooms,
            'visits' => $visits,
            'contactPerson' => $this->resolveContactPerson(),
        ]);
    }

    public function scheduleVisit(Request $request, Room $room): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'preferred_date' => ['required', 'date', 'after_or_equal:today'],
            'preferred_time' => ['required', 'string', 'max:20'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'preferred_date.required' => 'Tanggal kunjungan wajib dipilih.',
            'preferred_time.required' => 'Jam kunjungan wajib diisi.',
        ]);

        RoomVisit::query()->create([
            'room_id' => $room->id,
            'user_id' => $user->id,
            'preferred_date' => $validated['preferred_date'],
            'preferred_time' => $validated['preferred_time'],
            'status' => VisitStatus::Pending,
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', "Pengajuan kunjungan Kamar {$room->code} berhasil dikirim. Menunggu konfirmasi pengelola.");
    }

    public function bookRoom(Request $request, Room $room): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $tenant = $user->tenant;

        if ($tenant === null) {
            return back()->with('error', 'Profil penghuni tidak ditemukan.');
        }

        $validated = $request->validate([
            'check_in_date' => ['required', 'date', 'after_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'check_in_date.required' => 'Rencana tanggal masuk wajib dipilih.',
        ]);

        /** @var Invoice|null $dpInvoice */
        $dpInvoice = DB::transaction(function () use ($room, $tenant, $user, $validated): ?Invoice {
            /** @var Room $lockedRoom */
            $lockedRoom = Room::query()
                ->with('roomType')
                ->lockForUpdate()
                ->findOrFail($room->id);

            if ($lockedRoom->status !== RoomStatus::Available) {
                return null;
            }

            $monthlyRent = $lockedRoom->custom_monthly_price ?? $lockedRoom->roomType->base_monthly_price;
            $depositAmount = $lockedRoom->roomType->deposit_amount;
            $dpAmount = $depositAmount > 0 ? $depositAmount : $monthlyRent;
            $checkInDate = CarbonImmutable::parse($validated['check_in_date']);

            $lockedRoom->update(['status' => RoomStatus::Booked]);

            $lease = Lease::query()->create([
                'room_id' => $lockedRoom->id,
                'tenant_id' => $tenant->id,
                'status' => LeaseStatus::Booked,
                'booking_date' => now('Asia/Jakarta')->toDateString(),
                'check_in_date' => $checkInDate->toDateString(),
                'due_day' => min(28, $checkInDate->day),
                'monthly_rent' => $monthlyRent,
                'deposit_amount' => $depositAmount,
                'deposit_paid' => 0,
                'deposit_notes' => $validated['notes'] ?? null,
                'created_by' => $user->id,
            ]);

            $period = now('Asia/Jakarta');

            return Invoice::query()->create([
                'invoice_number' => 'INV-'.$period->format('Ym').'-'.strtoupper(Str::random(4)),
                'lease_id' => $lease->id,
                'tenant_id' => $tenant->id,
                'type' => InvoiceType::BookingDp,
                'period_month' => $period->format('Y-m'),
                'amount' => $dpAmount,
                'late_fee' => 0,
                'total_amount' => $dpAmount,
                'paid_amount' => 0,
                'status' => InvoiceStatus::Unpaid,
                'due_date' => $period->addDay()->toDateString(),
                'notes' => "DP Booking Kamar {$lockedRoom->code} (via Web)",
            ]);
        });

        if ($dpInvoice === null) {
            return back()->with('error', 'Maaf, kamar ini baru saja dipesan atau tidak tersedia.');
        }

        return redirect()
            ->route('tenant.invoices.show-pay', $dpInvoice)
            ->with('success', "Booking Kamar {$room->code} berhasil! Silakan selesaikan pembayaran DP.");
    }

    public function invoices(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->can('invoices.view'), 403);

        return Inertia::render('tenant/invoices', [
            'invoices' => $user->tenant !== null ? $this->queryInvoices($user->tenant, 50) : [],
        ]);
    }

    public function tickets(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->can('tickets.view'), 403);

        $activeLease = $this->resolveActiveLease($user->tenant);

        return Inertia::render('tenant/tickets', [
            'tickets' => $user->tenant !== null ? $this->queryTickets($user->tenant, 50) : [],
            'canCreateTicket' => $user->can('tickets.create') && $activeLease !== null,
        ]);
    }

    public function announcements(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->can('announcements.view'), 403);

        return Inertia::render('tenant/announcements', [
            'announcements' => $this->queryAnnouncements(30),
        ]);
    }

    public function profile(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $tenant = $user->tenant;

        return Inertia::render('tenant/profile', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone ?? '',
                'occupation' => $tenant->occupation ?? '',
                'emergency_contact_name' => $tenant->emergency_contact_name ?? '',
                'emergency_contact_phone' => $tenant->emergency_contact_phone ?? '',
            ],
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'occupation' => ['nullable', 'string', 'max:100'],
            'emergency_contact_name' => ['nullable', 'string', 'max:100'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
        ]);

        if ($user->tenant !== null) {
            $user->tenant->update([
                'occupation' => $validated['occupation'] ?? null,
                'emergency_contact_name' => $validated['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $validated['emergency_contact_phone'] ?? null,
            ]);
        }

        return back()->with('success', 'Profil Anda berhasil diperbarui.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ], [
            'current_password.current_password' => 'Password saat ini tidak sesuai.',
            'password.confirmed' => 'Konfirmasi password baru tidak cocok.',
        ]);

        $user->update([
            'password' => $validated['password'],
        ]);

        return back()->with('success', 'Password Anda berhasil diperbarui.');
    }

    public function showPay(Invoice $invoice, MidtransService $midtrans): Response
    {
        Gate::authorize('view', $invoice);

        $invoice->loadMissing(['lease.room']);
        $remainingAmount = max(0, $invoice->total_amount - $invoice->paid_amount);

        /** @var Payment|null $activePayment */
        $activePayment = $invoice->payments()
            ->where('method', PaymentMethod::Midtrans->value)
            ->where('status', PaymentStatus::Pending->value)
            ->whereNotNull('payment_channel')
            ->where(function ($q): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->latest('id')
            ->first();

        return Inertia::render('tenant/pay', [
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'period_month' => $invoice->period_month,
                'due_date' => $invoice->due_date->toDateString(),
                'total_amount' => $invoice->total_amount,
                'paid_amount' => $invoice->paid_amount,
                'remaining_amount' => $remainingAmount,
                'status' => $invoice->status->value,
                'room_code' => $invoice->lease->room->code,
            ],
            'channels' => [
                [
                    'key' => 'qris',
                    'label' => 'QRIS (Semua E-Wallet & Mobile Banking)',
                    'fee_label' => 'Biaya admin 0,7%',
                    'admin_fee' => $midtrans->calculateAdminFee($remainingAmount, 'qris'),
                ],
                [
                    'key' => 'bca_va',
                    'label' => 'BCA Virtual Account',
                    'fee_label' => 'Biaya admin Rp 4.000',
                    'admin_fee' => $midtrans->calculateAdminFee($remainingAmount, 'bca_va'),
                ],
                [
                    'key' => 'bri_va',
                    'label' => 'BRI Virtual Account',
                    'fee_label' => 'Biaya admin Rp 4.000',
                    'admin_fee' => $midtrans->calculateAdminFee($remainingAmount, 'bri_va'),
                ],
            ],
            'activePayment' => $activePayment ? [
                'id' => $activePayment->id,
                'order_id' => $activePayment->order_id,
                'channel' => $activePayment->payment_channel,
                'amount' => $activePayment->amount,
                'admin_fee' => $activePayment->admin_fee,
                'va_number' => $activePayment->va_number,
                'qris_url' => $activePayment->qris_url,
                'expires_at' => $activePayment->expires_at?->toIso8601String(),
            ] : null,
        ]);
    }

    public function payInvoice(Request $request, Invoice $invoice, MidtransService $midtrans): RedirectResponse
    {
        Gate::authorize('view', $invoice);

        if (in_array($invoice->status, [InvoiceStatus::Paid, InvoiceStatus::Cancelled], true)) {
            return back()->with('error', 'Tagihan ini tidak memerlukan pembayaran.');
        }

        $validated = $request->validate([
            'channel' => ['required', 'string', Rule::in(['qris', 'bca_va', 'bri_va'])],
        ]);

        try {
            $midtrans->createCoreApiCharge($invoice, $validated['channel']);

            return back()->with('success', 'Kode pembayaran berhasil dibuat. Silakan selesaikan pembayaran.');
        } catch (Throwable $e) {
            return back()->with('error', 'Gagal terhubung ke Midtrans: '.$e->getMessage());
        }
    }

    public function checkPaymentStatus(Invoice $invoice, MidtransService $midtrans): RedirectResponse
    {
        Gate::authorize('view', $invoice);

        /** @var Payment|null $payment */
        $payment = $invoice->payments()
            ->where('method', PaymentMethod::Midtrans->value)
            ->where('status', PaymentStatus::Pending->value)
            ->latest('id')
            ->first();

        if ($payment === null) {
            return back()->with('error', 'Tidak ada transaksi menunggu pembayaran.');
        }

        try {
            $updated = $midtrans->checkTransactionStatus($payment);
            if ($updated->status === PaymentStatus::Settlement) {
                return back()->with('success', 'Pembayaran berhasil dikonfirmasi! Tagihan Anda sudah lunas.');
            }

            return back()->with('success', 'Status pembayaran masih menunggu pelunasan.');
        } catch (Throwable $e) {
            return back()->with('error', 'Gagal mengecek status pembayaran: '.$e->getMessage());
        }
    }

    public function storeTicket(Request $request): RedirectResponse
    {
        Gate::authorize('create', Ticket::class);

        /** @var User $user */
        $user = $request->user();
        $tenant = $user->tenant;

        if ($tenant === null) {
            return back()->with('error', 'Profil penghuni tidak ditemukan.');
        }

        $lease = Lease::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', LeaseStatus::Active)
            ->latest('check_in_date')
            ->latest('id')
            ->first();

        if ($lease === null) {
            return back()->with('error', 'Anda belum memiliki kontrak kamar aktif.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::enum(TicketCategory::class)],
            'description' => ['required', 'string', 'max:2000'],
        ], [
            'title.required' => 'Judul keluhan wajib diisi.',
            'description.required' => 'Detail keluhan wajib diisi.',
        ]);

        Ticket::query()->create([
            'ticket_number' => 'TKT-'.now('Asia/Jakarta')->format('Ym').'-'.strtoupper(Str::random(4)),
            'room_id' => $lease->room_id,
            'tenant_id' => $tenant->id,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'category' => $validated['category'],
            'priority' => TicketPriority::Medium,
            'status' => TicketStatus::Open,
            'reported_by' => $user->id,
        ]);

        return back()->with('success', 'Komplain Anda berhasil dikirim dan akan segera ditindaklanjuti.');
    }

    /**
     * @return array{name: string, phone: string, whatsapp_number: string}
     */
    private function resolveContactPerson(): array
    {
        $name = (string) Setting::getValue('kos_cp_name', 'Pengelola KosKu');
        $phone = (string) Setting::getValue('kos_cp_phone', (string) Setting::getValue('kos_phone', ''));
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        }

        return [
            'name' => $name,
            'phone' => $phone,
            'whatsapp_number' => $digits,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function resolveActiveLease(?Tenant $tenant): ?array
    {
        if ($tenant === null) {
            return null;
        }

        /** @var Lease|null $lease */
        $lease = Lease::query()
            ->with(['room.roomType'])
            ->where('tenant_id', $tenant->id)
            ->whereIn('status', [LeaseStatus::Active, LeaseStatus::Booked])
            ->orderByRaw('CASE WHEN status = ? THEN 0 ELSE 1 END', [LeaseStatus::Active->value])
            ->latest('check_in_date')
            ->latest('id')
            ->first();

        if ($lease === null) {
            return null;
        }

        $startDate = $lease->getAttribute('check_in_date') ?? $lease->getAttribute('booking_date');
        $endDate = $lease->getAttribute('end_date');

        return [
            'id' => $lease->id,
            'status' => $lease->status->value,
            'room_code' => $lease->room->code,
            'room_floor' => $lease->room->floor,
            'room_type' => $lease->room->roomType->name,
            'monthly_rent' => $lease->monthly_rent,
            'billing_day' => $lease->due_day,
            'start_date' => $startDate !== null ? CarbonImmutable::parse($startDate)->toDateString() : '',
            'end_date' => $endDate !== null ? CarbonImmutable::parse($endDate)->toDateString() : null,
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function queryInvoices(Tenant $tenant, int $limit): array
    {
        return array_values(Invoice::query()
            ->with(['payments' => fn ($q) => $q->latest('id')])
            ->where('tenant_id', $tenant->id)
            ->where('status', '!=', InvoiceStatus::Cancelled)
            ->orderByRaw('CASE WHEN status IN (?, ?, ?) THEN 0 ELSE 1 END', [
                InvoiceStatus::Overdue->value,
                InvoiceStatus::Unpaid->value,
                InvoiceStatus::PendingPayment->value,
            ])
            ->orderByDesc('due_date')
            ->limit($limit)
            ->get()
            ->map(function (Invoice $invoice): array {
                $latestPayment = $invoice->payments->first();
                $settledPayment = $invoice->payments->firstWhere('status', PaymentStatus::Settlement);

                return [
                    'id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'period_month' => $invoice->period_month,
                    'due_date' => $invoice->due_date->toDateString(),
                    'total_amount' => $invoice->total_amount,
                    'status' => $invoice->status->value,
                    'paid_at' => $invoice->paid_at?->toIso8601String(),
                    'snap_redirect_url' => $latestPayment?->snap_redirect_url,
                    'settled_payment_id' => $settledPayment?->id,
                ];
            })
            ->all());
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function queryTickets(Tenant $tenant, int $limit): array
    {
        return array_values(Ticket::query()
            ->with('room:id,code')
            ->where('tenant_id', $tenant->id)
            ->latest()
            ->limit($limit)
            ->get()
            ->map(fn (Ticket $ticket): array => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'title' => $ticket->title,
                'description' => $ticket->description,
                'category' => $ticket->category->value,
                'priority' => $ticket->priority->value,
                'status' => $ticket->status->value,
                'room_code' => $ticket->room->code,
                'resolution_notes' => $ticket->resolution_notes,
                'created_at' => $ticket->created_at?->toIso8601String(),
            ])
            ->all());
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function queryAnnouncements(int $limit): array
    {
        return array_values(Announcement::query()
            ->whereNotNull('published_at')
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at')
            ->limit($limit)
            ->get()
            ->map(function (Announcement $item): array {
                $publishedAt = $item->getAttribute('published_at');

                return [
                    'id' => $item->id,
                    'title' => (string) $item->getAttribute('title'),
                    'content' => (string) $item->getAttribute('body'),
                    'is_pinned' => (bool) $item->getAttribute('is_pinned'),
                    'published_at' => $publishedAt !== null ? CarbonImmutable::parse($publishedAt)->toIso8601String() : null,
                ];
            })
            ->all());
    }
}
