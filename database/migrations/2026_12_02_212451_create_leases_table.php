<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('leases', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('room_id')->constrained()->restrictOnDelete();
            $table->foreignId('tenant_id')->constrained()->restrictOnDelete();
            $table->string('status', 20)->default('booked')->index();
            $table->date('booking_date')->nullable();
            $table->date('check_in_date')->nullable();
            $table->unsignedTinyInteger('due_day')->default(1);
            $table->date('end_date')->nullable();
            $table->unsignedBigInteger('monthly_rent');
            $table->unsignedBigInteger('deposit_amount')->default(0);
            $table->unsignedBigInteger('deposit_paid')->default(0);
            $table->unsignedBigInteger('deposit_refunded')->default(0);
            $table->unsignedBigInteger('deposit_deduction')->default(0);
            $table->text('deposit_notes')->nullable();
            $table->boolean('prorate_first_month')->default(false);
            $table->json('check_in_inventory_snapshot')->nullable();
            $table->json('check_out_inventory_snapshot')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();

            $table->index(['room_id', 'status']);
            $table->index(['tenant_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leases');
    }
};
