import type { AbandonReasonOption, LeadStage, PoolEnterReason } from "./types";

export const INDUSTRY_OPTIONS = [
  { label: "智能制造", value: "智能制造" },
  { label: "新能源", value: "新能源" },
  { label: "生物医药", value: "生物医药" },
  { label: "现代物流", value: "现代物流" },
  { label: "文化创意", value: "文化创意" },
  { label: "人工智能", value: "人工智能" }
];

export const SOURCE_CHANNEL_OPTIONS = [
  { label: "官网表单", value: "官网表单" },
  { label: "展会扫码", value: "展会扫码" },
  { label: "转介绍", value: "转介绍" },
  { label: "广告投放", value: "广告投放" },
  { label: "行业沙龙", value: "行业沙龙" }
];

export const ENTER_REASON_LABELS: Record<PoolEnterReason, string> = {
  auto_reclaim: "自动回收",
  self_abandon: "主动放弃",
  unassigned: "未分配"
};

export const STAGE_LABELS: Record<LeadStage, string> = {
  new: "新线索",
  contacting: "跟进中",
  contracting: "合同签订中",
  won: "已成交",
  lost: "已流失"
};

/** 放弃到公海的原因选项（原因必选）。 */
export const ABANDON_REASONS: AbandonReasonOption[] = [
  { code: "industry_mismatch", label: "行业不匹配，非目标客户" },
  { code: "no_demand", label: "客户暂无明确需求" },
  { code: "out_of_scope", label: "超出当前服务能力" },
  { code: "unreachable", label: "多次联系不上客户" },
  { code: "other", label: "其他（请在补充说明中描述）" }
];

/** 合同签订中禁止放弃到公海时展示的原因文案。 */
export const CONTRACTING_ABANDON_BLOCKED_REASON =
  "线索处于 contracting（合同签订中）阶段，不可放弃到公海；如需退出请先撤回合同审批，或由主管转派。";

export const CLAIM_SUCCESS_MESSAGE = "已领取，7 天内需完成有效跟进";
