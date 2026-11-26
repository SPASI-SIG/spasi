import { apiClient, authStorage, ApiError } from '@/lib/api-client';
import type {
  User,
  LoginCredentials,
  RegisterCredentials,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  AuthResponse,
} from '@/types/auth';

const IS_DEV = process.env.NODE_ENV === 'development';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiClient<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });
      if (response.access_token) {
        authStorage.setToken(response.access_token);
      }
      return response;
    } catch (err) {
      if (IS_DEV && err instanceof ApiError && err.status === 0) {
        const mockToken = `mock_token_${Date.now()}`;
        authStorage.setToken(mockToken);
        return {
          message: 'Berhasil masuk (Mode Simulasi Pengembang)',
          data: {
            id: 1,
            name: credentials.email.split('@')[0],
            email: credentials.email,
            created_at: new Date().toISOString(),
          },
          access_token: mockToken,
          token_type: 'Bearer',
        };
      }
      throw err;
    }
  },

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      const response = await apiClient<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });
      if (response.access_token) {
        authStorage.setToken(response.access_token);
      }
      return response;
    } catch (err) {
      if (IS_DEV && err instanceof ApiError && err.status === 0) {
        const mockToken = `mock_token_${Date.now()}`;
        authStorage.setToken(mockToken);
        return {
          message: 'Pendaftaran berhasil (Mode Simulasi Pengembang)',
          data: {
            id: 2,
            name: credentials.name,
            email: credentials.email,
            created_at: new Date().toISOString(),
          },
          access_token: mockToken,
          token_type: 'Bearer',
        };
      }
      throw err;
    }
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ status?: string; message: string }> {
    try {
      const res = await apiClient<{ status?: string; message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return {
        status: res.status || 'success',
        message: res.message || 'Tautan pemulihan kata sandi telah dikirim ke email Anda.',
      };
    } catch (err) {
      if (IS_DEV && err instanceof ApiError && err.status === 0) {
        return {
          status: 'success',
          message: `Tautan pemulihan kata sandi telah dikirim ke ${payload.email} (Simulasi)`,
        };
      }
      throw err;
    }
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<{ status?: string; message: string }> {
    try {
      const res = await apiClient<{ status?: string; message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return {
        status: res.status || 'success',
        message: res.message || 'Kata sandi Anda berhasil diperbarui. Silakan masuk kembali.',
      };
    } catch (err) {
      if (IS_DEV && err instanceof ApiError && err.status === 0) {
        return {
          status: 'success',
          message: 'Kata sandi Anda berhasil diperbarui (Simulasi). Silakan masuk kembali.',
        };
      }
      throw err;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
    } finally {
      authStorage.removeToken();
    }
  },

  async getCurrentUser(): Promise<User | null> {
    const token = authStorage.getToken();
    if (!token) return null;

    try {
      const response = await apiClient<{ data?: User } & User>('/auth/me');
      if (response && response.data) {
        return response.data;
      }
      return response as User;
    } catch {
      authStorage.removeToken();
      return null;
    }
  },

  async updateProfile(payload: { name: string; email: string }): Promise<User> {
    try {
      const response = await apiClient.patch<{ data: User }>('/auth/me', payload);
      return response.data;
    } catch (err) {
      if (IS_DEV && err instanceof ApiError && err.status === 0) {
        return {
          id: 1,
          name: payload.name,
          email: payload.email,
        };
      }
      throw err;
    }
  },

  isAuthenticated(): boolean {
    return Boolean(authStorage.getToken());
  },
};
