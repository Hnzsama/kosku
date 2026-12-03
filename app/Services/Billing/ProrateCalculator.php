<?php

namespace App\Services\Billing;

use Carbon\CarbonInterface;

class ProrateCalculator
{
    /**
     * Calculate prorated rent from check-in date until 1 day before the next due_day,
     * rounded to the nearest Rp 1.000.
     *
     * @return array{amount: int, days_used: int, next_due_date: string}
     */
    public function calculate(int $monthlyRent, CarbonInterface $checkInDate, int $dueDay): array
    {
        $safeDueDay = max(1, min(28, $dueDay));
        $nextDueDate = $checkInDate->copy()->day($safeDueDay);

        if ($nextDueDate->lte($checkInDate)) {
            $nextDueDate = $nextDueDate->addMonthNoOverflow();
        }

        $daysUsed = max(1, (int) $checkInDate->diffInDays($nextDueDate));
        $daysInMonth = max(28, $checkInDate->daysInMonth);

        $rawAmount = ($daysUsed / $daysInMonth) * $monthlyRent;
        $roundedAmount = (int) (round($rawAmount / 1000) * 1000);

        return [
            'amount' => min($monthlyRent, max(0, $roundedAmount)),
            'days_used' => $daysUsed,
            'next_due_date' => $nextDueDate->toDateString(),
        ];
    }
}
