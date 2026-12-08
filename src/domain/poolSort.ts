import type { PoolLead } from "./types";

/** 「新留资」= 进入公海后客户再次留资。 */
export function isNewInquiry(lead: Pick<PoolLead, "hasNewInquiry">): boolean {
  return lead.hasNewInquiry === true;
}

/**
 * 公海列表排序：带「新留资」标签的线索一律排在最前；同组内按进入公海时间正序
 * （在公海等待越久越靠前，避免老线索被新线索一直压在后面），时间相同再按企业名稳定排序。
 */
export function sortPoolLeads(leads: readonly PoolLead[]): PoolLead[] {
  return [...leads].sort((a, b) => {
    const aNew = isNewInquiry(a);
    const bNew = isNewInquiry(b);
    if (aNew !== bNew) return aNew ? -1 : 1;
    const timeDiff = Date.parse(a.poolEnteredAt) - Date.parse(b.poolEnteredAt);
    if (timeDiff !== 0) return timeDiff;
    return a.enterpriseName.localeCompare(b.enterpriseName, "zh-CN");
  });
}
