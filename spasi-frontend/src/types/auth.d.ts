export interface User {
  id: string | number;
  name: string;
  email: string;
  avatar?: string;
  created_at?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  password_confirmation?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface AuthResponse {
  message?: string;
  data?: User;
  access_token?: string;
  token_type?: string;
  errors?: Record<string, string[]>;
}
