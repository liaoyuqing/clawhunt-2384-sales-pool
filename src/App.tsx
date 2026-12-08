import { useMemo } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { buildPoolApi } from "./app/buildPoolApi";
import type { RuntimeConfig } from "./app/runtime";
import { PoolApiProvider } from "./app/PoolApiContext";
import { LeadDetailPage } from "./pages/LeadDetailPage";
import { PoolPage } from "./pages/PoolPage";
import { scenarioLabel } from "./api/mock/scenario";

export interface AppProps {
  config: RuntimeConfig;
}

/** 业务员工作台外壳：左侧品牌栏 + 公海线索路由。 */
export default function App({ config }: AppProps) {
  const api = useMemo(() => buildPoolApi(config), [config]);

  return (
    <PoolApiProvider api={api} config={config}>
      <div className="app-shell">
        <header className="app-header">
          <div className="app-brand">
            <span className="app-brand__mark" aria-hidden="true">
              MS
            </span>
            <span className="app-brand__text">
              业务员工作台
              <small>会员空间平台 · 商机流转</small>
            </span>
          </div>
          <nav className="app-nav">
            <span className="app-nav__item is-active" data-testid="nav-pool">
              公海线索
            </span>
            <span className="app-nav__item">我的线索</span>
            <span className="app-nav__item">跟进记录</span>
          </nav>
          <div className="app-user">
            <span className="app-user__name">Halcyon</span>
            <span className="app-user__role">业务员</span>
          </div>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<Navigate to="/sales/pool" replace />} />
            <Route path="/sales/pool" element={<PoolPage />} />
            <Route path="/sales/leads/:leadId" element={<LeadDetailPage />} />
            <Route path="*" element={<Navigate to="/sales/pool" replace />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <span>演示数据均为虚构；接口未就绪时使用 {config.sourceLabel}。</span>
          {config.mockScenario !== "ok" ? <span>当前 mock 场景：{scenarioLabel(config.mockScenario)}</span> : null}
        </footer>
      </div>
    </PoolApiProvider>
  );
}
