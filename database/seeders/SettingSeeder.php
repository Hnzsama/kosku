<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $defaults = [
            ['key' => 'kos_name', 'value' => 'KosKu Residence', 'group' => 'general'],
            ['key' => 'kos_address', 'value' => 'Jl. Contoh No. 123, Jakarta', 'group' => 'general'],
            ['key' => 'kos_phone', 'value' => '081234567890', 'group' => 'general'],
            ['key' => 'kos_cp_name', 'value' => 'Pengelola KosKu', 'group' => 'general'],
            ['key' => 'kos_cp_phone', 'value' => '081111111111', 'group' => 'general'],
            ['key' => 'late_fee_enabled', 'value' => 'false', 'group' => 'billing'],
            ['key' => 'late_fee_type', 'value' => 'fixed_per_day', 'group' => 'billing'],
            ['key' => 'late_fee_amount', 'value' => '10000', 'group' => 'billing'],
            ['key' => 'late_fee_grace_days', 'value' => '3', 'group' => 'billing'],
            [
                'key' => 'template_reminder_h_minus_3',
                'value' => "Halo *{tenant_name}* (Kamar *{room_code}*),\nIni adalah pengingat tagihan sewa *{kos_name}* periode *{period_month}* sebesar *{total_amount}* (No. {invoice_number}) yang akan jatuh tempo pada *{due_date}*.\n\nBayar praktis via QRIS/VA: {payment_url}",
                'group' => 'notification',
            ],
            [
                'key' => 'template_reminder_due_date',
                'value' => "Halo *{tenant_name}* (Kamar *{room_code}*),\nTagihan sewa *{kos_name}* periode *{period_month}* sebesar *{total_amount}* (No. {invoice_number}) jatuh tempo *hari ini ({due_date})*.\n\nSegera selesaikan pembayaran di: {payment_url}",
                'group' => 'notification',
            ],
            [
                'key' => 'template_reminder_h_plus_3',
                'value' => "Halo *{tenant_name}* (Kamar *{room_code}*),\nTagihan sewa *{kos_name}* periode *{period_month}* sebesar *{total_amount}* (No. {invoice_number}) telah melewati jatuh tempo pada *{due_date}*.\n\nMohon segera melakukan pembayaran di: {payment_url}",
                'group' => 'notification',
            ],
        ];

        foreach ($defaults as $item) {
            Setting::query()->firstOrCreate(
                ['key' => $item['key']],
                ['value' => $item['value'], 'group' => $item['group']],
            );
        }
    }
}
