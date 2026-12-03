<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSettingsRequest;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function index(): Response
    {
        $settings = Setting::query()->pluck('value', 'key');

        return Inertia::render('admin/settings/index', [
            'settings' => [
                'kos_name' => (string) ($settings['kos_name'] ?? 'KosKu Residence'),
                'kos_address' => (string) ($settings['kos_address'] ?? ''),
                'kos_phone' => (string) ($settings['kos_phone'] ?? ''),
                'kos_cp_name' => (string) ($settings['kos_cp_name'] ?? 'Pengelola KosKu'),
                'kos_cp_phone' => (string) ($settings['kos_cp_phone'] ?? ($settings['kos_phone'] ?? '')),
                'late_fee_enabled' => ($settings['late_fee_enabled'] ?? 'false') === 'true',
                'late_fee_type' => (string) ($settings['late_fee_type'] ?? 'fixed_per_day'),
                'late_fee_amount' => (int) ($settings['late_fee_amount'] ?? 10000),
                'late_fee_grace_days' => (int) ($settings['late_fee_grace_days'] ?? 3),
                'template_reminder_h_minus_3' => (string) ($settings['template_reminder_h_minus_3'] ?? ''),
                'template_reminder_due_date' => (string) ($settings['template_reminder_due_date'] ?? ''),
                'template_reminder_h_plus_3' => (string) ($settings['template_reminder_h_plus_3'] ?? ''),
            ],
        ]);
    }

    public function update(UpdateSettingsRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $groups = [
            'kos_name' => 'general',
            'kos_address' => 'general',
            'kos_phone' => 'general',
            'kos_cp_name' => 'general',
            'kos_cp_phone' => 'general',
            'late_fee_enabled' => 'billing',
            'late_fee_type' => 'billing',
            'late_fee_amount' => 'billing',
            'late_fee_grace_days' => 'billing',
            'template_reminder_h_minus_3' => 'notification',
            'template_reminder_due_date' => 'notification',
            'template_reminder_h_plus_3' => 'notification',
        ];

        foreach ($groups as $key => $group) {
            $value = $data[$key];
            if ($key === 'late_fee_enabled') {
                $value = $value ? 'true' : 'false';
            }
            Setting::setValue($key, $value, $group);
        }

        return back()->with('success', 'Pengaturan kos berhasil disimpan.');
    }
}
