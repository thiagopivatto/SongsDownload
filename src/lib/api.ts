export type ApiErrorBody = {
  code: string;
  message: string;
  diagnosticId: string;
  resolution?: string;
};

export type ApiResponse<T> = {
  success: boolean;
  data: T | null;
  meta: {
    requestId: string;
    timestamp: string;
  };
  error: ApiErrorBody | null;
};

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function ok<T>(data: T, requestId = createRequestId()): ApiResponse<T> {
  return {
    success: true,
    data,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
    },
    error: null,
  };
}

export function fail(
  error: ApiErrorBody,
  requestId = createRequestId(),
): ApiResponse<null> {
  return {
    success: false,
    data: null,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
    },
    error,
  };
}
