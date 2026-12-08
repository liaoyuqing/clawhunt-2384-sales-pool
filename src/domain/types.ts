/**
 * 公海（public pool）领域模型。
 *
 * 重要约定：`PoolLead` 是「公海列表 DTO」，只允许出现需求列出的展示字段。
 * 联系方式（手机号 / 邮箱 / 微信）在源记录里存在，但被适配层按白名单剥离，
 * 永远不会进入公海列表模型——见 `src/api/adapters.ts` 的 toPoolLead()。
 */

/** 进入公海的原因。 */
export type PoolEnterReason = "auto_reclaim" | "self_abandon" | "unassigned";

/** 线索所处阶段；contracting（合同签订中）不允许放弃到公海。 */
export type LeadStage = "new" | "contacting" | "contracting" | "won" | "lost";

/** 公海列表行（严格白名单，不含任何联系方式字段）。 */
export interface PoolLead {
  id: string;
  enterpriseName: string;
  industry: string;
  sourceChannel: string;
  /** ISO 8601，进入公海时间。 */
  poolEnteredAt: string;
  poolEnterReason: PoolEnterReason;
  /** 历史回收次数（被回收进公海的累计次数）。 */
  reclaimCount: number;
  /** 是否有再次留资（用于「新留资」标签并置顶）。 */
  hasNewInquiry: boolean;
  /** 最近一次再次留资时间，无则为 null。 */
  newInquiryAt: string | null;
  stage: LeadStage;
}

/** GET /api/sales/pool-settings 的领域视图。 */
export interface PoolSettings {
  dailyClaimLimit: number;
  holdingLimit: number;
  /** 回收后冷却天数，用于解释 POOL_RECLAIM_COOLDOWN。 */
  reclaimCooldownDays: number;
  /** 公海列表分页大小。 */
  pageSize: number;
}

/** 本人公海统计。 */
export interface MyPoolStats {
  claimedToday: number;
  holdingCount: number;
}

/** 公海列表筛选条件。 */
export interface PoolQuery {
  industry?: string;
  sourceChannel?: string;
  /** YYYY-MM-DD，进入公海时间下界（含）。 */
  enteredFrom?: string;
  /** YYYY-MM-DD，进入公海时间上界（含）。 */
  enteredTo?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
}

/** 线索详情（同样按白名单构造，不含联系方式）。 */
export interface LeadDetail extends PoolLead {
  ownerName: string | null;
  lastFollowUpAt: string | null;
  city: string;
  note: string;
}

export interface ClaimResult {
  leadId: string;
  claimedAt: string;
  /** 有效跟进期限（天）。 */
  followUpDueInDays: number;
}

export interface AbandonInput {
  reasonCode: string;
  note?: string;
}

export interface AbandonResult {
  leadId: string;
  abandonedAt: string;
}

export interface AbandonReasonOption {
  code: string;
  label: string;
}
