<?php

use App\Enums\UserRole;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\CashFlowReportController;
use App\Http\Controllers\Admin\ExpenseController;
use App\Http\Controllers\Admin\InvoiceController;
use App\Http\Controllers\Admin\LeaseController;
use App\Http\Controllers\Admin\NotificationLogController;
use App\Http\Controllers\Admin\RolePermissionController;
use App\Http\Controllers\Admin\RoomController;
use App\Http\Controllers\Admin\RoomImageController;
use App\Http\Controllers\Admin\RoomInventoryController;
use App\Http\Controllers\Admin\RoomTypeController;
use App\Http\Controllers\Admin\RoomVisitController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\StaffController;
use App\Http\Controllers\Admin\TenantController;
use App\Http\Controllers\Admin\TicketController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\PaymentReceiptController;
use App\Http\Controllers\Tenant\TenantPortalController;
use App\Http\Controllers\Webhooks\MidtransWebhookController;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('dashboard', function (Request $request): RedirectResponse {
        /** @var User $user */
        $user = $request->user();

        return match ($user->role) {
            UserRole::Owner, UserRole::Staff => redirect()->route('admin.dashboard'),
            UserRole::Tenant => redirect()->route('tenant.dashboard'),
        };
    })->name('dashboard');
});

Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth', 'verified', 'role:owner,staff'])
    ->group(function (): void {
        Route::get('dashboard', AdminDashboardController::class)->name('dashboard');
        Route::get('rooms', [RoomController::class, 'index'])->name('rooms.index');
        Route::put('rooms/{room}', [RoomController::class, 'update'])->name('rooms.update');
        Route::post('rooms/{room}/inventories', [RoomInventoryController::class, 'store'])->name('rooms.inventories.store');
        Route::put('rooms/{room}/inventories/{inventory}', [RoomInventoryController::class, 'update'])->name('rooms.inventories.update');
        Route::delete('rooms/{room}/inventories/{inventory}', [RoomInventoryController::class, 'destroy'])->name('rooms.inventories.destroy');
        Route::post('rooms/{room}/images', [RoomImageController::class, 'store'])->name('rooms.images.store');
        Route::delete('rooms/{room}/images/{image}', [RoomImageController::class, 'destroy'])->name('rooms.images.destroy');
        Route::resource('tenants', TenantController::class)->only(['index', 'store', 'update']);
        Route::get('tenants/{tenant}/id-card', [TenantController::class, 'idCard'])->name('tenants.id-card');
        Route::get('leases', [LeaseController::class, 'index'])->name('leases.index');
        Route::post('leases/booking', [LeaseController::class, 'storeBooking'])->name('leases.booking');
        Route::post('leases/check-in', [LeaseController::class, 'checkIn'])->name('leases.check-in');
        Route::post('leases/{lease}/check-out', [LeaseController::class, 'checkOut'])->name('leases.check-out');
        Route::post('leases/{lease}/cancel', [LeaseController::class, 'cancel'])->name('leases.cancel');
        Route::get('visits', [RoomVisitController::class, 'index'])->name('visits.index');
        Route::post('visits/{visit}/respond', [RoomVisitController::class, 'respond'])->name('visits.respond');
        Route::get('invoices', [InvoiceController::class, 'index'])->name('invoices.index');
        Route::post('invoices', [InvoiceController::class, 'store'])->name('invoices.store');
        Route::post('invoices/{invoice}/payments', [InvoiceController::class, 'recordPayment'])->name('invoices.record-payment');
        Route::get('payments/{payment}/receipt', [PaymentReceiptController::class, 'showAdmin'])->name('payments.receipt');
        Route::get('payments/{payment}/receipt/pdf', [PaymentReceiptController::class, 'downloadAdminPdf'])->name('payments.receipt.pdf');
        Route::resource('expenses', ExpenseController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::get('expenses/{expense}/receipt', [ExpenseController::class, 'receipt'])->name('expenses.receipt');
        Route::resource('tickets', TicketController::class)->only(['index', 'store', 'update']);
        Route::get('tickets/{ticket}/attachments/{index}', [TicketController::class, 'attachment'])->name('tickets.attachment');
        Route::resource('announcements', AnnouncementController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::post('announcements/{announcement}/toggle-pin', [AnnouncementController::class, 'togglePin'])->name('announcements.toggle-pin');
        Route::get('notifications', [NotificationLogController::class, 'index'])->name('notifications.index');
        Route::post('notifications/{notificationLog}/retry', [NotificationLogController::class, 'retry'])->name('notifications.retry');
        Route::resource('room-types', RoomTypeController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::post('rooms', [RoomController::class, 'store'])->name('rooms.store');
        Route::delete('rooms/{room}', [RoomController::class, 'destroy'])->name('rooms.destroy');
        Route::delete('tenants/{tenant}', [TenantController::class, 'destroy'])->name('tenants.destroy');
        Route::post('invoices/{invoice}/cancel', [InvoiceController::class, 'cancel'])->name('invoices.cancel');
        Route::delete('tickets/{ticket}', [TicketController::class, 'destroy'])->name('tickets.destroy');
        Route::get('reports/cash-flow', [CashFlowReportController::class, 'index'])->name('reports.cash-flow');
        Route::get('reports/cash-flow/export', [CashFlowReportController::class, 'export'])->name('reports.cash-flow.export');

        Route::middleware('role:owner')->group(function (): void {
            Route::resource('staff', StaffController::class)->only(['index', 'store', 'update', 'destroy']);
            Route::post('staff/{staff}/toggle-active', [StaffController::class, 'toggleActive'])->name('staff.toggle-active');
            Route::get('roles', [RolePermissionController::class, 'index'])->name('roles.index');
            Route::put('roles', [RolePermissionController::class, 'update'])->name('roles.update');
            Route::get('settings', [SettingController::class, 'index'])->name('settings.index');
            Route::put('settings', [SettingController::class, 'update'])->name('settings.update');
        });
    });

Route::prefix('tenant')
    ->name('tenant.')
    ->middleware(['auth', 'verified', 'role:tenant'])
    ->group(function (): void {
        Route::get('dashboard', [TenantPortalController::class, 'dashboard'])->name('dashboard');
        Route::get('rooms', [TenantPortalController::class, 'rooms'])->name('rooms.index');
        Route::post('rooms/{room}/book', [TenantPortalController::class, 'bookRoom'])->name('rooms.book');
        Route::post('rooms/{room}/visit', [TenantPortalController::class, 'scheduleVisit'])->name('rooms.visit');
        Route::get('invoices', [TenantPortalController::class, 'invoices'])->name('invoices.index');
        Route::get('invoices/{invoice}/pay', [TenantPortalController::class, 'showPay'])->name('invoices.show-pay');
        Route::post('invoices/{invoice}/pay', [TenantPortalController::class, 'payInvoice'])->name('invoices.pay');
        Route::post('invoices/{invoice}/check-status', [TenantPortalController::class, 'checkPaymentStatus'])->name('invoices.check-status');
        Route::get('payments/{payment}/receipt', [PaymentReceiptController::class, 'showTenant'])->name('payments.receipt');
        Route::get('payments/{payment}/receipt/pdf', [PaymentReceiptController::class, 'downloadTenantPdf'])->name('payments.receipt.pdf');
        Route::get('tickets', [TenantPortalController::class, 'tickets'])->name('tickets.index');
        Route::post('tickets', [TenantPortalController::class, 'storeTicket'])->name('tickets.store');
        Route::get('announcements', [TenantPortalController::class, 'announcements'])->name('announcements.index');
        Route::get('profile', [TenantPortalController::class, 'profile'])->name('profile');
        Route::patch('profile', [TenantPortalController::class, 'updateProfile'])->name('profile.update');
        Route::put('profile/password', [TenantPortalController::class, 'updatePassword'])->name('profile.password');
    });

require __DIR__.'/settings.php';

Route::post('api/webhooks/midtrans', MidtransWebhookController::class)
    ->name('webhooks.midtrans')
    ->middleware('throttle:120,1');
