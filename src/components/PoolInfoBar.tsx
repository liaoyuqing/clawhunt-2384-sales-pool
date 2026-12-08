import { Progress } from "tdesign-react";
import type { MyPoolStats, PoolSettings } from "../domain/types";

export interface PoolInfoBarProps {
  settings: PoolSettings | null;
  stats: MyPoolStats | null;
  loading?: boolean;
}

/**
 * 顶部信息条：「今日已领取 X / 上限 Y，当前持有 X / 上限 Y」。
 * 数据来自 GET /api/sales/pool-settings 与本人统计接口。
 */
export function PoolInfoBar({ settings, stats, loading }: PoolInfoBarProps) {
  const dailyClaimed = stats?.claimedToday ?? 0;
  const dailyLimit = settings?.dailyClaimLimit ?? 0;
  const holding = stats?.holdingCount ?? 0;
  const holdingLimit = settings?.holdingLimit ?? 0;
  const dailyPercent = dailyLimit > 0 ? Math.min(100, Math.round((dailyClaimed / dailyLimit) * 100)) : 0;
  const holdingPercent = holdingLimit > 0 ? Math.min(100, Math.round((holding / holdingLimit) * 100)) : 0;

  return (
    <div className="pool-info-bar" data-testid="pool-info-bar" data-loading={loading ? "true" : "false"}>
      <div className="pool-info-bar__item" data-testid="info-daily">
        <div className="pool-info-bar__text">
          今日已领取 <strong data-testid="info-daily-claimed">{dailyClaimed}</strong> / 上限{" "}
          <strong data-testid="info-daily-limit">{dailyLimit}</strong>
        </div>
        <Progress theme="line" percentage={dailyPercent} size="small" label={false} status={dailyPercent >= 100 ? "error" : undefined} />
      </div>
      <div className="pool-info-bar__divider" aria-hidden="true" />
      <div className="pool-info-bar__item" data-testid="info-holding">
        <div className="pool-info-bar__text">
          当前持有 <strong data-testid="info-holding-count">{holding}</strong> / 上限{" "}
          <strong data-testid="info-holding-limit">{holdingLimit}</strong>
        </div>
        <Progress theme="line" percentage={holdingPercent} size="small" label={false} status={holdingPercent >= 100 ? "error" : undefined} />
      </div>
      <div className="pool-info-bar__hint">每领取一条线索，需在 7 天内完成一次有效跟进，否则将被自动回收。</div>
    </div>
  );
}
