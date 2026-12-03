const rupiahsFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
});

export function formatRupiah(amount: number | string | null | undefined): string {
    const numeric = Number(amount ?? 0);

    if (Number.isNaN(numeric)) {
        return 'Rp 0';
    }

    return rupiahsFormatter.format(numeric).replace('Rp', 'Rp ').replace(/\s+/g, ' ').trim();
}

export function formatDate(value: string | Date | null | undefined): string {
    if (!value) {
        return '-';
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    return dateFormatter.format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
    if (!value) {
        return '-';
    }

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    return `${dateTimeFormatter.format(date)} WIB`;
}
