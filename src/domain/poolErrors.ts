import { formatDateOnly } from "./format";

/** 领取线索时后端可能返回的业务错误码。 */
export type ClaimErrorCode =
  | "POOL_ALREADY_CLAIMED"
  | "POOL_DAILY_LIMIT"
  | "LEAD_HOLDING_LIMIT"
  | "POOL_RECLAIM_COOLDOWN";

export const CLAIM_ERROR_CODES: ClaimErrorCode[] = [
  "POOL_ALREADY_CLAIMED",
  "POOL_DAILY_LIMIT",
  "LEAD_HOLDING_LIMIT",
  "POOL_RECLAIM_COOLDOWN"
];

export interface ClaimErrorDetails {
  /** POOL_RECLAIM_COOLDOWN：可再次领取的时间（ISO 8601 或 YYYY-MM-DD）。 */
  availableAt?: string;
  /** POOL_DAILY_LIMIT / LEAD_HOLDING_LIMIT：对应的上限值。 */
  limit?: number;
}

export interface ClaimErrorNotice {
  /** 后端错误码；非四类业务错误时为 UNKNOWN_CLAIM_ERROR。 */
  code: ClaimErrorCode | "UNKNOWN_CLAIM_ERROR";
  /** 展示给业务员的中文提示（Toast 与内联提示共用）。 */
  message: string;
}

function limitSuffix(limit: number | undefined): string {
  return typeof limit === "number" && Number.isFinite(limit) ? `（上限 ${limit} 条）` : "";
}

/**
 * 把领取失败的原始错误映射为中文提示。
 * 冷却期提示必须带上「可再次领取」的具体日期，日期取后端 details.availableAt。
 */
export function mapClaimError(
  code: string | null | undefined,
  details: ClaimErrorDetails = {}
): ClaimErrorNotice {
  switch (code) {
    case "POOL_ALREADY_CLAIMED":
      return {
        code: "POOL_ALREADY_CLAIMED",
        message: "该线索已被其他业务员领取，请刷新列表后再试。"
      };
    case "POOL_DAILY_LIMIT":
      return {
        code: "POOL_DAILY_LIMIT",
        message: `今日领取已达上限${limitSuffix(details.limit)}，请明日再领取。`
      };
    case "LEAD_HOLDING_LIMIT":
      return {
        code: "LEAD_HOLDING_LIMIT",
        message: `当前持有线索已达上限${limitSuffix(details.limit)}，请先跟进或放弃部分线索后再领取。`
      };
    case "POOL_RECLAIM_COOLDOWN": {
      const date = formatDateOnly(details.availableAt);
      return {
        code: "POOL_RECLAIM_COOLDOWN",
        message: date
          ? `该线索处于回收冷却期，最早可于 ${date} 再次领取。`
          : "该线索处于回收冷却期，请稍后再试。"
      };
    }
    default:
      return { code: "UNKNOWN_CLAIM_ERROR", message: "领取失败，请稍后重试或联系主管。" };
  }
}

/** 从任意异常里取出业务错误码与明细，映射为中文提示。 */
export function mapClaimFailure(error: unknown): ClaimErrorNotice {
  if (typeof error === "object" && error !== null) {
    const candidate = error as { code?: unknown; details?: unknown };
    const code = typeof candidate.code === "string" ? candidate.code : undefined;
    const details = (candidate.details ?? {}) as ClaimErrorDetails;
    return mapClaimError(code, details);
  }
  return mapClaimError(undefined);
}
