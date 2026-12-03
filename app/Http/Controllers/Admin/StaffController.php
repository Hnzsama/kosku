<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreStaffRequest;
use App\Http\Requests\Admin\UpdateStaffRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $perPage = in_array($request->integer('per_page'), [10, 25, 50], true)
            ? $request->integer('per_page')
            : 10;

        $staffList = User::query()
            ->where('role', UserRole::Staff)
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        $total = User::query()->where('role', UserRole::Staff)->count();
        $active = User::query()->where('role', UserRole::Staff)->where('is_active', true)->count();

        return Inertia::render('admin/staff/index', [
            'staffList' => $staffList,
            'stats' => [
                'total' => $total,
                'active' => $active,
                'inactive' => $total - $active,
            ],
            'filters' => [
                'search' => $search,
                'status' => $status !== '' ? $status : 'all',
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreStaffRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $staff = User::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'password' => $data['password'],
            'role' => UserRole::Staff,
            'is_active' => $data['is_active'] ?? true,
            'email_verified_at' => now(),
        ]);

        $staff->assignRole(UserRole::Staff->value);

        return back()->with('success', "Akun staff {$staff->name} berhasil ditambahkan.");
    }

    public function update(UpdateStaffRequest $request, User $staff): RedirectResponse
    {
        abort_unless($staff->role === UserRole::Staff, 404);

        $data = $request->validated();

        $updatePayload = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'is_active' => $data['is_active'] ?? $staff->is_active,
        ];

        if (! empty($data['password'])) {
            $updatePayload['password'] = $data['password'];
        }

        $staff->update($updatePayload);

        return back()->with('success', "Data staff {$staff->name} berhasil diperbarui.");
    }

    public function toggleActive(User $staff): RedirectResponse
    {
        abort_unless($staff->role === UserRole::Staff, 404);

        $staff->update([
            'is_active' => ! $staff->is_active,
        ]);

        $label = $staff->is_active ? 'diaktifkan' : 'dinonaktifkan';

        return back()->with('success', "Akun staff {$staff->name} berhasil {$label}.");
    }

    public function destroy(User $staff): RedirectResponse
    {
        abort_unless($staff->role === UserRole::Staff, 404);

        $hasHistory = $staff->recordedPayments()->exists()
            || $staff->recordedExpenses()->exists()
            || $staff->createdLeases()->exists()
            || $staff->assignedTickets()->exists();

        if ($hasHistory) {
            return back()->with(
                'error',
                "Staff {$staff->name} memiliki riwayat operasional. Nonaktifkan akun alih-alih menghapus.",
            );
        }

        $name = $staff->name;
        $staff->delete();

        return back()->with('success', "Akun staff {$name} berhasil dihapus.");
    }
}
