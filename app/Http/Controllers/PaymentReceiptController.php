<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Setting;
use App\Models\User;
use App\Services\Receipt\ReceiptPdfService;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class PaymentReceiptController extends Controller
{
    public function showAdmin(Payment $payment): Response
    {
        Gate::authorize('viewAny', Invoice::class);

        return Inertia::render('admin/payments/receipt', [
            'receipt' => $this->buildReceiptData($payment),
        ]);
    }

    public function showTenant(Request $request, Payment $payment): Response
    {
        $payment->loadMissing(['invoice.tenant']);
        /** @var User $user */
        $user = $request->user();

        abort_unless($payment->invoice->tenant->user_id === $user->id, 403);

        return Inertia::render('tenant/receipt', [
            'receipt' => $this->buildReceiptData($payment),
        ]);
    }

    public function downloadAdminPdf(Payment $payment, ReceiptPdfService $pdfService): HttpResponse
    {
        Gate::authorize('viewAny', Invoice::class);

        return $this->pdfResponse($payment, $pdfService);
    }

    public function downloadTenantPdf(Request $request, Payment $payment, ReceiptPdfService $pdfService): HttpResponse
    {
        $payment->loadMissing(['invoice.tenant']);
        /** @var User $user */
        $user = $request->user();

        abort_unless($payment->invoice->tenant->user_id === $user->id, 403);

        return $this->pdfResponse($payment, $pdfService);
    }

    private function pdfResponse(Payment $payment, ReceiptPdfService $pdfService): HttpResponse
    {
        $pdf = $pdfService->render($this->buildReceiptData($payment));
        $safeOrderId = preg_replace('/[^A-Za-z0-9\-_]/', '', $payment->order_id) ?: (string) $payment->id;

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="struk-'.$safeOrderId.'.pdf"',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function buildReceiptData(Payment $payment): array
    {
        $payment->loadMissing([
            'invoice.tenant.user',
            'invoice.lease.room.roomType',
            'recordedBy:id,name',
        ]);

        $invoice = $payment->invoice;
        $isValid = $payment->status === PaymentStatus::Settlement;
        $paidTimestamp = $payment->paid_at !== null ? $payment->paid_at->timestamp : 0;
        $verificationSeed = $payment->order_id.'|'.$payment->id.'|'.$paidTimestamp;
        $verificationCode = strtoupper(substr(hash('sha256', $verificationSeed), 0, 12));

        $principalAmount = max(0, $payment->amount - $payment->admin_fee);

        return [
            'id' => $payment->id,
            'order_id' => $payment->order_id,
            'verification_code' => $verificationCode,
            'status' => $payment->status->value,
            'is_valid' => $isValid,
            'method' => $payment->method->value,
            'payment_channel' => $payment->payment_channel,
            'midtrans_payment_type' => $payment->midtrans_payment_type,
            'midtrans_transaction_id' => $payment->midtrans_transaction_id,
            'va_number' => $payment->va_number,
            'amount' => $payment->amount,
            'admin_fee' => $payment->admin_fee,
            'principal_amount' => $principalAmount,
            'paid_at' => $payment->paid_at?->toIso8601String(),
            'recorded_by' => $payment->recordedBy?->name,
            'notes' => $payment->notes,
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'type' => $invoice->type->value,
                'period_month' => $invoice->period_month,
                'due_date' => $invoice->due_date->toDateString(),
                'notes' => $invoice->notes,
            ],
            'tenant' => [
                'name' => $invoice->tenant->user->name,
                'email' => $invoice->tenant->user->email,
                'phone' => $invoice->tenant->user->phone,
            ],
            'room' => [
                'code' => $invoice->lease->room->code,
                'floor' => $invoice->lease->room->floor,
                'type' => $invoice->lease->room->roomType->name,
            ],
            'kos' => [
                'name' => (string) Setting::getValue('kos_name', 'KosKu Residence'),
                'address' => (string) Setting::getValue('kos_address', ''),
                'phone' => (string) Setting::getValue('kos_phone', ''),
            ],
        ];
    }
}
