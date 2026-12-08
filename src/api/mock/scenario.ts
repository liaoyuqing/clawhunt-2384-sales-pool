/** mock 场景：用于在浏览器里复现领取成功与四类错误（截图与手工复核）。 */
export type MockScenario = "ok" | "already_claimed" | "daily_limit" | "holding_limit" | "cooldown";

export const MOCK_SCENARIOS: Array<{ value: MockScenario; label: string }> = [
  { value: "ok", label: "领取成功" },
  { value: "already_claimed", label: "POOL_ALREADY_CLAIMED" },
  { value: "daily_limit", label: "POOL_DAILY_LIMIT" },
  { value: "holding_limit", label: "LEAD_HOLDING_LIMIT" },
  { value: "cooldown", label: "POOL_RECLAIM_COOLDOWN" }
];

export function parseMockScenario(value: string | null | undefined): MockScenario {
  const hit = MOCK_SCENARIOS.find((item) => item.value === value);
  return hit ? hit.value : "ok";
}

export function scenarioLabel(value: MockScenario): string {
  return MOCK_SCENARIOS.find((item) => item.value === value)?.label ?? value;
}
