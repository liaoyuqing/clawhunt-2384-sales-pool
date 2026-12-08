import type { LeadStage } from "../domain/types";
import { parseMockScenario, type MockScenario } from "../api/mock/scenario";

export interface RuntimeConfig {
  /** `?api=http` 切到真实后端；默认 mock。 */
  apiMode: "mock" | "http";
  /** `?mock=daily_limit` 等，用于复现领取失败。 */
  mockScenario: MockScenario;
  /** 仅测试注入：强制详情页线索阶段（演示禁用态），不来自 URL。 */
  forceStage: LeadStage | null;
  /** 界面角标：当前数据来源。 */
  sourceLabel: string;
  /** mock 模拟网络延迟（毫秒）；测试里传 0。 */
  mockLatencyMs: number;
}

export function readRuntimeConfig(search: string): RuntimeConfig {
  const params = new URLSearchParams(search);
  const apiMode = params.get("api") === "http" ? "http" : "mock";
  const mockScenario = parseMockScenario(params.get("mock"));
  // 阶段覆盖只存在于测试注入的 config，不开放 URL 参数，避免线上把线索锁进禁用态。
  return {
    apiMode,
    mockScenario,
    forceStage: null,
    sourceLabel: apiMode === "http" ? "真实接口" : "Mock 数据",
    mockLatencyMs: 100
  };
}
