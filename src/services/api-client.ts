import { APP_CONFIG } from "../core/config.ts";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiClientConfig {
  baseUrl?: string;
  defaultHeaders?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiRequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  credentials?: RequestCredentials;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
  headers: Headers;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(message: string, status = 0, details: unknown = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

/**
 * Generic frontend HTTP client foundation.
 * Backend endpoints, headers, and response schemas must be confirmed before binding features.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly timeoutMs: number;

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = (config.baseUrl ?? "").replace(/\/+$/, "");
    this.defaultHeaders = { ...(config.defaultHeaders ?? {}) };
    this.timeoutMs = config.timeoutMs ?? APP_CONFIG.requestTimeoutMs;
  }

  private buildUrl(path: string, query?: ApiRequestOptions["query"]): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const rawUrl = this.baseUrl ? `${this.baseUrl}${normalizedPath}` : normalizedPath;

    if (!query) return rawUrl;

    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    });

    const queryString = params.toString();
    if (!queryString) return rawUrl;
    return `${rawUrl}${rawUrl.includes("?") ? "&" : "?"}${queryString}`;
  }

  async request<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const timeoutId = timeoutMs > 0 ? window.setTimeout(() => controller.abort(), timeoutMs) : null;

    if (options.signal) {
      if (options.signal.aborted) {
        controller.abort();
      } else {
        options.signal.addEventListener("abort", () => controller.abort(), { once: true });
      }
    }

    const headers: Record<string, string> = {
      ...this.defaultHeaders,
      ...(options.headers ?? {}),
    };

    let requestBody: BodyInit | undefined;
    if (options.body !== undefined) {
      if (
        options.body instanceof FormData ||
        options.body instanceof URLSearchParams ||
        typeof options.body === "string"
      ) {
        requestBody = options.body;
      } else {
        if (!headers["Content-Type"]) {
          headers["Content-Type"] = "application/json";
        }
        requestBody = JSON.stringify(options.body);
      }
    }

    try {
      const response = await window.fetch(this.buildUrl(path, options.query), {
        method: options.method ?? "GET",
        headers,
        body: requestBody,
        signal: controller.signal,
        credentials: options.credentials,
      });

      const contentType = response.headers.get("content-type") ?? "";
      const payload = contentType.includes("application/json")
        ? await response.json().catch(() => null)
        : await response.text().catch(() => null);

      if (!response.ok) {
        throw new ApiClientError(`HTTP ${response.status}`, response.status, payload);
      }

      return {
        ok: response.ok,
        status: response.status,
        data: payload as T,
        headers: response.headers,
      };
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
      const message = error instanceof Error ? error.message : "Network request failed";
      throw new ApiClientError(message, 0, error);
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    }
  }

  get<T = unknown>(path: string, options: Omit<ApiRequestOptions, "method" | "body"> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  post<T = unknown>(path: string, body?: unknown, options: Omit<ApiRequestOptions, "method" | "body"> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: "POST", body });
  }

  put<T = unknown>(path: string, body?: unknown, options: Omit<ApiRequestOptions, "method" | "body"> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: "PUT", body });
  }

  patch<T = unknown>(path: string, body?: unknown, options: Omit<ApiRequestOptions, "method" | "body"> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: "PATCH", body });
  }

  delete<T = unknown>(path: string, options: Omit<ApiRequestOptions, "method" | "body"> = {}): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient({
  baseUrl: APP_CONFIG.apiBaseUrl,
  timeoutMs: APP_CONFIG.requestTimeoutMs,
});
