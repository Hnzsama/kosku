<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table): void {
            $table->unsignedBigInteger('admin_fee')->default(0)->after('amount');
            $table->string('payment_channel', 30)->nullable()->after('method');
            $table->string('va_number', 64)->nullable()->after('snap_redirect_url');
            $table->text('qris_url')->nullable()->after('va_number');
            $table->text('qris_string')->nullable()->after('qris_url');
            $table->timestamp('expires_at')->nullable()->after('paid_at');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table): void {
            $table->dropColumn([
                'admin_fee',
                'payment_channel',
                'va_number',
                'qris_url',
                'qris_string',
                'expires_at',
            ]);
        });
    }
};
