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
        Schema::table('infrastructures', function (Blueprint $table) {
            $table->string('category')->nullable()->after('type'); // 'education', 'mall', 'transit'
            $table->string('sub_type')->nullable()->after('category'); // 'university', 'school', 'mall', 'train_station', 'bus_terminal', 'bus_stop'
            $table->decimal('latitude', 10, 7)->nullable()->after('sub_type');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            $table->json('metadata')->nullable()->after('geom');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('infrastructures', function (Blueprint $table) {
            $table->dropColumn(['category', 'sub_type', 'latitude', 'longitude', 'metadata']);
        });
    }
};

