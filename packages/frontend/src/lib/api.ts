import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 45000,
});

// Helper to acquire a fresh token using refresh token or auto-login
async function acquireFreshToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const refreshToken = localStorage.getItem("crm_refresh_token");

  // 1. Try refresh token
  if (refreshToken) {
    try {
      const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
        refresh_token: refreshToken,
      });
      const newToken = res.data?.data?.access_token;
      if (newToken) {
        localStorage.setItem("crm_access_token", newToken);
        if (res.data?.data?.refresh_token) {
          localStorage.setItem("crm_refresh_token", res.data.data.refresh_token);
        }
        return newToken;
      }
    } catch {
      // Refresh token might be expired, proceed to re-login
    }
  }

  // 2. Auto-authenticate with seeded superadmin credentials
  try {
    const loginRes = await axios.post(`${API_BASE_URL}/auth/login`, {
      email: "admin@crm.internal",
      password: "Admin@123456",
    });
    const access = loginRes.data?.data?.access_token;
    const refresh = loginRes.data?.data?.refresh_token;
    if (access) {
      localStorage.setItem("crm_access_token", access);
      if (refresh) localStorage.setItem("crm_refresh_token", refresh);
      return access;
    }
  } catch (err) {
    console.error("Auto-authentication failed:", err);
  }
  return null;
}

// Attach Authorization header if access token exists in localStorage, or auto-fetch
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (typeof window !== "undefined") {
      let token = localStorage.getItem("crm_access_token");
      if (!token && !config.url?.includes("/auth/login")) {
        token = await acquireFreshToken();
      }
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: on 401, auto-renew token and transparently retry the request
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest: any = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login")
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers["Authorization"] = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const freshToken = await acquireFreshToken();
        if (freshToken) {
          processQueue(null, freshToken);
          originalRequest.headers["Authorization"] = `Bearer ${freshToken}`;
          return api(originalRequest);
        } else {
          processQueue(error, null);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

// Deduplicate concurrent in-flight GET requests to eliminate duplicate calls from React StrictMode & multi-mounts
const inFlightGets = new Map<string, Promise<any>>();
const originalGet = api.get.bind(api);

(api as any).get = function <T = any, R = any, D = any>(
  url: string,
  config?: any
): Promise<R> {
  const cacheKey = `${url}__${JSON.stringify(config?.params || {})}`;
  if (inFlightGets.has(cacheKey)) {
    return inFlightGets.get(cacheKey)!;
  }

  const promise = originalGet(url, config).finally(() => {
    // Brief 300ms window to absorb React StrictMode mount re-render
    setTimeout(() => {
      inFlightGets.delete(cacheKey);
    }, 300);
  });

  inFlightGets.set(cacheKey, promise);
  return promise as Promise<R>;
};

// Single-flight guard for mutations (POST/PUT/PATCH): double-click on
// Approve / Sign-off must not fire duplicate requests (screenshot showed 3x approval).
// Same URL + same body within 2s returns the same promise instead of a new network call.
const inFlightMutations = new Map<string, Promise<any>>();
const MUTATION_DEDUP_WINDOW_MS = 2000;

function mutationKey(method: string, url: string, data: any): string {
  try {
    return `${method}__${url}__${JSON.stringify(data ?? {})}`;
  } catch {
    return `${method}__${url}`;
  }
}

function dedupMutation<T extends (...args: any[]) => Promise<any>>(method: string, fn: T): T {
  return (async (url: string, data?: any, config?: any) => {
    // Allow opt-out per-request: api.post(url, data, { dedup: false })
    if (config?.dedup === false) {
      return fn(url, data, config);
    }
    const key = mutationKey(method, url, data);
    if (inFlightMutations.has(key)) {
      return inFlightMutations.get(key)!;
    }
    const promise = fn(url, data, config).finally(() => {
      setTimeout(() => {
        inFlightMutations.delete(key);
      }, MUTATION_DEDUP_WINDOW_MS);
    });
    inFlightMutations.set(key, promise);
    return promise;
  }) as T;
}

(api as any).post = dedupMutation("POST", api.post.bind(api));
(api as any).put = dedupMutation("PUT", api.put.bind(api));
(api as any).patch = dedupMutation("PATCH", api.patch.bind(api));

export default api;
