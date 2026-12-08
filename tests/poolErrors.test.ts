import { describe, expect, it } from "vitest";
import { CLAIM_ERROR_CODES, mapClaimError, mapClaimFailure } from "../src/domain/poolErrors";
import { ApiError } from "../src/api/ApiError";

describe("领取错误码 → 中文提示（AC1 的映射层）", () => {
  it("四个错误码各自给出不同且有业务含义的中文提示", () => {
    const messages = CLAIM_ERROR_CODES.map((code) => mapClaimError(code).message);
    expect(new Set(messages).size).toBe(4);
    expect(new Set(CLAIM_ERROR_CODES.map((code) => mapClaimError(code).code)).size).toBe(4);
    messages.forEach((message) => expect(message).toMatch(/[\u4e00-\u9fa5]/));
  });

  it("POOL_ALREADY_CLAIMED：提示线索已被领取，需刷新列表", () => {
    expect(mapClaimError("POOL_ALREADY_CLAIMED").message).toBe(
      "该线索已被其他业务员领取，请刷新列表后再试。"
    );
  });

  it("POOL_DAILY_LIMIT：提示今日领取已达上限并带出上限条数", () => {
    expect(mapClaimError("POOL_DAILY_LIMIT", { limit: 10 }).message).toBe(
      "今日领取已达上限（上限 10 条），请明日再领取。"
    );
  });

  it("LEAD_HOLDING_LIMIT：提示当前持有已达上限", () => {
    expect(mapClaimError("LEAD_HOLDING_LIMIT", { limit: 30 }).message).toBe(
      "当前持有线索已达上限（上限 30 条），请先跟进或放弃部分线索后再领取。"
    );
  });

  it("POOL_RECLAIM_COOLDOWN：提示里必须含可再次领取的具体日期", () => {
    const notice = mapClaimError("POOL_RECLAIM_COOLDOWN", {
      availableAt: "2026-12-15T00:00:00+08:00"
    });
    expect(notice.code).toBe("POOL_RECLAIM_COOLDOWN");
    expect(notice.message).toContain("2026-12-15");
    expect(notice.message).toBe("该线索处于回收冷却期，最早可于 2026-12-15 再次领取。");
  });

  it("冷却期缺少日期时给出不带日期的兜底提示，而不是编造日期", () => {
    const notice = mapClaimError("POOL_RECLAIM_COOLDOWN");
    expect(notice.message).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(notice.message).toContain("回收冷却期");
  });

  it("未知错误码不暴露后端英文码，回落为通用中文提示", () => {
    const notice = mapClaimError("SOMETHING_ELSE");
    expect(notice.code).toBe("UNKNOWN_CLAIM_ERROR");
    expect(notice.message).toBe("领取失败，请稍后重试或联系主管。");
  });

  it("mapClaimFailure 能从 ApiError 里取出 code 与 details", () => {
    const error = new ApiError("POOL_RECLAIM_COOLDOWN", "cooldown", {
      availableAt: "2026-12-15T00:00:00+08:00"
    });
    expect(mapClaimFailure(error).message).toContain("2026-12-15");
    expect(mapClaimFailure(new Error("network down")).code).toBe("UNKNOWN_CLAIM_ERROR");
  });
});
