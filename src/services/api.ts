import axios, { AxiosError, AxiosInstance } from 'axios';
import { getAccessToken, clearAccessToken } from '@/lib/auth-store';
import qs from 'qs';

export interface ApiErrorBody {
  code?: string;
  message?: string;
  details?: unknown;
}

const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  paramsSerializer: (params) => {
    return qs.stringify(params, { arrayFormat: 'repeat', encode: true });
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  // Para FormData, não definir Content-Type — o browser adiciona o boundary automaticamente
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

export function getApiErrorMessage(error: unknown): string {
  if (!error) return 'Ocorreu um erro. Tente novamente.';
  const axiosErr = error as AxiosError<ApiErrorBody>;
  const msg = axiosErr.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  if (axiosErr.response?.status === 401) return 'Sessão expirada. Faça login novamente.';
  if (axiosErr.response?.status === 403) return 'Você não tem permissão para esta ação.';
  if (axiosErr.response?.status === 404) return 'Recurso não encontrado.';
  if (axiosErr.response?.status && axiosErr.response.status >= 500) {
    return 'Erro no servidor. Tente novamente mais tarde.';
  }
  if (axiosErr.message) return axiosErr.message;
  if (error instanceof Error) return error.message;
  return 'Ocorreu um erro. Tente novamente.';
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        const isCompany = path.startsWith('/company');
        const loginPath = isCompany ? '/login/company' : '/login/student';
        if (path !== loginPath && !path.startsWith('/login/')) {
          clearAccessToken();
          console.error('Sessão expirada. Redirecionando para login...');
          window.location.href = loginPath;
        }
      }
    }
    return Promise.reject(error);
  }
);

export { api };