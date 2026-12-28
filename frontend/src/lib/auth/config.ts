export const API_BASE_PATH = "/api/v1";
export const AUTH_BASE_PATH = `${API_BASE_PATH}/auth`;
export const ADMIN_ACCESS_PATH = `${API_BASE_PATH}/admin/access-check`;
export const USERS_ME_PATH = `${API_BASE_PATH}/users/me`;

const DEFAULT_API_URL = "http://localhost:4000";

export function getPublicApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const url =
    configured && configured.length > 0 ? configured : DEFAULT_API_URL;
  return url.replace(/\/+$/, "");
}

export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getPublicApiUrl()}${normalizedPath}`;
}
