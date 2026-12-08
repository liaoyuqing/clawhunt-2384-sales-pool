import { describe, expect, it } from "vitest";
import { sortPoolLeads } from "../src/domain/poolSort";
import type { PoolLead } from "../src/domain/types";

function lead(overrides: Partial<PoolLead>): PoolLead {
  return {
    id: "ld-x",
    enterpriseName: "示例企业",
    industry: "智能制造",
    sourceChannel: "官网表单",
    poolEnteredAt: "2026-12-01T09:00:00+08:00",
    poolEnterReason: "unassigned",
    reclaimCount: 0,
    hasNewInquiry: false,
    newInquiryAt: null,
    stage: "new",
    ...overrides
  };
}

describe("公海列表排序（AC2 的排序层）", () => {
  it("新留资线索全部置顶，非新留资在后", () => {
    const sorted = sortPoolLeads([
      lead({ id: "a", poolEnteredAt: "2026-12-08T09:00:00+08:00" }),
      lead({ id: "b", hasNewInquiry: true, poolEnteredAt: "2026-12-02T09:00:00+08:00" }),
      lead({ id: "c", poolEnteredAt: "2026-12-07T09:00:00+08:00" }),
      lead({ id: "d", hasNewInquiry: true, poolEnteredAt: "2026-12-05T09:00:00+08:00" })
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["b", "d", "c", "a"]);
    expect(sorted[0].hasNewInquiry).toBe(true);
    expect(sorted[1].hasNewInquiry).toBe(true);
  });

  it("同组内按进入公海时间正序（等待最久优先），且不改动入参数组", () => {
    const input = [
      lead({ id: "old", poolEnteredAt: "2026-12-01T09:00:00+08:00" }),
      lead({ id: "new", poolEnteredAt: "2026-12-08T09:00:00+08:00" })
    ];
    const snapshot = input.map((item) => item.id);
    expect(sortPoolLeads(input).map((item) => item.id)).toEqual(["old", "new"]);
    expect(input.map((item) => item.id)).toEqual(snapshot);
  });

  it("没有新留资时保持时间正序，排序稳定可复现", () => {
    const leads = [
      lead({ id: "1", enterpriseName: "甲", poolEnteredAt: "2026-12-03T09:00:00+08:00" }),
      lead({ id: "2", enterpriseName: "乙", poolEnteredAt: "2026-12-03T09:00:00+08:00" }),
      lead({ id: "3", enterpriseName: "丙", poolEnteredAt: "2026-12-06T09:00:00+08:00" })
    ];
    const first = sortPoolLeads(leads).map((item) => item.id);
    const second = sortPoolLeads(leads).map((item) => item.id);
    expect(first).toEqual(second);
    expect(first[0]).toBe("1");
  });
});
