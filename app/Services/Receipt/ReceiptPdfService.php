<?php

namespace App\Services\Receipt;

class ReceiptPdfService
{
    private const float PAGE_WIDTH = 226.77; // 80mm thermal receipt width in points

    /**
     * @param  array<string, mixed>  $receipt
     */
    public function render(array $receipt): string
    {
        $margin = 14.0;
        $contentWidth = self::PAGE_WIDTH - ($margin * 2);

        $invoiceTypeLabels = [
            'booking_dp' => 'DP Booking Kamar',
            'monthly_rent' => 'Sewa Bulanan',
            'prorate_rent' => 'Sewa Prorate',
            'deposit' => 'Deposit Kamar',
            'penalty' => 'Denda / Tambahan',
            'other' => 'Tagihan Lainnya',
        ];

        $channelLabels = [
            'qris' => 'Midtrans QRIS',
            'bca_va' => 'Midtrans BCA VA',
            'bri_va' => 'Midtrans BRI VA',
            'cash' => 'Tunai (Kasir Kos)',
            'bank_transfer' => 'Transfer Bank',
            'midtrans' => 'Midtrans Gateway',
        ];

        /** @var array{name: string, address: string, phone: string} $kos */
        $kos = $receipt['kos'];
        /** @var array{invoice_number: string, type: string, period_month: string} $invoice */
        $invoice = $receipt['invoice'];
        /** @var array{name: string, email: string, phone: string|null} $tenant */
        $tenant = $receipt['tenant'];
        /** @var array{code: string, floor: int, type: string} $room */
        $room = $receipt['room'];

        $channelKey = (string) ($receipt['payment_channel'] ?? $receipt['method']);
        $channelLabel = $channelLabels[$channelKey] ?? strtoupper((string) $receipt['method']);
        $purposeLabel = $invoiceTypeLabels[$invoice['type']] ?? $invoice['type'];
        $statusText = ($receipt['is_valid'] ?? false) ? 'PEMBAYARAN SAH / LUNAS' : 'BELUM LUNAS';

        $formatRp = static fn (int $amt): string => 'Rp '.number_format($amt, 0, ',', '.');

        // Build top-down items, then compute exact receipt height
        /** @var list<array{type: 'line', y: float}|array{type: 'center', text: string, font: string, size: float, y: float}|array{type: 'row', left: string, right: string, font: string, size: float, y: float}> $lines */
        $lines = [];
        $y = 20.0;

        $addCenter = static function (string $text, string $font, float $size, float $step) use (&$lines, &$y): void {
            $lines[] = ['type' => 'center', 'text' => $text, 'font' => $font, 'size' => $size, 'y' => $y];
            $y += $step;
        };

        $addRow = static function (string $left, string $right, string $font = 'F1', float $size = 8.0, float $step = 13.0) use (&$lines, &$y): void {
            $lines[] = ['type' => 'row', 'left' => $left, 'right' => $right, 'font' => $font, 'size' => $size, 'y' => $y];
            $y += $step;
        };

        $addDivider = static function () use (&$lines, &$y): void {
            $lines[] = ['type' => 'line', 'y' => $y];
            $y += 10.0;
        };

        $addCenter((string) $kos['name'], 'F2', 11.5, 14.0);
        if ($kos['address'] !== '') {
            $addCenter($this->truncate($kos['address'], 40), 'F1', 7.5, 10.5);
        }
        if ($kos['phone'] !== '') {
            $addCenter('Telp/WA: '.$kos['phone'], 'F1', 7.5, 12.0);
        }

        $addDivider();
        $addCenter($statusText, 'F2', 9.0, 12.0);
        $addCenter((string) $receipt['order_id'], 'F3', 8.0, 13.0);
        $addDivider();

        $addRow('No. Tagihan', (string) $invoice['invoice_number']);
        $addRow('Keperluan', $purposeLabel);
        $addRow('Periode', (string) $invoice['period_month']);
        $addRow('Penghuni', $this->truncate($tenant['name'], 22));
        $addRow('Kamar', "Kamar {$room['code']} (Lt. {$room['floor']})");
        $addRow('Metode', $channelLabel);

        if (! empty($receipt['va_number'])) {
            $addRow('No. VA', (string) $receipt['va_number'], 'F3', 7.5);
        }

        $verifier = $receipt['recorded_by'] ?? 'Midtrans Otomatis';
        $addRow('Verifikator', $this->truncate((string) $verifier, 22));
        $addRow('Waktu Bayar', $this->formatDate((string) ($receipt['paid_at'] ?? '')));

        $addDivider();
        $addRow('Pokok Tagihan', $formatRp((int) $receipt['principal_amount']));
        if ((int) ($receipt['admin_fee'] ?? 0) > 0) {
            $addRow('Biaya Admin', $formatRp((int) $receipt['admin_fee']));
        }
        $addRow('TOTAL DIBAYAR', $formatRp((int) $receipt['amount']), 'F2', 9.5, 16.0);
        $addDivider();

        // Barcode area
        $barcodeValue = (string) $receipt['verification_code'];
        $barcodeY = $y;
        $barcodeHeight = 32.0;
        $y += $barcodeHeight + 12.0;
        $addCenter("VERIFIKASI: {$barcodeValue}", 'F3', 7.5, 13.0);
        $addCenter('Bukti pembayaran digital resmi', 'F1', 7.0, 14.0);

        $pageHeight = max(320.0, $y + 8.0);

        // Build PDF content stream
        $stream = '';
        foreach ($lines as $item) {
            $pdfY = $pageHeight - $item['y'];
            if ($item['type'] === 'line') {
                $stream .= sprintf("0.5 w 0.7 0.7 0.7 RG %.2F %.2F m %.2F %.2F l S\n", $margin, $pdfY, self::PAGE_WIDTH - $margin, $pdfY);
            } elseif ($item['type'] === 'center') {
                $textWidth = $this->estimateTextWidth($item['text'], $item['size'], $item['font']);
                $x = max($margin, (self::PAGE_WIDTH - $textWidth) / 2);
                $stream .= sprintf("0 0 0 rg BT /%s %.2F Tf %.2F %.2F Td (%s) Tj ET\n", $item['font'], $item['size'], $x, $pdfY, $this->escapePdfText($item['text']));
            } elseif ($item['type'] === 'row') {
                $stream .= sprintf("0.25 0.25 0.25 rg BT /%s %.2F Tf %.2F %.2F Td (%s) Tj ET\n", $item['font'], $item['size'], $margin, $pdfY, $this->escapePdfText($item['left']));
                $rightWidth = $this->estimateTextWidth($item['right'], $item['size'], $item['font']);
                $rightX = max($margin + 60, $margin + $contentWidth - $rightWidth);
                $stream .= sprintf("0 0 0 rg BT /%s %.2F Tf %.2F %.2F Td (%s) Tj ET\n", $item['font'], $item['size'], $rightX, $pdfY, $this->escapePdfText($item['right']));
            }
        }

        // Draw Code39 vector barcode
        $segments = Code39Barcode::encode($barcodeValue);
        $totalUnits = array_sum(array_column($segments, 'units'));
        $unitWidth = min(1.25, $contentWidth / max(1, $totalUnits));
        $barcodeTotalWidth = $totalUnits * $unitWidth;
        $cursorX = (self::PAGE_WIDTH - $barcodeTotalWidth) / 2;
        $barcodeBottomY = $pageHeight - ($barcodeY + $barcodeHeight);

        $stream .= "0 0 0 rg\n";
        foreach ($segments as $seg) {
            $w = $seg['units'] * $unitWidth;
            if ($seg['bar']) {
                $stream .= sprintf("%.2F %.2F %.2F %.2F re f\n", $cursorX, $barcodeBottomY, $w, $barcodeHeight);
            }
            $cursorX += $w;
        }

        return $this->assemblePdf($stream, self::PAGE_WIDTH, $pageHeight);
    }

