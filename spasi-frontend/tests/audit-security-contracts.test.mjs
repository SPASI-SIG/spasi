import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FE_ROOT = path.resolve(__dirname, '..');
const BE_ROOT = path.resolve(FE_ROOT, '..', 'spasi-backend');

function readRel(base, relPath) {
  return fs.readFileSync(path.join(base, relPath), 'utf8');
}

describe('Frontend security, contract & cross-engine performance', () => {
  it('FullMapCanvas removes hardcoded CARTO API key and escapes quadrant tooltip name', () => {
    const src = readRel(FE_ROOT, 'src/components/home/FullMapCanvas.tsx');
    assert.equal(src.includes('cb1_4n9g_1_45fdd3ddc004a3d8acdd2000'), false);
    assert.match(src, /escapeHtml\(q\.name\)/);
    assert.match(src, /mapInstanceRef\.current\.remove\(\)/);
    assert.match(src, /preferCanvas:\s*true/);
  });

  it('health.service.ts pings /health instead of /auth/me', () => {
    const src = readRel(FE_ROOT, 'src/services/health.service.ts');
    assert.match(src, /apiClient\(['"]\/health['"]/);
    assert.equal(src.includes("'/auth/me'"), false);
  });

  it('globals.css does not force transform: none globally under prefers-reduced-motion', () => {
    const css = readRel(FE_ROOT, 'src/app/globals.css');
    const reducedBlock = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    assert.equal(reducedBlock.includes('transform: none !important'), false);
  });

  it('layout.tsx does not load duplicate Google Fonts external stylesheets', () => {
    const layout = readRel(FE_ROOT, 'src/app/layout.tsx');
    assert.equal(layout.includes('fonts.googleapis.com'), false);
    assert.equal(layout.includes('fonts.gstatic.com'), false);
  });

  it('next.config.mjs defines CSP and core security headers', () => {
    const cfg = readRel(FE_ROOT, 'next.config.mjs');
    assert.match(cfg, /Content-Security-Policy/);
    assert.match(cfg, /X-Content-Type-Options/);
    assert.match(cfg, /X-Frame-Options/);
    assert.match(cfg, /Referrer-Policy/);
    assert.match(cfg, /Permissions-Policy/);
  });
});

describe('Backend security & API route contracts', () => {
  it('routes/api.php exposes /health, protects /pois/sync, throttles endpoints, and drops stub routes', () => {
    const routes = readRel(BE_ROOT, 'routes/api.php');
    assert.match(routes, /Route::get\(['"]\/health['"]/);
    assert.match(routes, /throttle:auth/);
    assert.match(routes, /throttle:spatial-scan/);
    assert.match(routes, /throttle:ai-insights/);
    assert.match(routes, /throttle:poi-sync/);
    assert.equal(routes.includes('CriteriaController::class, \'store\''), false);
    assert.equal(routes.includes('CriteriaController::class, \'update\''), false);
    assert.equal(routes.includes('CriteriaController::class, \'destroy\''), false);

    const protectedSection = routes.slice(routes.indexOf("middleware('auth:sanctum')"));
    assert.match(protectedSection, /Route::post\(['"]\/sync['"]/);
    assert.match(protectedSection, /Route::patch\(['"]\/me['"]/);
  });

  it('AiController uses x-goog-api-key header and skips HTTP calls when API key is empty', () => {
    const ai = readRel(BE_ROOT, 'app/Http/Controllers/Api/AiController.php');
    assert.match(ai, /'x-goog-api-key'\s*=>\s*\$apiKey/);
    assert.equal(ai.includes('?key='), false);
    assert.match(ai, /if\s*\(\$apiKey\s*!==\s*''\)/);
  });

  it('config/cors.php and config/sanctum.php enforce CORS and token expiration', () => {
    const cors = readRel(BE_ROOT, 'config/cors.php');
    const sanctum = readRel(BE_ROOT, 'config/sanctum.php');
    assert.match(cors, /allowed_origins/);
    assert.match(sanctum, /SANCTUM_EXPIRATION_MINUTES/);
    assert.equal(sanctum.includes("'expiration' => null"), false);
  });
});
