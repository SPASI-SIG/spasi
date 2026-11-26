<?php

namespace Tests\Unit;

use App\Services\SpatialScanService;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SpatialScanServiceTest extends TestCase
{
    public function test_calculate_quadrants_returns_ordered_bounds_for_all_four_quadrants(): void
    {
        $service = new SpatialScanService();
        $quadrants = $service->calculateQuadrants(-6.5971, 106.8060, 1000);

        $this->assertSame(['NE', 'NW', 'SW', 'SE'], array_keys($quadrants));

        foreach ($quadrants as $code => $q) {
            $this->assertSame($code, $q['code']);
            $this->assertLessThan($q['bounds']['high']['latitude'], $q['bounds']['low']['latitude']);
            $this->assertLessThan($q['bounds']['high']['longitude'], $q['bounds']['low']['longitude']);
        }
    }

    public function test_resolve_query_text_prioritizes_compound_phrases_before_single_words(): void
    {
        $service = new SpatialScanService();

        $this->assertSame(
            'cuci sepatu OR laundry sepatu OR shoes care',
            $service->resolveQueryText('services', 'Cuci Sepatu Express')
        );

        $this->assertSame(
            'kafe OR coffee shop OR kedai kopi',
            $service->resolveQueryText('fnb', 'Kedai Kopi Pajajaran')
        );

        $this->assertSame(
            'kafe OR cafe OR restoran OR restaurant OR bakery',
            $service->resolveQueryText('fnb', null)
        );
    }

    public function test_scan_all_quadrants_skips_google_http_calls_when_api_key_is_empty(): void
    {
        config(['services.google.places_api_key' => '']);
        Http::fake();

        $service = new SpatialScanService();
        $result = $service->scanAllQuadrants(-6.5971, 106.8060, 1000, 'fnb', 'Test Cafe');

        Http::assertNothingSent();
        $this->assertArrayHasKey('score', $result);
        $this->assertArrayHasKey('classification', $result);
        $this->assertArrayHasKey('quadrants', $result);
        $this->assertArrayHasKey('pois', $result);
        $this->assertArrayHasKey('anchors', $result);
        $this->assertSame(0, $result['total_unique_points']);
    }
}
