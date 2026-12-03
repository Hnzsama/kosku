<?php

namespace App\Services\Billing;

use App\Models\Invoice;

class InvoiceNumberGenerator
{
    public function generate(): string
    {
        $prefix = 'INV-'.now()->format('Ym').'-';

        $latest = Invoice::query()
            ->where('invoice_number', 'like', "{$prefix}%")
            ->orderByDesc('id')
            ->value('invoice_number');

        $nextSequence = 1;
        if (is_string($latest) && preg_match('/(\d+)$/', $latest, $matches)) {
            $nextSequence = ((int) $matches[1]) + 1;
        }

        return $prefix.str_pad((string) $nextSequence, 4, '0', STR_PAD_LEFT);
    }
}
