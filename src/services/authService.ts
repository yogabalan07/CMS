import { axiosClient } from '../api/axiosClient';
import {
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  User,
} from '../types';

export const authService = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async register(payload: RegisterRequest): Promise<AuthResponse> {
    const { data } = await axiosClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  async forgotPassword(payload: ForgotPasswordRequest): Promise<{ message: string }> {
    const { data } = await axiosClient.post<{ message: string }>('/auth/forgot-password', payload);
    return data;
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<{ message: string }> {
    const { data } = await axiosClient.post<{ message: string }>('/auth/reset-password', payload);
    return data;
  },

  async getCurrentUser(): Promise<User> {
    const { data } = await axiosClient.get<User>('/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    await axiosClient.post('/auth/logout');
  },
};
