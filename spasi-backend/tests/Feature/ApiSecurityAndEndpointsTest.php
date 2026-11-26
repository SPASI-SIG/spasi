<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ApiSecurityAndEndpointsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->artisan('migrate', [
            '--path' => 'database/migrations/0001_01_01_000000_create_users_table.php',
        ]);
        $this->artisan('migrate', [
            '--path' => 'database/migrations/2026_08_23_154226_create_personal_access_tokens_table.php',
        ]);
        $this->artisan('migrate', [
            '--path' => 'database/migrations/0001_01_01_000001_create_cache_table.php',
        ]);
        $this->artisan('migrate', [
            '--path' => 'database/migrations/2026_09_30_110920_create_regions_table.php',
        ]);
        $this->artisan('migrate', [
            '--path' => 'database/migrations/2026_09_30_110921_create_pois_table.php',
        ]);
        $this->artisan('migrate', [
            '--path' => 'database/migrations/2026_09_30_110922_create_criterias_table.php',
        ]);

        Cache::flush();
    }

    protected function tearDown(): void
    {
        Cache::flush();
        parent::tearDown();
    }

    public function test_health_endpoint_returns_ok_status(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonStructure(['status', 'service', 'timestamp'])
            ->assertJson([
                'status' => 'ok',
                'service' => 'spasi-api',
            ]);
    }

    public function test_criteria_index_works_and_stub_write_routes_are_removed(): void
    {
        $this->getJson('/api/v1/criteria')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $this->postJson('/api/v1/criteria', ['name' => 'Test'])
            ->assertStatus(405);
    }

    public function test_regions_endpoints_and_geojson_id_sanitization(): void
    {
        $this->getJson('/api/v1/regions')
            ->assertOk()
            ->assertJsonCount(6, 'data');

        $geojsonResponse = $this->getJson('/api/v1/regions/' . urlencode('<script>alert(1)<svg>') . '/geojson');

        $geojsonResponse->assertOk()
            ->assertJsonPath('type', 'Feature');

        $id = (string) $geojsonResponse->json('properties.id');
        $name = (string) $geojsonResponse->json('properties.name');

        $this->assertStringNotContainsString('<', $id);
        $this->assertStringNotContainsString('>', $id);
        $this->assertStringNotContainsString('<script>', $name);
    }

    public function test_pois_index_is_public_and_sync_requires_authentication(): void
    {
        $this->getJson('/api/v1/pois')
            ->assertOk()
            ->assertJsonStructure(['message', 'data']);

        $this->postJson('/api/v1/pois/sync', ['category' => 'cafe'])
            ->assertStatus(401);
    }

    public function test_show_history_rejects_non_numeric_id_cleanly_with_404(): void
    {
        $this->getJson('/api/v1/analysis/history/not-a-number')
            ->assertStatus(404);
    }

    public function test_scan_quadrants_validates_coordinates_and_sector(): void
    {
        $response = $this->postJson('/api/v1/analysis/scan-quadrants', [
            'lat' => 999,
            'lng' => 999,
            'sector' => 'invalid',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['lat', 'lng', 'sector']);
    }

    public function test_ai_insights_validates_question_and_uses_deterministic_fallback_without_key(): void
    {
        $this->postJson('/api/v1/ai/insights', [
            'analysis_data' => ['title' => 'Kafe'],
            'question' => '',
        ])->assertStatus(422)->assertJsonValidationErrors(['question']);

        $this->postJson('/api/v1/ai/insights', [
            'analysis_data' => ['title' => 'Kafe'],
            'question' => str_repeat('a', 1001),
        ])->assertStatus(422)->assertJsonValidationErrors(['question']);

        config(['services.gemini.api_key' => '']);
        Http::fake();

        $valid = $this->postJson('/api/v1/ai/insights', [
            'analysis_data' => [
                'title' => 'Kafe Pajajaran',
                'sector' => 'fnb',
                'radius_meters' => 1000,
                'score' => 84.5,
                'classification' => 'Sangat Layak',
                'pois' => [],
            ],
            'question' => 'Bagaimana strategi diferensiasi di sini?',
        ]);

        Http::assertNothingSent();
        $valid->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure(['status', 'message', 'data' => ['answer'], 'insight']);

        $this->assertNotEmpty($valid->json('insight'));
        $this->assertSame($valid->json('insight'), $valid->json('data.answer'));
    }

    public function test_sanctum_auth_lifecycle_and_profile_update(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'SPASI User',
            'email' => 'Tester@Spasi.test',
            'password' => 'password123',
        ])->assertStatus(422)->assertJsonValidationErrors(['password']);

        $register = $this->postJson('/api/v1/auth/register', [
            'name' => 'SPASI User',
            'email' => 'Tester@Spasi.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $register->assertStatus(201)
            ->assertJsonStructure(['message', 'data', 'access_token', 'token_type']);

        $login = $this->postJson('/api/v1/auth/login', [
            'email' => '  TESTER@spasi.test  ',
            'password' => 'password123',
        ]);

        $login->assertOk();
        $token = (string) $login->json('access_token');

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'tester@spasi.test');

        $this->withToken($token)
            ->patchJson('/api/v1/auth/me', [
                'name' => 'SPASI Updated',
                'email' => 'Updated@Spasi.test',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'SPASI Updated')
            ->assertJsonPath('data.email', 'updated@spasi.test');

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);
    }

    public function test_forgot_password_returns_generic_message_without_enumeration(): void
    {
        $response = $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'nonexistent@example.com',
        ]);

        $response->assertOk()
            ->assertJson([
                'message' => 'Jika email terdaftar, tautan reset password telah dikirim ke email Anda.',
            ]);
    }

    public function test_auth_endpoints_enforce_rate_limiting(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'nobody@spasi.test',
                'password' => 'wrong-password',
            ])->assertStatus(401);
        }

        $this->postJson('/api/v1/auth/login', [
            'email' => 'nobody@spasi.test',
            'password' => 'wrong-password',
        ])->assertStatus(429);
    }
}
