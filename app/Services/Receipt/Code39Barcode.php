<?php

namespace App\Services\Receipt;

class Code39Barcode
{
    /** @var array<int|string, string> */
    private const array PATTERNS = [
        '0' => '000110100',
        '1' => '100100001',
        '2' => '001100001',
        '3' => '101100000',
        '4' => '000110001',
        '5' => '100110000',
        '6' => '001110000',
        '7' => '000100101',
        '8' => '100100100',
        '9' => '001100100',
        'A' => '100001001',
        'B' => '001001001',
        'C' => '101001000',
        'D' => '000011001',
        'E' => '100011000',
        'F' => '001011000',
        'G' => '000001101',
        'H' => '100001100',
        'I' => '001001100',
        'J' => '000011100',
        'K' => '100000011',
        'L' => '001000011',
        'M' => '101000010',
        'N' => '000010011',
        'O' => '100010010',
        'P' => '001010010',
        'Q' => '000000111',
        'R' => '100000110',
        'S' => '001000110',
        'T' => '000010110',
        'U' => '110000001',
        'V' => '011000001',
        'W' => '111000000',
        'X' => '010010001',
        'Y' => '110010000',
        'Z' => '011010000',
        '-' => '010000101',
        '.' => '110000100',
        ' ' => '011000100',
        '*' => '010010100',
    ];

    /**
     * @return list<array{bar: bool, units: int}>
     */
    public static function encode(string $value): array
    {
        $sanitized = strtoupper(preg_replace('/[^A-Z0-9\-. ]/', '-', $value) ?? '');
        $full = '*'.$sanitized.'*';
        $segments = [];

        $chars = str_split($full);
        foreach ($chars as $idx => $char) {
            $pattern = self::PATTERNS[$char] ?? self::PATTERNS['-'];
            for ($i = 0; $i < 9; $i++) {
                $isBar = $i % 2 === 0;
                $units = $pattern[$i] === '1' ? 3 : 1;
                $segments[] = ['bar' => $isBar, 'units' => $units];
            }

            if ($idx < count($chars) - 1) {
                $segments[] = ['bar' => false, 'units' => 1];
            }
        }

        return $segments;
    }
}
