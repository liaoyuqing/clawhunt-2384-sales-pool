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
} from "../../domain/types";
import { sortPoolLeads } from "../../domain/poolSort";
import type { LeadStage } from "../../domain/types";
import { toLeadDetail, toPoolLead, type RawLeadRecord } from "../adapters";
import { ApiError } from "../ApiError";
import type { PoolApi } from "../poolApi";
import { RAW_POOL_LEADS } from "./rawLeads";
import type { MockScenario } from "./scenario";

export interface MockPoolApiOptions {
  scenario: MockScenario;
  latencyMs?: number;
  now?: () => Date;
  /** 演示用：强制详情页线索阶段（例如 contracting）。 */
  forceStage?: LeadStage | null;
  records?: RawLeadRecord[];
}

const SETTINGS: PoolSettings = {
  dailyClaimLimit: 10,
  holdingLimit: 30,
  reclaimCooldownDays: 7,
  pageSize: 20
};

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function toDateOnly(value: string): string {
  return value.slice(0, 10);
}

/**
 * 内存 mock 客户端：状态在页面生命周期内保留（领取后线索从公海消失）。
 * 四类领取错误由 `?mock=` 场景触发，真实后端返回同样的错误码即可替换。
 */
export function createMockPoolApi(options: MockPoolApiOptions): PoolApi {
  const latency = options.latencyMs ?? 120;
  const now = options.now ?? (() => new Date());
  const scenario = options.scenario;
  const records: RawLeadRecord[] = (options.records ?? RAW_POOL_LEADS).map((item) => ({ ...item }));
  const claimed = new Set<string>();
  const abandoned = new Set<string>();
  let claimedToday = 3;
  let holdingCount = 5;

  function findRecord(leadId: string): RawLeadRecord {
    const record = records.find((item) => item.id === leadId);
    if (!record) {
      throw new ApiError("LEAD_NOT_FOUND", "线索不存在或已被回收。");
    }
    return record;
  }

  function statsForScenario(): MyPoolStats {
    if (scenario === "daily_limit") {
      return { claimedToday: SETTINGS.dailyClaimLimit, holdingCount };
    }
    if (scenario === "holding_limit") {
      return { claimedToday, holdingCount: SETTINGS.holdingLimit };
    }
    return { claimedToday, holdingCount };
  }

  async function respond<T>(value: T): Promise<T> {
    await sleep(latency);
    return value;
  }

  async function reject(code: string, message: string, details: Record<string, unknown> = {}): Promise<never> {
    await sleep(latency);
    throw new ApiError(code, message, details);
  }

  return {
    async getPoolSettings(): Promise<PoolSettings> {
      return respond({ ...SETTINGS });
    },

    async getMyPoolStats(): Promise<MyPoolStats> {
      return respond(statsForScenario());
    },

    async listPoolLeads(query: PoolQuery): Promise<PageResult<PoolLead>> {
      const keyword = (query.keyword ?? "").trim();
      const filtered = records.filter((record) => {
        if (claimed.has(record.id) || abandoned.has(record.id)) return false;
        if (query.industry && record.industry !== query.industry) return false;
        if (query.sourceChannel && record.source_channel !== query.sourceChannel) return false;
        if (query.enteredFrom && toDateOnly(record.pool_entered_at) < query.enteredFrom) return false;
        if (query.enteredTo && toDateOnly(record.pool_entered_at) > query.enteredTo) return false;
        if (keyword) {
          const haystack = `${record.enterprise_name} ${record.industry} ${record.source_channel}`;
          if (!haystack.includes(keyword)) return false;
        }
        return true;
      });
      const leads = sortPoolLeads(filtered.map(toPoolLead));
      return respond({ items: leads, total: leads.length });
    },

    async claimLead(leadId: string): Promise<ClaimResult> {
      if (scenario === "already_claimed") {
        return reject("POOL_ALREADY_CLAIMED", "该线索已被其他业务员领取。");
      }
      if (scenario === "daily_limit") {
        return reject("POOL_DAILY_LIMIT", "今日领取已达上限。", { limit: SETTINGS.dailyClaimLimit });
      }
      if (scenario === "holding_limit") {
        return reject("LEAD_HOLDING_LIMIT", "当前持有线索已达上限。", { limit: SETTINGS.holdingLimit });
      }
      if (scenario === "cooldown") {
        return reject("POOL_RECLAIM_COOLDOWN", "该线索处于回收冷却期。", {
          availableAt: addDays(now(), SETTINGS.reclaimCooldownDays).toISOString(),
          cooldownDays: SETTINGS.reclaimCooldownDays
        });
      }
      const record = findRecord(leadId);
      if (claimed.has(record.id)) {
        return reject("POOL_ALREADY_CLAIMED", "该线索已被领取。");
      }
      claimed.add(record.id);
      claimedToday += 1;
      holdingCount += 1;
      return respond({
        leadId: record.id,
        claimedAt: now().toISOString(),
        followUpDueInDays: 7
      });
    },

    async getLeadDetail(leadId: string): Promise<LeadDetail> {
      const record = findRecord(leadId);
      const stage = options.forceStage ?? record.stage;
      return respond(toLeadDetail({ ...record, stage, owner_name: claimed.has(leadId) ? "我（Halcyon）" : null }));
    },

    async abandonLead(leadId: string, input: AbandonInput): Promise<AbandonResult> {
      const record = findRecord(leadId);
      const stage = options.forceStage ?? record.stage;
      if (stage === "contracting") {
        return reject("LEAD_ABANDON_BLOCKED_BY_CONTRACTING", "合同签订中的线索不可放弃到公海。");
      }
      if (!input.reasonCode) {
        return reject("ABANDON_REASON_REQUIRED", "请选择放弃原因。");
      }
      abandoned.add(leadId);
      return respond({ leadId, abandonedAt: now().toISOString() });
    }
  };
}
