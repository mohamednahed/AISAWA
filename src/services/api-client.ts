import { APP_CONFIG } from "../core/config.ts";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiResponseType = "auto" | "json" | "text" | "blob" | "arraybuffer";

export type ApiErrorCode =
  | "HTTP_ERROR"
  | "TIMEOUT"
  | "ABORTED"
  | "NETWORK_ERROR"
  | "PARSE_ERROR"
  | "INVALID_RESPONSE"
  | "UNCONFIGURED";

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
  responseType?: ApiResponseType;
  onUploadProgress?: (loaded: number, total: number) => void;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
  headers: Headers;
}

export interface ApiDownloadResult {
  ok: boolean;
  status: number;
  blob: Blob;
  filename: string | null;
  contentType: string;
  headers: Headers;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly details: unknown;
  readonly code: ApiErrorCode;
  readonly isAborted: boolean;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    status = 0,
    details: unknown = null,
    code: ApiErrorCode = "NETWORK_ERROR"
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
    this.code = code;
    this.isAborted = code === "ABORTED";
    this.isTimeout = code === "TIMEOUT";
  }
}

export function parseContentDispositionFilename(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(headerValue);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const plainMatch = /filename="?([^";]+)"?/i.exec(headerValue);
  return plainMatch?.[1]?.trim() || null;
}

export function mapApiErrorToI18nKey(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === "UNCONFIGURED") return "err.pendingContract";
    if (error.code === "TIMEOUT") return "err.timeout";
    if (error.code === "ABORTED") return "err.aborted";
    if (error.code === "PARSE_ERROR") return "err.invalidJson";
    if (error.code === "INVALID_RESPONSE") return "err.unexpectedResponse";
    if (error.status === 400) return "err.badRequest";
    if (error.status === 401) return "err.sessionExpired";
    if (error.status === 403) return "err.forbidden";
    if (error.status === 404) return "err.notFound";
    if (error.status === 409) return "err.conflict";
    if (error.status === 413) return "err.payloadTooLarge";
    if (error.status === 422) return "err.validation";
    if (error.status === 429) return "err.rateLimited";
    if (error.status >= 500) return "err.server";
    if (error.status === 0 || error.code === "NETWORK_ERROR") return "err.network";
  }
  return "err.unexpected";
}

function parseRawHeaders(raw: string): Headers {
  const headers = new Headers();
  raw
    .trim()
    .split(/\r?\n/)
    .forEach((line) => {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key) headers.append(key, val);
      }
    });
  return headers;
}

