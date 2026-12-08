import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { PoolApiProvider } from "../src/app/PoolApiContext";
import { PoolPage } from "../src/pages/PoolPage";
import { CONTRACTING_ABANDON_BLOCKED_REASON } from "../src/domain/catalog";
import { toLeadDetail, toPoolLead, type RawLeadRecord } from "../src/api/adapters";
import type { PoolApi } from "../src/api/poolApi";
import type { LeadDetail } from "../src/domain/types";
import { makeConfig, renderApp } from "./helpers";

const RAW_WITH_CONTACT: RawLeadRecord = {
  id: "ld-probe-contact",
  enterprise_name: "探针企业",
  industry: "新能源",
  source_channel: "官网表单",
  pool_entered_at: "2026-12-01T10:00:00+08:00",
  pool_enter_reason: "auto_reclaim",
  reclaim_count: 0,
  has_new_inquiry: false,
  new_inquiry_at: null,
  stage: "new",
  city: "杭州",
  owner_name: null,
  last_follow_up_at: null,
  note: "",
  contact: { name: "示例联系人", phone: "PLACEHOLDER_PHONE", email: "placeholder@example.invalid", tel: "PLACEHOLDER_TEL" } as RawLeadRecord["contact"]
};

describe("安全：联系方式剥离与 HTML 转义", () => {
  it("适配层白名单剥离 contact：列表/详情里不出现任何格式的号码", () => {
    const lead = toPoolLead(RAW_WITH_CONTACT);
    expect(Object.keys(lead)).not.toContain("contact");
    expect(Object.keys(lead)).not.toContain("phone");
    expect(JSON.stringify(lead)).not.toMatch(/\d{11}/);
    const detail = toLeadDetail(RAW_WITH_CONTACT);
    expect(Object.keys(detail)).not.toContain("contact");
    expect(JSON.stringify(detail)).not.toMatch(/\d{11}/);
    expect(JSON.stringify(detail)).not.toContain("placeholder@example.invalid");
    expect(JSON.stringify(detail)).not.toContain("PLACEHOLDER_PHONE");
    expect(JSON.stringify(detail)).not.toContain("PLACEHOLDER_TEL");
    // 非 11 位格式同样不会出现：白名单里没有这些键，与号码形态无关
    expect(Object.keys(detail).sort()).toEqual([
      "city",
      "enterpriseName",
      "hasNewInquiry",
      "id",
      "industry",
      "lastFollowUpAt",
      "newInquiryAt",
      "note",
      "ownerName",
      "poolEnterReason",
      "poolEnteredAt",
      "reclaimCount",
      "sourceChannel",
      "stage"
    ]);
  });

  it("远端富文本按文本渲染：标签与实体不生效，不会被解析成 DOM", async () => {
    const evilName = '<img src=x onerror="window.__xss=1">&gt;危险企业</b>';
    const evilLead = {
      id: "ld-xss",
      enterpriseName: evilName,
      industry: "新能源",
      sourceChannel: "官网表单",
      poolEnteredAt: "2026-12-01T10:00:00+08:00",
      poolEnterReason: "auto_reclaim" as const,
      reclaimCount: 0,
      hasNewInquiry: false,
      newInquiryAt: null,
      stage: "new" as const
    };
    const api: PoolApi = {
      getPoolSettings: async () => ({ dailyClaimLimit: 10, holdingLimit: 30, reclaimCooldownDays: 7, pageSize: 20 }),
      getMyPoolStats: async () => ({ claimedToday: 0, holdingCount: 0 }),
      listPoolLeads: async () => ({ items: [evilLead], total: 1 }),
      claimLead: async () => ({ leadId: "ld-xss", claimedAt: "2026-12-08T10:00:00+08:00", followUpDueInDays: 7 }),
      getLeadDetail: async () => ({ ...evilLead, ownerName: null, lastFollowUpAt: null, city: "", note: "" }) as LeadDetail,
      abandonLead: async () => ({ leadId: "ld-xss", abandonedAt: "2026-12-08T10:00:00+08:00" })
    };
    const { container } = render(
      <PoolApiProvider api={api} config={makeConfig()}>
        <MemoryRouter initialEntries={["/sales/pool"]}>
          <PoolPage />
        </MemoryRouter>
      </PoolApiProvider>
    );
    const cell = await screen.findByTestId("lead-name-ld-xss");
    expect(cell.textContent).toBe(evilName);
    expect(container.querySelector("img")).toBeNull();
    expect((window as unknown as Record<string, unknown>).__xss).toBeUndefined();
    expect(cell.innerHTML).toContain("&lt;img");
    expect(container.textContent).not.toMatch(/\d{11}/);
  });

  it("禁用原因走 title 属性时原样输出，不出现 HTML 实体转义残留", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1003");
    await screen.findByTestId("detail-enterprise");
    await user.click(screen.getByTestId("more-actions"));
    const item = await screen.findByTestId("abandon-action");
    expect(item).toHaveAttribute("title", CONTRACTING_ABANDON_BLOCKED_REASON);
    const title = item.getAttribute("title") ?? "";
    expect(title).not.toContain("&gt;");
    expect(title).not.toContain("&lt;");
    // 页面所有 title 属性都不含 HTML 标记或实体残留（属性上下文同样不拼接后端数据）
    const titles = Array.from(document.querySelectorAll("[title]")).map((node) => node.getAttribute("title") ?? "");
    expect(titles.length).toBeGreaterThan(0);
    titles.forEach((value) => {
      expect(value).not.toMatch(/[<>]/);
      expect(value).not.toContain("&lt;");
      expect(value).not.toContain("&gt;");
      expect(value).not.toContain("onerror");
    });
  });

  it("源码不使用 dangerouslySetInnerHTML 注入 HTML", async () => {
    const sources = import.meta.glob("../src/**/*.{ts,tsx}", { as: "raw", eager: true }) as Record<string, string>;
    const hits = Object.entries(sources).filter(([, text]) => text.includes("dangerouslySetInnerHTML"));
    expect(hits).toEqual([]);
  });
});
