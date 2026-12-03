<?php

namespace App\Http\Controllers\Admin;

use App\Enums\LeaseStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTenantRequest;
use App\Http\Requests\Admin\UpdateTenantRequest;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TenantController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Tenant::class);

        $search = $request->string('search')->trim()->toString();
        $leaseFilter = $request->string('lease_filter')->toString();
        $occupation = $request->string('occupation')->toString();
        $sort = $request->string('sort')->toString();
        $direction = $request->string('direction')->toString() === 'desc' ? 'desc' : 'asc';
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $tenants = Tenant::query()
            ->with([
                'user:id,name,email,phone,is_active',
                'leases' => fn ($query) => $query
                    ->whereIn('status', [LeaseStatus::Active->value, LeaseStatus::Booked->value])
                    ->with('room:id,code,floor'),
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('nik', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($u) => $u
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%"));
                });
            })
            ->when($leaseFilter === 'active', fn ($query) => $query->whereHas('leases', fn ($l) => $l->where('status', LeaseStatus::Active->value)))
            ->when($leaseFilter === 'booked', fn ($query) => $query->whereHas('leases', fn ($l) => $l->where('status', LeaseStatus::Booked->value)))
            ->when($leaseFilter === 'inactive', fn ($query) => $query->whereDoesntHave('leases', fn ($l) => $l->whereIn('status', [LeaseStatus::Active->value, LeaseStatus::Booked->value])))
            ->when($occupation !== '' && $occupation !== 'all', fn ($query) => $query->where('occupation', $occupation))
            ->when(
                $sort === 'name',
                fn ($query) => $query->orderBy(
                    User::select('name')->whereColumn('users.id', 'tenants.user_id'),
                    $direction,
                ),
                fn ($query) => $query->orderBy('created_at', $direction === 'asc' ? 'desc' : 'asc'),
            )
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('admin/tenants/index', [
            'tenants' => $tenants,
            'filters' => [
                'search' => $search,
                'lease_filter' => $leaseFilter ?: 'all',
                'occupation' => $occupation ?: 'all',
                'sort' => $sort ?: 'created_at',
                'direction' => $direction,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreTenantRequest $request): RedirectResponse
    {
        Gate::authorize('create', Tenant::class);

        $idCardPath = $request->hasFile('id_card')
            ? $request->file('id_card')?->store('id-cards', 'local')
            : null;

        DB::transaction(function () use ($request, $idCardPath): void {
            $user = User::query()->create([
                'name' => $request->string('name')->toString(),
                'email' => $request->string('email')->toString(),
                'phone' => $request->string('phone')->toString(),
                'role' => UserRole::Tenant,
                'is_active' => true,
                'password' => Hash::make($request->string('password')->toString() ?: Str::random(16)),
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();
            $user->assignRole(UserRole::Tenant->value);

            Tenant::query()->create([
                'user_id' => $user->id,
                'nik' => $request->input('nik'),
                'occupation' => $request->input('occupation'),
                'emergency_contact_name' => $request->input('emergency_contact_name'),
                'emergency_contact_phone' => $request->input('emergency_contact_phone'),
                'id_card_path' => $idCardPath,
                'notes' => $request->input('notes'),
            ]);
        });

        return back()->with('success', 'Data penghuni berhasil ditambahkan.');
    }

    public function update(UpdateTenantRequest $request, Tenant $tenant): RedirectResponse
    {
        Gate::authorize('update', $tenant);

        $newIdCardPath = $tenant->id_card_path;
        if ($request->hasFile('id_card')) {
            if ($tenant->id_card_path && Storage::disk('local')->exists($tenant->id_card_path)) {
                Storage::disk('local')->delete($tenant->id_card_path);
            }
            $newIdCardPath = $request->file('id_card')?->store('id-cards', 'local');
        }

        DB::transaction(function () use ($request, $tenant, $newIdCardPath): void {
            $tenant->user->update([
                'name' => $request->string('name')->toString(),
                'email' => $request->string('email')->toString(),
                'phone' => $request->string('phone')->toString(),
                'is_active' => $request->boolean('is_active'),
            ]);

            $tenant->update([
                'nik' => $request->input('nik'),
                'occupation' => $request->input('occupation'),
                'emergency_contact_name' => $request->input('emergency_contact_name'),
                'emergency_contact_phone' => $request->input('emergency_contact_phone'),
                'id_card_path' => $newIdCardPath,
                'notes' => $request->input('notes'),
            ]);
        });

        return back()->with('success', 'Data penghuni berhasil diperbarui.');
    }

    public function destroy(Tenant $tenant): RedirectResponse
    {
        Gate::authorize('delete', $tenant);

        if ($tenant->leases()->exists() || $tenant->invoices()->exists()) {
            return back()->with('error', 'Penghuni tidak dapat dihapus karena memiliki riwayat kontrak atau tagihan.');
        }

        DB::transaction(function () use ($tenant): void {
            if ($tenant->id_card_path && Storage::disk('local')->exists($tenant->id_card_path)) {
                Storage::disk('local')->delete($tenant->id_card_path);
            }

            $user = $tenant->user;
            $tenant->delete();
            $user->delete();
        });

        return back()->with('success', 'Data penghuni berhasil dihapus.');
    }

    public function idCard(Tenant $tenant): StreamedResponse
    {
        Gate::authorize('view', $tenant);

        abort_unless(
            $tenant->id_card_path && Storage::disk('local')->exists($tenant->id_card_path),
            404,
        );

        return Storage::disk('local')->response($tenant->id_card_path);
    }
}
