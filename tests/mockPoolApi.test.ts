import { describe, expect, it } from "vitest";
import { createPoolApi } from "../src/api/poolApi";
import { mapClaimFailure } from "../src/domain/poolErrors";
import { MOBILE_PATTERN } from "../src/domain/format";
import { createMockPoolApi } from "../src/api/mock/mockPoolApi";

const FIXED_NOW = () => new Date("2026-12-08T10:00:00+08:00");

function api(scenario: "ok" | "already_claimed" | "daily_limit" | "holding_limit" | "cooldown") {
  return createPoolApi({ mode: "mock", scenario, latencyMs: 0, now: FIXED_NOW });
}

describe("mock 接口（与真实后端同契约）", () => {
  it("列表按新留资置顶返回，且不含任何联系方式字段", async () => {
    const page = await api("ok").listPoolLeads({});
    expect(page.total).toBe(12);
    const ids = page.items.map((item) => item.id);
    const newInquiryIds = page.items.filter((item) => item.hasNewInquiry).map((item) => item.id);
    expect(newInquiryIds).toHaveLength(4);
    expect(ids.slice(0, 4)).toEqual(newInquiryIds);
    page.items.forEach((item) => {
      expect(Object.keys(item).sort()).toEqual(
        [
          "enterpriseName",
          "hasNewInquiry",
          "id",
          "industry",
          "newInquiryAt",
          "poolEnterReason",
          "poolEnteredAt",
          "reclaimCount",
          "sourceChannel",
          "stage"
        ].sort()
      );
    });
    expect(JSON.stringify(page.items)).not.toMatch(MOBILE_PATTERN);
  });

  it("领取成功：返回 7 天跟进期限，领取后该线索从公海消失", async () => {
    const client = api("ok");
    const result = await client.claimLead("ld-1001");
    expect(result.followUpDueInDays).toBe(7);
    expect(result.leadId).toBe("ld-1001");
    const after = await client.listPoolLeads({});
    expect(after.items.some((item) => item.id === "ld-1001")).toBe(false);
  });

  it.each([
    ["already_claimed", "POOL_ALREADY_CLAIMED"],
    ["daily_limit", "POOL_DAILY_LIMIT"],
    ["holding_limit", "LEAD_HOLDING_LIMIT"],
    ["cooldown", "POOL_RECLAIM_COOLDOWN"]
  ] as const)("场景 %s 返回错误码 %s", async (scenario, code) => {
    const error = await api(scenario)
      .claimLead("ld-1001")
      .catch((caught: unknown) => caught);
    expect((error as { code: string }).code).toBe(code);
    expect(mapClaimFailure(error).message.length).toBeGreaterThan(4);
  });

  it("冷却期错误带 availableAt，提示里出现具体日期", async () => {
    const error = await api("cooldown")
      .claimLead("ld-1001")
      .catch((caught: unknown) => caught);
    const notice = mapClaimFailure(error);
    expect(notice.code).toBe("POOL_RECLAIM_COOLDOWN");
    expect(notice.message).toContain("2026-12-15");
  });

  it("筛选：行业 / 来源 / 进入公海时间区间 / 关键词", async () => {
    const client = api("ok");
    const byIndustry = await client.listPoolLeads({ industry: "生物医药" });
    expect(byIndustry.items.every((item) => item.industry === "生物医药")).toBe(true);
    const bySource = await client.listPoolLeads({ sourceChannel: "转介绍" });
    expect(bySource.items.every((item) => item.sourceChannel === "转介绍")).toBe(true);
    const byRange = await client.listPoolLeads({ enteredFrom: "2026-12-08", enteredTo: "2026-12-08" });
    expect(byRange.items.map((item) => item.id).sort()).toEqual(["ld-1001", "ld-1005", "ld-1011"]);
    const byKeyword = await client.listPoolLeads({ keyword: "澜川" });
    expect(byKeyword.items.map((item) => item.id)).toEqual(["ld-1001"]);
  });

  it("合同签订中（contracting）的线索拒绝放弃到公海", async () => {
    const error = await api("ok")
      .abandonLead("ld-1003", { reasonCode: "no_demand" })
      .catch((caught: unknown) => caught);
    expect((error as { code: string }).code).toBe("LEAD_ABANDON_BLOCKED_BY_CONTRACTING");
  });

  it("跟进中的线索可以放弃到公海，原因必填", async () => {
    const client = createMockPoolApi({ scenario: "ok", latencyMs: 0, now: FIXED_NOW });
    const missingReason = await client
      .abandonLead("ld-1004", { reasonCode: "" })
      .catch((caught: unknown) => caught);
    expect((missingReason as { code: string }).code).toBe("ABANDON_REASON_REQUIRED");
    const result = await client.abandonLead("ld-1004", { reasonCode: "no_demand", note: "客户暂无预算" });
    expect(result.leadId).toBe("ld-1004");
    const after = await client.listPoolLeads({});
    expect(after.items.some((item) => item.id === "ld-1004")).toBe(false);
  });

  it("详情强制阶段（?stage=contracting）用于演示禁用态", async () => {
    const client = createPoolApi({ mode: "mock", scenario: "ok", latencyMs: 0, forceStage: "contracting" });
    const detail = await client.getLeadDetail("ld-1004");
    expect(detail.stage).toBe("contracting");
  });
});
