import { afterEach, describe, expect, it, vi } from "vitest";
import { createHttpPoolApi } from "../src/api/httpPoolApi";
import { mapClaimFailure } from "../src/domain/poolErrors";
import { ApiError } from "../src/api/ApiError";
import type { RawLeadRecord } from "../src/api/adapters";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

const RAW_RECORD: RawLeadRecord = {
  id: "ld-9001",
  enterprise_name: "澜川精密制造有限公司",
  industry: "智能制造",
  source_channel: "官网表单",
  pool_entered_at: "2026-12-08T09:10:00+08:00",
  pool_enter_reason: "unassigned",
  reclaim_count: 0,
  has_new_inquiry: true,
  new_inquiry_at: "2026-12-08T08:00:00+08:00",
  stage: "new",
  city: "苏州",
  owner_name: null,
  last_follow_up_at: null,
  note: "由公海回收进入。",
  contact: { name: "示例联系人", phone: "PLACEHOLDER_PHONE", email: "placeholder@example.invalid" }
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("真实后端适配器（mock 对接点）", () => {
  it("列表接口把 snake_case 映射为领域模型，并剥离联系方式", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ items: [RAW_RECORD], total: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    const api = createHttpPoolApi("");
    const page = await api.listPoolLeads({ industry: "智能制造", keyword: "澜川" });
    expect(page.total).toBe(1);
    expect(page.items[0]).toMatchObject({
      id: "ld-9001",
      enterpriseName: "澜川精密制造有限公司",
      sourceChannel: "官网表单",
      hasNewInquiry: true,
      reclaimCount: 0
    });
    expect(JSON.stringify(page.items[0])).not.toContain("PLACEHOLDER_PHONE");
    expect(Object.keys(page.items[0])).not.toContain("contact");
    const requestedUrl = String((fetchMock.mock.calls[0] as unknown as [string])[0]);
    expect(requestedUrl).toContain("industry=%E6%99%BA%E8%83%BD%E5%88%B6%E9%80%A0");
    expect(requestedUrl).toContain("keyword=");
  });

  it("pool-settings / my stats 字段映射", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("pool-settings")) {
        return jsonResponse({ daily_claim_limit: 10, holding_limit: 30, reclaim_cooldown_days: 7, page_size: 20 });
      }
      return jsonResponse({ claimed_today: 3, holding_count: 5 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const api = createHttpPoolApi("");
    await expect(api.getPoolSettings()).resolves.toEqual({
      dailyClaimLimit: 10,
      holdingLimit: 30,
      reclaimCooldownDays: 7,
      pageSize: 20
    });
    await expect(api.getMyPoolStats()).resolves.toEqual({ claimedToday: 3, holdingCount: 5 });
  });

  it("错误响应转成 ApiError，并把 details.available_at 归一化为可读日期", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            code: "POOL_RECLAIM_COOLDOWN",
            message: "reclaim cooldown",
            details: { available_at: "2026-12-15T00:00:00+08:00" }
          },
          409
        )
      )
    );
    const api = createHttpPoolApi("");
    const error = await api.claimLead("ld-9001").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    const notice = mapClaimFailure(error);
    expect(notice.code).toBe("POOL_RECLAIM_COOLDOWN");
    expect(notice.message).toContain("2026-12-15");
  });

  it("非 JSON 错误体也只给出中文兜底提示", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>502</html>", { status: 502 }))
    );
    const api = createHttpPoolApi("");
    const error = await api.claimLead("ld-9001").catch((caught: unknown) => caught);
    expect(mapClaimFailure(error).code).toBe("UNKNOWN_CLAIM_ERROR");
  });
});
