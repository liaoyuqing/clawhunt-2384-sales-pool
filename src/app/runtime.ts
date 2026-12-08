import type { LeadStage } from "../domain/types";
import { parseMockScenario, type MockScenario } from "../api/mock/scenario";

export interface RuntimeConfig {
  /** `?api=http` 切到真实后端；默认 mock。 */
  apiMode: "mock" | "http";
  /** `?mock=daily_limit` 等，用于复现领取失败。 */
  mockScenario: MockScenario;
  /** `?stage=contracting` 强制详情页线索阶段，用于演示禁用态。 */
  forceStage: LeadStage | null;
  /** 界面角标：当前数据来源。 */
  sourceLabel: string;
  /** mock 模拟网络延迟（毫秒）；测试里传 0。 */
  mockLatencyMs: number;
}

const STAGES: LeadStage[] = ["new", "contacting", "contracting", "won", "lost"];

export function readRuntimeConfig(search: string): RuntimeConfig {
  const params = new URLSearchParams(search);
  const apiMode = params.get("api") === "http" ? "http" : "mock";
  const mockScenario = parseMockScenario(params.get("mock"));
  const stageParam = params.get("stage");
  const forceStage = STAGES.includes(stageParam as LeadStage) ? (stageParam as LeadStage) : null;
  return {
    apiMode,
    mockScenario,
    forceStage,
    sourceLabel: apiMode === "http" ? "真实接口" : "Mock 数据",
    mockLatencyMs: 100
  };
}
