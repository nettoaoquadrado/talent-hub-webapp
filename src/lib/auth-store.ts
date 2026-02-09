/**
 * Armazenamento do access token no cliente (localStorage).
 * Usado pelo interceptor do api.ts para enviar Authorization: Bearer <token>.
 */

const TOKEN_KEY = 'talent_hub_access_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  return !!getAccessToken();
}

export function getUserId(): string | null {
  if (typeof window === 'undefined') return null;
  const token = getAccessToken();
  if (!token) return null;
  
  const base64 = token.split('.')[1];
  const payload = JSON.parse(atob(base64));
  return payload.id;
}