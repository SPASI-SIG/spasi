import { apiClient, ApiError } from '@/lib/api-client';
import type { ServerConnectivityStatus } from '@/types/home';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';
const IS_DEV = process.env.NODE_ENV === 'development';

export const healthService = {
  async checkConnectivity(): Promise<ServerConnectivityStatus> {
    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const nowIso = new Date().toISOString();

    try {
      await apiClient('/auth/me', { method: 'GET' });
      const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latency = Math.max(1, Math.round(endTime - startTime));

      return {
        state: 'connected',
        latency_ms: latency,
        endpoint: API_BASE_URL,
        last_checked: nowIso,
        message: 'Terhubung ke Laravel Sanctum API',
      };
    } catch (err) {
      const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latency = Math.max(1, Math.round(endTime - startTime));

      if (err instanceof ApiError) {
        if (err.status === 401) {
          return {
            state: 'connected',
            latency_ms: latency,
            endpoint: API_BASE_URL,
            last_checked: nowIso,
            message: 'Server online (menunggu login)',
          };
        }

        if (IS_DEV && (err.status === 0 || err.status === 404)) {
          return {
            state: 'simulated_stc',
            latency_ms: Math.min(latency, 12),
            endpoint: API_BASE_URL,
            last_checked: nowIso,
            message: 'Mode simulasi pengembang aktif (backend belum berjalan)',
          };
        }
      }

      return {
        state: 'disconnected',
        latency_ms: 0,
        endpoint: API_BASE_URL,
        last_checked: nowIso,
        message: err instanceof Error ? err.message : 'Koneksi ke backend terputus',
      };
    }
  },
};
