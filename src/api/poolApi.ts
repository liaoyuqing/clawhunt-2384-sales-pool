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
import { createHttpPoolApi } from "./httpPoolApi";
import { createMockPoolApi } from "./mock/mockPoolApi";
import type { MockScenario } from "./mock/scenario";
import type { LeadStage } from "../domain/types";

/** 公海相关接口契约：页面只依赖本接口，mock 与真实后端可互换。 */
export interface PoolApi {
  /** GET /api/sales/pool-settings */
  getPoolSettings(): Promise<PoolSettings>;
  /** GET /api/sales/pool-stats/me（本人今日领取 / 当前持有） */
  getMyPoolStats(): Promise<MyPoolStats>;
  /** GET /api/sales/pool-leads */
  listPoolLeads(query: PoolQuery): Promise<PageResult<PoolLead>>;
  /** POST /api/sales/pool-leads/{id}/claim */
  claimLead(leadId: string): Promise<ClaimResult>;
  /** GET /api/sales/leads/{id} */
  getLeadDetail(leadId: string): Promise<LeadDetail>;
  /** POST /api/sales/leads/{id}/abandon-to-pool */
  abandonLead(leadId: string, input: AbandonInput): Promise<AbandonResult>;
}

export interface PoolApiOptions {
  mode: "mock" | "http";
  /** http 模式下的后端前缀（来自 VITE_API_BASE_URL）。 */
  baseUrl?: string;
  /** mock 模式下的错误场景，用于演示与截图。 */
  scenario?: MockScenario;
  /** mock 网络延迟（毫秒），测试里传 0。 */
  latencyMs?: number;
  /** 固定「当前时间」，默认取系统时间。 */
  now?: () => Date;
  /** mock 专用：强制详情页线索阶段（演示 contracting 禁用态）。 */
  forceStage?: LeadStage | null;
}

export function createPoolApi(options: PoolApiOptions): PoolApi {
  if (options.mode === "http") {
    return createHttpPoolApi(options.baseUrl ?? "");
  }
  return createMockPoolApi({
    scenario: options.scenario ?? "ok",
    latencyMs: options.latencyMs ?? 120,
    now: options.now,
    forceStage: options.forceStage ?? null
  });
}
