<?php

namespace App\Console\Commands;

use App\Services\Billing\PaymentSettlementService;
use Illuminate\Console\Command;

class GenerateMonthlyInvoicesCommand extends Command
{
    /**
     * @var string
     */
    protected $signature = 'billing:generate-monthly-invoices';

    /**
     * @var string
     */
    protected $description = 'Terbitkan tagihan sewa bulanan otomatis untuk kontrak aktif (H-7 jatuh tempo)';

    public function handle(PaymentSettlementService $settlementService): int
    {
        $count = $settlementService->generateMonthlyInvoices();

        $this->info("Berhasil menerbitkan {$count} tagihan bulanan.");

        return self::SUCCESS;
    }
}
