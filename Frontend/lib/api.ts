import axios from "axios";

const TOKEN_KEY = "notepulse_token";
export const PAGE_SIZE = 10;

// The token stays in this browser only. The server verifies it on every request.
export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string | null): void {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Storage is blocked: the session lasts for this page only
    }
  },
};

// Same-origin base path. next.config.ts forwards it to the backend.
export const api = axios.create({ baseURL: "/api/v1", timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns an axios or backend error into one readable line
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errorMessages?: { message: string }[] }
      | undefined;
    const details = data?.errorMessages?.map((e) => e.message).join("; ");
    return details || data?.message || err.message;
  }
  return "Something went wrong";
}

export const formatDate = (iso: string) => new Date(iso).toLocaleString();
