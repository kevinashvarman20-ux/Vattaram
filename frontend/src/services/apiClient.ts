import { supabase } from "@/services/supabaseClient";
import { env } from "@/utils/env";

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 0, code = "NETWORK_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

interface StructuredErrorEnvelope {
  success: false;
  error?: {
    code?: string;
    message?: string;
  };
}

let authExpiredHandler: (() => void) | null = null;

/** Register a global handler invoked when backend responses indicate an expired/invalid session. */
export function registerAuthExpiredHandler(handler: (() => void) | null): void {
  authExpiredHandler = handler;
}

/** Execute a typed JSON HTTP request against the FastAPI backend with automatic Bearer token injection. */
export async function apiRequest<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number; skipAuth?: boolean } = {},
): Promise<T> {
  const {
    timeoutMs = 10000,
    headers,
    skipAuth = false,
    body,
    ...fetchOptions
  } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  let authHeader: Record<string, string> = {};
  if (!skipAuth && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (accessToken) {
        authHeader = { Authorization: `Bearer ${accessToken}` };
      }
    } catch {
      // Proceed without Authorization header if session retrieval fails.
    }
  }

  const contentTypeHeader: Record<string, string> =
    body && typeof body === "string" ? { "Content-Type": "application/json" } : {};

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      body,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...contentTypeHeader,
        ...authHeader,
        ...headers,
      },
    });

    if (!response.ok) {
      let errorCode = `HTTP_${response.status}`;
      let errorMessage = `Request failed with status ${response.status}`;

      try {
        const errorBody = (await response.json()) as StructuredErrorEnvelope;
        if (errorBody.error?.code) errorCode = errorBody.error.code;
        if (errorBody.error?.message) errorMessage = errorBody.error.message;
      } catch {
        // Keep HTTP fallback message if response is non-JSON.
      }

      if (response.status === 401 && authExpiredHandler && !skipAuth) {
        authExpiredHandler();
      }

      throw new ApiClientError(errorMessage, response.status, errorCode);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError("Backend request timed out.", 408, "TIMEOUT");
    }
    throw new ApiClientError(
      "Unable to reach the backend API service.",
      0,
      "UNREACHABLE",
    );
  } finally {
    window.clearTimeout(timer);
  }
}