    private function assemblePdf(string $stream, float $width, float $height): string
    {
        $objects = [
            1 => '<< /Type /Catalog /Pages 2 0 R >>',
            2 => '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            3 => sprintf('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2F %.2F] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>', $width, $height),
            4 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
            5 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
            6 => '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>',
            7 => sprintf("<< /Length %d >>\nstream\n%sendstream", strlen($stream), $stream),
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [0];

        foreach ($objects as $num => $body) {
            $offsets[$num] = strlen($pdf);
            $pdf .= "{$num} 0 obj\n{$body}\nendobj\n";
        }

        $xrefOffset = strlen($pdf);
        $pdf .= 'xref'."\n".'0 '.(count($objects) + 1)."\n";
        $pdf .= "0000000000 65535 f \n";
        foreach ($objects as $num => $_) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$num]);
        }

        $pdf .= "trailer\n<< /Size ".(count($objects) + 1)." /Root 1 0 R >>\n";
        $pdf .= "startxref\n{$xrefOffset}\n%%EOF\n";

        return $pdf;
    }

    private function escapePdfText(string $text): string
    {
        $ascii = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $text);
        $clean = $ascii !== false ? $ascii : $text;

        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $clean);
    }

    private function estimateTextWidth(string $text, float $size, string $font): float
    {
        $factor = $font === 'F3' ? 0.60 : ($font === 'F2' ? 0.54 : 0.50);

        return strlen($text) * $size * $factor;
    }

    private function truncate(string $text, int $max): string
    {
        return mb_strlen($text) > $max ? mb_substr($text, 0, $max - 1).'...' : $text;
    }

    private function formatDate(string $isoDate): string
    {
        if ($isoDate === '') {
            return '-';
        }
        $ts = strtotime($isoDate);

        return $ts !== false ? date('d/m/Y H:i', $ts) : $isoDate;
    }
}
