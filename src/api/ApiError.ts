/** 后端业务错误：保留错误码与结构化明细（如冷却期可领取时间）。 */
export class ApiError extends Error {
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(code: string, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
  }
}

/** 是否为本项目的业务错误。 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
