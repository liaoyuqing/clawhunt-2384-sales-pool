import { createPoolApi, type PoolApi } from "../api/poolApi";
import type { RuntimeConfig } from "./runtime";

/** 按运行时配置构造接口实例（mock 或 http），供页面与测试共用。 */
export function buildPoolApi(config: RuntimeConfig): PoolApi {
  const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";
  return createPoolApi({
    mode: config.apiMode,
    baseUrl,
    scenario: config.mockScenario,
    latencyMs: config.apiMode === "mock" ? config.mockLatencyMs : undefined,
    forceStage: config.forceStage
  });
}
