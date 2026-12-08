import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../src/App";
import type { RuntimeConfig } from "../src/app/runtime";

export function makeConfig(overrides: Partial<RuntimeConfig> = {}): RuntimeConfig {
  return {
    apiMode: "mock",
    mockScenario: "ok",
    forceStage: null,
    sourceLabel: "Mock 数据",
    mockLatencyMs: 0,
    ...overrides
  };
}

/** 在 MemoryRouter 中挂载整个工作台，便于跨路由断言（列表 → 详情）。 */
export function renderApp(path: string, config: RuntimeConfig = makeConfig()) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App config={config} />
    </MemoryRouter>
  );
}
