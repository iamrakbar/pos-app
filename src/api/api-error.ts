import { t } from "@/locales";

export type ApiErrorOptions = {
  status: number;
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
  raw?: unknown;
  retryAfterMs?: number;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: Record<string, string[]>;
  raw?: unknown;
  retryAfterMs?: number;

  constructor(opts: ApiErrorOptions) {
    super(opts.message);
    this.name = "ApiError";
    this.status = opts.status;
    this.code = opts.code;
    this.errors = opts.errors;
    this.raw = opts.raw;
    this.retryAfterMs = opts.retryAfterMs;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.status === 503) return t("errors.serviceUnavailable");
    if (error.status === 429)
      return error.retryAfterMs
        ? t("accountAuth.retryAfter", { seconds: Math.ceil(error.retryAfterMs / 1000) })
        : t("errors.tooManyRequests");
    if (error.status === 0 && error.code !== "SESSION_CHANGED") return t("offline.errorMessage");
    if (error.status === 403) return t("accountAuth.permissionDenied");
    if (error.status === 409) return error.message || t("accountAuth.conflict");
    if (error.status >= 500) return t("errors.serverError");
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return t("errors.unexpected");
}
