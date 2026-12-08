import type {
  AbandonInput,
  AbandonResult,
  ClaimResult,
  LeadDetail,
  MyPoolStats,
  PageResult,
  PoolLead,
  PoolQuery,
  PoolSettings
} from "../domain/types";
import {
  toLeadDetail,
  toPoolLead,
  type RawLeadRecord,
  type RawMyStats,
  type RawPageResult,
  type RawPoolSettings
} from "./adapters";
import { ApiError } from "./ApiError";
import type { PoolApi } from "./poolApi";

/** 错误明细里的 snake_case 键归一化（后端 details.available_at → availableAt）。 */
function normalizeDetails(details: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!details) return {};
  const normalized: Record<string, unknown> = { ...details };
  if (normalized.availableAt === undefined && typeof details.available_at === "string") {
    normalized.availableAt = details.available_at;
  }
  return normalized;
}

/**
 * 真实后端适配器：接口未就绪时默认走 mock（见 poolApi.ts 的 createPoolApi）。
 * 对接点与字段映射见 README「mock 与真实接口对接点」。
 */
export function createHttpPoolApi(baseUrl: string): PoolApi {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${baseUrl}${path}`, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
      ...init
    });
    const payload = (await response.json().catch(() => null)) as
      | { code?: string; message?: string; details?: Record<string, unknown> }
      | null;
    if (!response.ok) {
      throw new ApiError(
        payload?.code ?? `HTTP_${response.status}`,
        payload?.message ?? `请求失败（HTTP ${response.status}）`,
        normalizeDetails(payload?.details)
      );
    }
    return payload as T;
  }

  function toQueryString(query: PoolQuery): string {
    const search = new URLSearchParams();
    if (query.industry) search.set("industry", query.industry);
    if (query.sourceChannel) search.set("source_channel", query.sourceChannel);
    if (query.enteredFrom) search.set("entered_from", query.enteredFrom);
    if (query.enteredTo) search.set("entered_to", query.enteredTo);
    if (query.keyword) search.set("keyword", query.keyword);
    if (query.page) search.set("page", String(query.page));
    if (query.pageSize) search.set("page_size", String(query.pageSize));
    const suffix = search.toString();
    return suffix ? `?${suffix}` : "";
  }

  return {
    async getPoolSettings(): Promise<PoolSettings> {
      const raw = await request<RawPoolSettings>("/api/sales/pool-settings");
      return {
        dailyClaimLimit: raw.daily_claim_limit,
        holdingLimit: raw.holding_limit,
        reclaimCooldownDays: raw.reclaim_cooldown_days,
        pageSize: raw.page_size
      };
    },
    async getMyPoolStats(): Promise<MyPoolStats> {
      const raw = await request<RawMyStats>("/api/sales/pool-stats/me");
      return { claimedToday: raw.claimed_today, holdingCount: raw.holding_count };
    },
    async listPoolLeads(query: PoolQuery): Promise<PageResult<PoolLead>> {
      const raw = await request<RawPageResult>(`/api/sales/pool-leads${toQueryString(query)}`);
      return { items: raw.items.map(toPoolLead), total: raw.total };
    },
    async claimLead(leadId: string): Promise<ClaimResult> {
      const raw = await request<{ lead_id: string; claimed_at: string; follow_up_due_in_days: number }>(
        `/api/sales/pool-leads/${encodeURIComponent(leadId)}/claim`,
        { method: "POST", body: JSON.stringify({}) }
      );
      return { leadId: raw.lead_id, claimedAt: raw.claimed_at, followUpDueInDays: raw.follow_up_due_in_days };
    },
    async getLeadDetail(leadId: string): Promise<LeadDetail> {
      const raw = await request<RawLeadRecord>(`/api/sales/leads/${encodeURIComponent(leadId)}`);
      return toLeadDetail(raw);
    },
    async abandonLead(leadId: string, input: AbandonInput): Promise<AbandonResult> {
      const raw = await request<{ lead_id: string; abandoned_at: string }>(
        `/api/sales/leads/${encodeURIComponent(leadId)}/abandon-to-pool`,
        {
          method: "POST",
          body: JSON.stringify({ reason_code: input.reasonCode, note: input.note ?? "" })
        }
      );
      return { leadId: raw.lead_id, abandonedAt: raw.abandoned_at };
    }
  };
}
