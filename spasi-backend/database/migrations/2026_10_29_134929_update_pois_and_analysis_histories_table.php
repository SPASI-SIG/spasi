<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Pastikan ekstensi postgis aktif
        DB::statement('CREATE EXTENSION IF NOT EXISTS postgis;');

        // Lengkapi tabel pois
        Schema::table('pois', function (Blueprint $table) {
            $table->string('place_id')->nullable()->unique();
            $table->string('osm_id')->nullable();
            $table->string('name')->default('Bisnis Tanpa Nama');
            $table->string('sector')->default('fnb'); // fnb, retail, services
            $table->string('primary_type')->nullable(); // cafe, restaurant, bakery, etc.
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->decimal('rating', 3, 1)->nullable();
            $table->integer('user_rating_count')->default(0);
            $table->string('price_level')->nullable();
            $table->text('formatted_address')->nullable();
            $table->string('quadrant')->nullable(); // NE, NW, SW, SE
            $table->json('metadata')->nullable();
        });

        // Add PostGIS geometry column for pois if not exists
        DB::statement("ALTER TABLE pois ADD COLUMN IF NOT EXISTS geom geometry(Point, 4326);");
        DB::statement("CREATE INDEX IF NOT EXISTS pois_geom_idx ON pois USING GIST (geom);");

        // Lengkapi tabel analysis_histories
        Schema::table('analysis_histories', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title')->default('Analisis Lokasi Baru');
            $table->string('address')->nullable();
            $table->string('business_type')->default('fnb');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->integer('radius_meters')->default(1000);
            $table->decimal('score', 5, 2)->default(0);
            $table->string('classification')->default('Layak');
            $table->string('image_url')->nullable();
            $table->json('quadrants_summary')->nullable();
            $table->json('kpi_data')->nullable();
            $table->json('raw_response')->nullable();
        });

        // Add PostGIS geometry column for analysis_histories if not exists
        DB::statement("ALTER TABLE analysis_histories ADD COLUMN IF NOT EXISTS geom geometry(Point, 4326);");
        DB::statement("CREATE INDEX IF NOT EXISTS analysis_histories_geom_idx ON analysis_histories USING GIST (geom);");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('analysis_histories', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropColumn([
                'user_id',
                'title',
                'address',
                'business_type',
                'latitude',
                'longitude',
                'radius_meters',
                'score',
                'classification',
                'image_url',
                'quadrants_summary',
                'kpi_data',
                'raw_response',
            ]);
        });

        DB::statement("ALTER TABLE analysis_histories DROP COLUMN IF EXISTS geom;");

        Schema::table('pois', function (Blueprint $table) {
            $table->dropColumn([
                'place_id',
                'osm_id',
                'name',
                'sector',
                'primary_type',
                'latitude',
                'longitude',
                'rating',
                'user_rating_count',
                'price_level',
                'formatted_address',
                'quadrant',
                'metadata',
            ]);
        });

        DB::statement("ALTER TABLE pois DROP COLUMN IF EXISTS geom;");
    }
};
