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
    Schema::create('infrastructures', function (Blueprint $table) {
        $table->id();
        $table->string('name');
        $table->string('type'); // contoh: 'university', 'main_road'
        $table->geometry('geom'); // Ini kolom PostGIS bawaan Laravel
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('infrastructures');
    }
};
