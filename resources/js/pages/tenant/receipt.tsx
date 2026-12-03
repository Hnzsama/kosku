import { Head } from '@inertiajs/react';
import PaymentReceiptController from '@/actions/App/Http/Controllers/PaymentReceiptController';
import {
    DigitalReceipt,
    type DigitalReceiptData,
} from '@/components/kosku/digital-receipt';
import { index as tenantInvoices } from '@/routes/tenant/invoices';

interface Props {
    receipt: DigitalReceiptData;
}

export default function TenantPaymentReceiptPage({ receipt }: Props) {
    return (
        <>
            <Head title={`Struk ${receipt.order_id}`} />
            <DigitalReceipt
                receipt={receipt}
                backHref={tenantInvoices().url}
                backLabel="Kembali ke Tagihan"
                pdfHref={PaymentReceiptController.downloadTenantPdf.url(
                    receipt.id,
                )}
            />
        </>
    );
}
