import type { LeadDetail, PoolLead, PoolEnterReason, LeadStage } from "../domain/types";

/**
 * 后端原始记录（snake_case）。联系方式字段只存在于这一层，
 * 适配函数按白名单构造领域模型，确保联系方式不会流入公海列表。
 */
export interface RawLeadRecord {
  id: string;
  enterprise_name: string;
  industry: string;
  source_channel: string;
  pool_entered_at: string;
  pool_enter_reason: PoolEnterReason;
  reclaim_count: number;
  has_new_inquiry: boolean;
  new_inquiry_at?: string | null;
  stage: LeadStage;
  city?: string;
  owner_name?: string | null;
  last_follow_up_at?: string | null;
  note?: string;
  /** 联系方式：公海列表中严禁展示，适配层丢弃。 */
  contact?: {
    name?: string;
    phone?: string;
    email?: string;
  };
}

/** 逐字段赋值（白名单），不是展开，因此 contact 永远不会被带到 PoolLead。 */
export function toPoolLead(raw: RawLeadRecord): PoolLead {
  return {
    id: raw.id,
    enterpriseName: raw.enterprise_name,
    industry: raw.industry,
    sourceChannel: raw.source_channel,
    poolEnteredAt: raw.pool_entered_at,
    poolEnterReason: raw.pool_enter_reason,
    reclaimCount: raw.reclaim_count,
    hasNewInquiry: raw.has_new_inquiry === true,
    newInquiryAt: raw.new_inquiry_at ?? null,
    stage: raw.stage
  };
}

export function toLeadDetail(raw: RawLeadRecord): LeadDetail {
  return {
    ...toPoolLead(raw),
    ownerName: raw.owner_name ?? null,
    lastFollowUpAt: raw.last_follow_up_at ?? null,
    city: raw.city ?? "",
    note: raw.note ?? ""
  };
}

export interface RawPageResult {
  items: RawLeadRecord[];
  total: number;
}

export interface RawPoolSettings {
  daily_claim_limit: number;
  holding_limit: number;
  reclaim_cooldown_days: number;
  page_size: number;
}

export interface RawMyStats {
  claimed_today: number;
  holding_count: number;
}
