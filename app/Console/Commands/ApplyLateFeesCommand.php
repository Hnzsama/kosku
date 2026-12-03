<?php

namespace App\Console\Commands;

use App\Services\Billing\PaymentSettlementService;
use Illuminate\Console\Command;

class ApplyLateFeesCommand extends Command
{
    /**
     * @var string
     */
    protected $signature = 'billing:apply-late-fees';

    /**
     * @var string
     */
    protected $description = 'Tandai tagihan jatuh tempo sebagai overdue dan hitung denda keterlambatan';

    public function handle(PaymentSettlementService $settlementService): int
    {
        $count = $settlementService->applyLateFees();

        $this->info("Memperbarui {$count} tagihan jatuh tempo.");

        return self::SUCCESS;
    }
}
