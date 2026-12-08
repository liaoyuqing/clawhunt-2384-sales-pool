import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MOBILE_PATTERN } from "../src/domain/format";
import { createPoolApi } from "../src/api/poolApi";
import { makeConfig, renderApp } from "./helpers";

const ERROR_CASES = [
  {
    scenario: "already_claimed",
    code: "POOL_ALREADY_CLAIMED",
    text: "该线索已被其他业务员领取，请刷新列表后再试。"
  },
  {
    scenario: "daily_limit",
    code: "POOL_DAILY_LIMIT",
    text: "今日领取已达上限（上限 10 条），请明日再领取。"
  },
  {
    scenario: "holding_limit",
    code: "LEAD_HOLDING_LIMIT",
    text: "当前持有线索已达上限（上限 30 条），请先跟进或放弃部分线索后再领取。"
  },
  {
    scenario: "cooldown",
    code: "POOL_RECLAIM_COOLDOWN",
    text: "该线索处于回收冷却期，最早可于"
  }
] as const;

async function waitToastContaining(text: string) {
  await waitFor(() => {
    const toastText = Array.from(document.querySelectorAll(".t-message")).map((node) => node.textContent ?? "").join(" ");
    expect(toastText).toContain(text);
  });
}

describe("公海列表页 /sales/pool", () => {
  it("顶部信息条：今日已领取 / 上限 与 当前持有 / 上限", async () => {
    renderApp("/sales/pool");
    await waitFor(() => expect(screen.getByTestId("info-daily-claimed")).toHaveTextContent("3"));
    expect(screen.getByTestId("info-daily-limit")).toHaveTextContent("10");
    expect(screen.getByTestId("info-holding-count")).toHaveTextContent("5");
    expect(screen.getByTestId("info-holding-limit")).toHaveTextContent("30");
    expect(screen.getByTestId("pool-info-bar")).toHaveTextContent("今日已领取");
    expect(screen.getByTestId("pool-info-bar")).toHaveTextContent("当前持有");
  });

  it("AC2：带「新留资」标签的线索排在列表最前", async () => {
    renderApp("/sales/pool");
    await screen.findByTestId("pool-row-ld-1001");
    const names = screen.getAllByTestId(/^lead-name-/);
    const ids = names.map((node) => (node.getAttribute("data-testid") ?? "").replace("lead-name-", ""));
    expect(ids).toHaveLength(12);
    const tagged = ids.filter((id) => screen.queryByTestId(`new-inquiry-tag-${id}`) !== null);
    expect(tagged).toHaveLength(4);
    // 4 条新留资必须连续占据列表最前面的 4 行，且标签文案为「新留资」
    expect(ids.slice(0, tagged.length)).toEqual(tagged);
    expect(screen.getByTestId(`new-inquiry-tag-${ids[0]}`)).toHaveTextContent("新留资");
  });

  it("AC3：公海列表渲染结果不含任何手机号（含探针号码 13800000000）", async () => {
    const { container } = renderApp("/sales/pool");
    await screen.findByTestId("pool-row-ld-1001");
    const text = container.textContent ?? "";
    expect(text).not.toMatch(MOBILE_PATTERN);
    expect(text).not.toContain("13800000000");
    const headers = Array.from(container.querySelectorAll("thead th")).map((th) => th.textContent ?? "");
    expect(headers.join("|")).not.toMatch(/手机|电话|联系方式/);
    // 数据层同样没有联系方式键（不只是没渲染出来）
    const api = createPoolApi({ mode: "mock", scenario: "ok", latencyMs: 0 });
    const page = await api.listPoolLeads({});
    page.items.forEach((item) => {
      expect(Object.keys(item).some((key) => /phone|mobile|contact|email|tel/i.test(key))).toBe(false);
    });
  });

  it("领取成功：Toast「已领取，7 天内需完成有效跟进」并跳转线索详情", async () => {
    const user = userEvent.setup();
    renderApp("/sales/pool");
    await user.click(await screen.findByTestId("claim-ld-1001"));
    await waitToastContaining("已领取，7 天内需完成有效跟进");
    expect(await screen.findByTestId("lead-detail-page")).toBeInTheDocument();
    expect(screen.getByTestId("detail-enterprise")).toHaveTextContent("澜川精密制造有限公司");
  });

  it.each(ERROR_CASES)(
    "AC1：领取失败 $code 显示对应中文提示（Toast + 内联）",
    async ({ scenario, code, text }) => {
      const user = userEvent.setup();
      renderApp("/sales/pool", makeConfig({ mockScenario: scenario }));
      await user.click(await screen.findByTestId("claim-ld-1001"));
      const banner = await screen.findByTestId("claim-error");
      expect(banner).toHaveAttribute("data-error-code", code);
      expect(screen.getByTestId("claim-error-text")).toHaveTextContent(text);
      await waitToastContaining(text);
    }
  );

  it("冷却期提示包含可再次领取的具体日期（YYYY-MM-DD）", async () => {
    const user = userEvent.setup();
    renderApp("/sales/pool", makeConfig({ mockScenario: "cooldown" }));
    await user.click(await screen.findByTestId("claim-ld-1001"));
    const banner = await screen.findByTestId("claim-error");
    expect(banner.textContent ?? "").toMatch(/最早可于 \d{4}-\d{2}-\d{2} 再次领取/);
  });

  it("筛选：按行业过滤后列表只剩该行业线索", async () => {
    const user = userEvent.setup();
    renderApp("/sales/pool");
    await screen.findByTestId("pool-row-ld-1001");
    const wrapper = screen.getByTestId("filter-industry");
    const selectRoot = wrapper.querySelector(".t-select");
    expect(selectRoot).not.toBeNull();
    await user.click(selectRoot as HTMLElement);
    await waitFor(() => {
      expect(document.querySelectorAll(".t-select-option").length).toBeGreaterThan(0);
    });
    const option = Array.from(document.querySelectorAll(".t-select-option")).find(
      (node) => (node.textContent ?? "").trim() === "生物医药"
    );
    expect(option).toBeTruthy();
    await user.click(option as HTMLElement);
    await user.click(screen.getByTestId("filter-search"));
    await waitFor(() => {
      expect(screen.queryByTestId("pool-row-ld-1001")).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("pool-row-ld-1003")).toBeInTheDocument();
    expect(screen.getByTestId("pool-row-ld-1009")).toBeInTheDocument();
    expect(screen.getByTestId("pool-total")).toHaveTextContent("2");
  });
});
