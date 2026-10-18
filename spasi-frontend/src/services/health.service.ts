import { apiClient, ApiError } from '@/lib/api-client';
import type { ServerConnectivityStatus } from '@/types/home';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';
const IS_DEV = process.env.NODE_ENV === 'development';

export const healthService = {
  /**
   * Menguji latensi dan status konektivitas riil ke backend Laravel 13.
   * Pada mode dev saat server belum aktif, mengembalikan status 'simulated_stc'.
   */
  async checkConnectivity(): Promise<ServerConnectivityStatus> {
    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const nowIso = new Date().toISOString();

    try {
      // Coba probe endpoint auth/me atau root
      await apiClient('/auth/me', { method: 'GET' });
      const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latency = Math.max(1, Math.round(endTime - startTime));

      return {
        state: 'connected',
        latency_ms: latency,
        endpoint: API_BASE_URL,
        last_checked: nowIso,
        message: 'Terhubung ke Laravel 13 Sanctum API',
      };
    } catch (err) {
      const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latency = Math.max(1, Math.round(endTime - startTime));

      if (err instanceof ApiError) {
        // Jika 401 Unauthenticated, server sebenarnya aktif dan merespons!
        if (err.status === 401) {
          return {
            state: 'connected',
            latency_ms: latency,
            endpoint: API_BASE_URL,
            last_checked: nowIso,
            message: 'Server online (menunggu login)',
          };
        }

        // Jika status 0 (unreachable) atau 404 pada development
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