/**
 * Generic frontend HTTP client foundation.
 * Supports GET/POST/PUT/PATCH/DELETE, cancellation, timeouts, JSON/FormData,
 * upload progress hooks, and binary file downloads.
 * Does NOT inject authentication headers, cookies, or endpoints until backend contracts are confirmed.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly timeoutMs: number;
  private readonly activeControllers = new Set<AbortController>();
  private readonly errorListeners = new Set<(error: ApiClientError) => void>();

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = (config.baseUrl ?? "").replace(/\/+$/, "");
    this.defaultHeaders = { ...(config.defaultHeaders ?? {}) };
    this.timeoutMs = config.timeoutMs ?? APP_CONFIG.requestTimeoutMs;
  }

  onError(listener: (error: ApiClientError) => void): () => void {
    this.errorListeners.add(listener);
    return () => {
      this.errorListeners.delete(listener);
    };
  }

  private emitError(error: ApiClientError): void {
    this.errorListeners.forEach((listener) => listener(error));
  }

  cancelAll(): void {
    this.activeControllers.forEach((controller) => controller.abort());
    this.activeControllers.clear();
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

  private prepareHeadersAndBody(options: ApiRequestOptions): {
    headers: Record<string, string>;
    body: BodyInit | undefined;
  } {
    const headers: Record<string, string> = {
      ...this.defaultHeaders,
      ...(options.headers ?? {}),
    };

    if (options.body === undefined) {
      return { headers, body: undefined };
    }

    if (options.body instanceof FormData) {
      // Allow the browser to generate the multipart boundary automatically.
      delete headers["Content-Type"];
      delete headers["content-type"];
      return { headers, body: options.body };
    }

    if (
      options.body instanceof URLSearchParams ||
      options.body instanceof Blob ||
      typeof options.body === "string"
    ) {
      return { headers, body: options.body };
    }

    if (!headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json";
    }
    return { headers, body: JSON.stringify(options.body) };
  }

  private requestWithUploadProgress<T>(
    url: string,
    options: ApiRequestOptions,
    headers: Record<string, string>,
    body: BodyInit | undefined
  ): Promise<ApiResponse<T>> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const method = options.method ?? "POST";
      const timeoutMs = options.timeoutMs ?? this.timeoutMs;
      let settled = false;

      const cleanup = (): void => {
        if (options.signal && onExternalAbort) {
          options.signal.removeEventListener("abort", onExternalAbort);
        }
      };

      const fail = (err: ApiClientError): void => {
        if (settled) return;
        settled = true;
        cleanup();
        this.emitError(err);
        reject(err);
      };

      const onExternalAbort = (): void => {
        xhr.abort();
        fail(new ApiClientError("Request cancelled", 0, null, "ABORTED"));
      };

      if (options.signal) {
        if (options.signal.aborted) {
          fail(new ApiClientError("Request cancelled", 0, null, "ABORTED"));
          return;
        }
        options.signal.addEventListener("abort", onExternalAbort, { once: true });
      }

      xhr.open(method, url, true);
      if (timeoutMs > 0) xhr.timeout = timeoutMs;
      if (options.credentials === "include") xhr.withCredentials = true;

      if (options.responseType === "blob") {
        xhr.responseType = "blob";
      } else if (options.responseType === "arraybuffer") {
        xhr.responseType = "arraybuffer";
      }

      Object.entries(headers).forEach(([key, val]) => {
        xhr.setRequestHeader(key, val);
      });

      if (xhr.upload && options.onUploadProgress) {
        xhr.upload.addEventListener("progress", (ev) => {
          if (ev.lengthComputable) {
            options.onUploadProgress?.(ev.loaded, ev.total);
          }
        });
      }

      xhr.addEventListener("load", () => {
        if (settled) return;
        settled = true;
        cleanup();

        const respHeaders = parseRawHeaders(xhr.getAllResponseHeaders());
        const contentType = respHeaders.get("content-type") ?? "";
        let payload: unknown = xhr.response;

        if (!xhr.responseType || xhr.responseType === "text") {
          const text = xhr.responseText ?? "";
          if (options.responseType === "json" || contentType.includes("application/json")) {
            if (text) {
              try {
                payload = JSON.parse(text);
              } catch (parseErr) {
                if (xhr.status >= 200 && xhr.status < 300) {
                  const err = new ApiClientError("Invalid JSON response", xhr.status, parseErr, "PARSE_ERROR");
                  this.emitError(err);
                  reject(err);
                  return;
                }
                payload = text;
              }
            } else {
              payload = null;
            }
          } else {
            payload = text;
          }
        }

        if (xhr.status < 200 || xhr.status >= 300) {
          const err = new ApiClientError(`HTTP ${xhr.status}`, xhr.status, payload, "HTTP_ERROR");
          this.emitError(err);
          reject(err);
          return;
        }

        resolve({
          ok: true,
          status: xhr.status,
          data: payload as T,
          headers: respHeaders,
        });
      });

      xhr.addEventListener("timeout", () => {
        fail(new ApiClientError("Request timed out", 0, null, "TIMEOUT"));
      });
      xhr.addEventListener("error", () => {
        fail(new ApiClientError("Network request failed", 0, null, "NETWORK_ERROR"));
      });
      xhr.addEventListener("abort", () => {
        fail(new ApiClientError("Request cancelled", 0, null, "ABORTED"));
      });

      xhr.send((body as XMLHttpRequestBodyInit | undefined) ?? null);
    });
  }

  async request<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<ApiResponse<T>> {
    if (options.signal?.aborted) {
      const err = new ApiClientError("Request cancelled", 0, null, "ABORTED");
      this.emitError(err);
      throw err;
    }

    if (!this.baseUrl && !/^https?:\/\//i.test(path)) {
      const err = new ApiClientError("Backend API base URL is not configured.", 0, { path }, "UNCONFIGURED");
      this.emitError(err);
      throw err;
    }

    const url = this.buildUrl(path, options.query);
    const { headers, body } = this.prepareHeadersAndBody(options);

    if (options.onUploadProgress) {
      return this.requestWithUploadProgress<T>(url, options, headers, body);
    }

    const controller = new AbortController();
    this.activeControllers.add(controller);

    let timedOut = false;
    let abortedByCaller = false;
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const timeoutId =
      timeoutMs > 0
        ? window.setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : null;

    const onExternalAbort = (): void => {
      abortedByCaller = true;
      controller.abort();
    };

    if (options.signal) {
      options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }

    try {
      const response = await window.fetch(url, {
        method: options.method ?? "GET",
        headers,
        body,
        signal: controller.signal,
        credentials: options.credentials,
      });

      const responseType = options.responseType ?? "auto";
      const contentType = response.headers.get("content-type") ?? "";
      let payload: unknown = null;

      if (responseType === "blob") {
        payload = await response.blob();
      } else if (responseType === "arraybuffer") {
        payload = await response.arrayBuffer();
      } else if (responseType === "json" || (responseType === "auto" && contentType.includes("application/json"))) {
        const text = await response.text();
        if (text) {
          try {
            payload = JSON.parse(text);
          } catch (parseErr) {
            if (response.ok) {
              throw new ApiClientError("Invalid JSON response", response.status, parseErr, "PARSE_ERROR");
            }
            payload = text;
          }
        }
      } else {
        payload = await response.text().catch(() => null);
      }

      if (!response.ok) {
        throw new ApiClientError(`HTTP ${response.status}`, response.status, payload, "HTTP_ERROR");
      }

      return {
        ok: response.ok,
        status: response.status,
        data: payload as T,
        headers: response.headers,
      };
    } catch (error) {
      if (error instanceof ApiClientError) {
        this.emitError(error);
        throw error;
      }

      const normalized = timedOut
        ? new ApiClientError("Request timed out", 0, error, "TIMEOUT")
        : abortedByCaller || (error instanceof DOMException && error.name === "AbortError")
          ? new ApiClientError("Request cancelled", 0, error, "ABORTED")
          : new ApiClientError(
              error instanceof Error ? error.message : "Network request failed",
              0,
              error,
              "NETWORK_ERROR"
            );

      this.emitError(normalized);
      throw normalized;
    } finally {
      this.activeControllers.delete(controller);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (options.signal) {
        options.signal.removeEventListener("abort", onExternalAbort);
      }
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

  async download(
    path: string,
    options: Omit<ApiRequestOptions, "responseType"> = {}
  ): Promise<ApiDownloadResult> {
    const response = await this.request<Blob>(path, {
      ...options,
      method: options.method ?? "GET",
      responseType: "blob",
    });

    return {
      ok: response.ok,
      status: response.status,
      blob: response.data,
      filename: parseContentDispositionFilename(response.headers.get("content-disposition")),
      contentType: response.headers.get("content-type") ?? "application/octet-stream",
      headers: response.headers,
    };
  }
}

export const apiClient = new ApiClient({
  baseUrl: APP_CONFIG.apiBaseUrl,
  timeoutMs: APP_CONFIG.requestTimeoutMs,
});
