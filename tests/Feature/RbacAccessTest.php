<?php

use App\Enums\UserRole;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;

beforeEach(function (): void {
    $this->seed(RoleAndPermissionSeeder::class);
});

test('public registration route is disabled', function (): void {
    $this->get('/register')->assertNotFound();
    $this->post('/register', [
        'name' => 'Intruder',
        'email' => 'intruder@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertNotFound();
});

test('owner and staff are redirected to admin dashboard on login', function (UserRole $role): void {
    $user = User::factory()->create(['role' => $role]);
    $user->assignRole($role->value);

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($user);
    $response->assertRedirect(route('admin.dashboard', absolute: false));
})->with([
    'owner' => [UserRole::Owner],
    'staff' => [UserRole::Staff],
]);

test('tenant is redirected to tenant dashboard on login', function (): void {
    $tenant = User::factory()->tenant()->create();
    $tenant->assignRole(UserRole::Tenant->value);

    $response = $this->post('/login', [
        'email' => $tenant->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($tenant);
    $response->assertRedirect(route('tenant.dashboard', absolute: false));
});

test('owner and staff can access admin dashboard but cannot access tenant dashboard', function (UserRole $role): void {
    $user = User::factory()->create(['role' => $role]);
    $user->assignRole($role->value);

    $this->actingAs($user)
        ->get(route('admin.dashboard'))
        ->assertOk();

    $this->actingAs($user)
        ->get(route('tenant.dashboard'))
        ->assertForbidden();
})->with([
    'owner' => [UserRole::Owner],
    'staff' => [UserRole::Staff],
]);

test('tenant can access tenant dashboard but cannot access admin dashboard', function (): void {
    $tenant = User::factory()->tenant()->create();
    $tenant->assignRole(UserRole::Tenant->value);

    $this->actingAs($tenant)
        ->get(route('tenant.dashboard'))
        ->assertOk();

    $this->actingAs($tenant)
        ->get(route('admin.dashboard'))
        ->assertForbidden();
});

test('inactive user cannot log in or access protected routes', function (): void {
    $inactive = User::factory()->tenant()->inactive()->create();
    $inactive->assignRole(UserRole::Tenant->value);

    $loginResponse = $this->post('/login', [
        'email' => $inactive->email,
        'password' => 'password',
    ]);

    $loginResponse->assertRedirect(route('login'));
    $this->assertGuest();

    $routeResponse = $this->actingAs($inactive)->get(route('tenant.dashboard'));
    $routeResponse->assertRedirect(route('login'));
    $this->assertGuest();
});

test('owner can access all owner-only routes while staff receives forbidden', function (): void {
    $owner = User::factory()->owner()->create();
    $owner->assignRole(UserRole::Owner->value);

    $staff = User::factory()->staff()->create();
    $staff->assignRole(UserRole::Staff->value);

    $ownerOnlyRoutes = [
        'admin.room-types.index',
        'admin.reports.cash-flow',
        'admin.staff.index',
        'admin.settings.index',
    ];

    foreach ($ownerOnlyRoutes as $routeName) {
        $this->actingAs($owner)->get(route($routeName))->assertOk();
        $this->actingAs($staff)->get(route($routeName))->assertForbidden();
    }

    $sharedAdminRoutes = [
        'admin.rooms.index',
        'admin.tenants.index',
        'admin.leases.index',
        'admin.invoices.index',
        'admin.tickets.index',
        'admin.expenses.index',
        'admin.announcements.index',
        'admin.notifications.index',
    ];

    foreach ($sharedAdminRoutes as $routeName) {
        $this->actingAs($owner)->get(route($routeName))->assertOk();
        $this->actingAs($staff)->get(route($routeName))->assertOk();
    }
});
