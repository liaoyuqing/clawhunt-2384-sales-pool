import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makeConfig, renderApp } from "./helpers";

describe("线索详情页：放弃到公海", () => {
  it("AC4：contracting 阶段「放弃到公海」菜单项禁用，并直接展示禁用原因", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1003");
    await screen.findByTestId("detail-enterprise");
    expect(screen.getByTestId("detail-stage")).toHaveTextContent("合同签订中");
    await user.click(screen.getByTestId("more-actions"));
    const item = await screen.findByTestId("abandon-action");
    expect(item).toBeDisabled();
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("abandon-disabled-reason")).toHaveTextContent("contracting");
    expect(screen.getByTestId("contracting-banner")).toHaveTextContent("合同签订中");
    await user.click(item);
    expect(screen.queryByTestId("abandon-dialog")).not.toBeInTheDocument();
  });

  it("同一页面在 contacting 阶段菜单项可用，弹窗可打开", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1004");
    await screen.findByTestId("detail-enterprise");
    await user.click(screen.getByTestId("more-actions"));
    const item = await screen.findByTestId("abandon-action");
    expect(item).not.toBeDisabled();
    expect(item).toHaveAttribute("aria-disabled", "false");
    await user.click(item);
    expect(await screen.findByTestId("abandon-dialog")).toBeInTheDocument();
  });

  it("原因必选：未选原因点确认给出表单校验提示，不调用接口", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1004");
    await screen.findByTestId("detail-enterprise");
    await user.click(screen.getByTestId("more-actions"));
    await user.click(await screen.findByTestId("abandon-action"));
    await screen.findByTestId("abandon-dialog");
    await user.click(screen.getByTestId("abandon-confirm"));
    expect(await screen.findByTestId("abandon-form-error")).toHaveTextContent("请选择放弃原因");
    expect(screen.getByTestId("abandon-dialog")).toBeInTheDocument();
  });

  it("选择「其他」原因时必须填写补充说明", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1004");
    await screen.findByTestId("detail-enterprise");
    await user.click(screen.getByTestId("more-actions"));
    await user.click(await screen.findByTestId("abandon-action"));
    await screen.findByTestId("abandon-dialog");
    await user.click(screen.getByText("其他（请在补充说明中描述）"));
    await user.click(screen.getByTestId("abandon-confirm"));
    expect(await screen.findByTestId("abandon-form-error")).toHaveTextContent("请填写补充说明");
  });

  it("填写原因 + 补充说明后放弃成功：Toast 并返回公海列表", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1004");
    await screen.findByTestId("detail-enterprise");
    await user.click(screen.getByTestId("more-actions"));
    await user.click(await screen.findByTestId("abandon-action"));
    await screen.findByTestId("abandon-dialog");
    await user.click(screen.getByText("客户暂无明确需求"));
    await user.type(screen.getByTestId("abandon-note"), "客户预算延后到明年一季度");
    expect(screen.getByTestId("abandon-note-counter")).toHaveTextContent("12 / 200");
    await user.click(screen.getByTestId("abandon-confirm"));
    await waitFor(() => {
      const toastText = Array.from(document.querySelectorAll(".t-message")).map((node) => node.textContent ?? "").join(" ");
      expect(toastText).toContain("已放弃到公海");
    });
    expect(await screen.findByTestId("pool-page")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId("pool-row-ld-1004")).not.toBeInTheDocument());
  });

  it("强制阶段参数 ?stage=contracting 也可复现禁用态（截图用）", async () => {
    const user = userEvent.setup();
    renderApp("/sales/leads/ld-1004", makeConfig({ forceStage: "contracting" }));
    await screen.findByTestId("detail-enterprise");
    expect(screen.getByTestId("detail-stage")).toHaveTextContent("合同签订中");
    await user.click(screen.getByTestId("more-actions"));
    expect(await screen.findByTestId("abandon-action")).toBeDisabled();
  });
});
