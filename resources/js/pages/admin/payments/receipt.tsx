import { Head } from '@inertiajs/react';
import PaymentReceiptController from '@/actions/App/Http/Controllers/PaymentReceiptController';
import {
    DigitalReceipt,
    type DigitalReceiptData,
} from '@/components/kosku/digital-receipt';
import { index as invoicesIndex } from '@/routes/admin/invoices';

interface Props {
    receipt: DigitalReceiptData;
}

export default function AdminPaymentReceiptPage({ receipt }: Props) {
    return (
        <>
            <Head title={`Struk ${receipt.order_id}`} />
            <div className="flex flex-1 flex-col p-4 md:p-6">
                <DigitalReceipt
                    receipt={receipt}
                    backHref={invoicesIndex().url}
                    backLabel="Kembali ke Tagihan"
                    pdfHref={PaymentReceiptController.downloadAdminPdf.url(
                        receipt.id,
                    )}
                />
            </div>
        </>
    );
}

AdminPaymentReceiptPage.layout = {
    breadcrumbs: [
        { title: 'Tagihan & Bayar', href: invoicesIndex() },
        { title: 'Struk Digital', href: '#' },
    ],
};
