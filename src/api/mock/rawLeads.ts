import type { RawLeadRecord } from "../adapters";
import type { LeadStage } from "../../domain/types";

/**
 * 公海线索 mock 源数据（全部虚构企业，不含任何真实企业或个人信息）。
 *
 * contact 仅用于证明「公海列表渲染结果不含联系方式」：这里用占位符而不是
 * 任何看起来像真号码的字符串，占位符同样不会出现在页面或列表 DTO 中。
 */
const CONTACT = { name: "示例联系人", phone: "PLACEHOLDER_PHONE", email: "placeholder@example.invalid" };

function record(
  id: string,
  enterpriseName: string,
  industry: string,
  sourceChannel: string,
  poolEnteredAt: string,
  poolEnterReason: RawLeadRecord["pool_enter_reason"],
  reclaimCount: number,
  hasNewInquiry: boolean,
  newInquiryAt: string | null,
  stage: LeadStage,
  city: string
): RawLeadRecord {
  return {
    id,
    enterprise_name: enterpriseName,
    industry,
    source_channel: sourceChannel,
    pool_entered_at: poolEnteredAt,
    pool_enter_reason: poolEnterReason,
    reclaim_count: reclaimCount,
    has_new_inquiry: hasNewInquiry,
    new_inquiry_at: newInquiryAt,
    stage,
    city,
    owner_name: null,
    last_follow_up_at: null,
    note: "由公海回收进入，等待新业务员认领。",
    contact: CONTACT
  };
}

export const RAW_POOL_LEADS: RawLeadRecord[] = [
  record("ld-1001", "澜川精密制造有限公司", "智能制造", "官网表单", "2026-12-08T09:10:00+08:00", "unassigned", 0, false, null, "new", "苏州"),
  record("ld-1002", "和光新材料科技有限公司", "新能源", "展会扫码", "2026-12-07T14:20:00+08:00", "auto_reclaim", 1, true, "2026-12-08T08:40:00+08:00", "contacting", "常州"),
  record("ld-1003", "启衡生物技术有限公司", "生物医药", "转介绍", "2026-12-06T11:05:00+08:00", "self_abandon", 0, false, null, "contracting", "上海"),
  record("ld-1004", "云枢现代物流有限公司", "现代物流", "官网表单", "2026-12-05T16:30:00+08:00", "auto_reclaim", 2, false, null, "contacting", "宁波"),
  record("ld-1005", "星野文化创意有限公司", "文化创意", "行业沙龙", "2026-12-08T08:05:00+08:00", "unassigned", 0, true, "2026-12-07T21:15:00+08:00", "new", "杭州"),
  record("ld-1006", "深澜智能装备有限公司", "人工智能", "广告投放", "2026-12-04T10:15:00+08:00", "auto_reclaim", 3, false, null, "contracting", "无锡"),
  record("ld-1007", "明远精密装备有限公司", "智能制造", "转介绍", "2026-12-07T09:45:00+08:00", "self_abandon", 1, false, null, "contacting", "苏州"),
  record("ld-1008", "青禾新能源有限公司", "新能源", "展会扫码", "2026-12-03T15:20:00+08:00", "unassigned", 0, false, null, "new", "盐城"),
  record("ld-1009", "长川医药科技有限公司", "生物医药", "官网表单", "2026-12-06T08:55:00+08:00", "auto_reclaim", 1, true, "2026-12-07T19:30:00+08:00", "contacting", "南京"),
  record("ld-1010", "顺捷供应链管理有限公司", "现代物流", "广告投放", "2026-12-02T13:40:00+08:00", "auto_reclaim", 2, false, null, "contacting", "嘉兴"),
  record("ld-1011", "木石空间设计有限公司", "文化创意", "转介绍", "2026-12-08T07:30:00+08:00", "unassigned", 0, false, null, "new", "杭州"),
  record("ld-1012", "观澜数据科技有限公司", "人工智能", "行业沙龙", "2026-12-05T09:20:00+08:00", "self_abandon", 0, true, "2026-12-08T08:10:00+08:00", "contacting", "合肥")
];
