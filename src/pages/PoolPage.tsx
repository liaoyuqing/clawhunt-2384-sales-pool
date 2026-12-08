import { useCallback, useEffect, useState } from "react";
import { Alert, MessagePlugin, Tag } from "tdesign-react";
import { useNavigate } from "react-router-dom";
import { CLAIM_SUCCESS_MESSAGE } from "../domain/catalog";
import { mapClaimFailure, type ClaimErrorNotice } from "../domain/poolErrors";
import { sortPoolLeads } from "../domain/poolSort";
import type { MyPoolStats, PoolLead, PoolQuery, PoolSettings } from "../domain/types";
import { usePoolApi } from "../app/PoolApiContext";
import { scenarioLabel } from "../api/mock/scenario";
import { ClaimErrorBanner } from "../components/ClaimErrorBanner";
import { EMPTY_FILTER, PoolFilterBar, toPoolQuery, type PoolFilterState } from "../components/PoolFilterBar";
import { PoolInfoBar } from "../components/PoolInfoBar";
import { PoolTable } from "../components/PoolTable";

/** /sales/pool 公海列表页。 */
export function PoolPage() {
  const { api, config } = usePoolApi();
  const navigate = useNavigate();

  const [settings, setSettings] = useState<PoolSettings | null>(null);
  const [stats, setStats] = useState<MyPoolStats | null>(null);
  const [leads, setLeads] = useState<PoolLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<ClaimErrorNotice | null>(null);
  const [filter, setFilter] = useState<PoolFilterState>(EMPTY_FILTER);
  const [query, setQuery] = useState<PoolQuery>({});

  const loadOverview = useCallback(async () => {
    const [nextSettings, nextStats] = await Promise.all([api.getPoolSettings(), api.getMyPoolStats()]);
    setSettings(nextSettings);
    setStats(nextStats);
  }, [api]);

  const loadLeads = useCallback(
    async (nextQuery: PoolQuery) => {
      setLoading(true);
      setLoadError(null);
      try {
        const page = await api.listPoolLeads(nextQuery);
        setLeads(sortPoolLeads(page.items));
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "公海列表加载失败");
        setLeads([]);
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadLeads(query);
  }, [loadLeads, query]);

  async function handleClaim(lead: PoolLead) {
    setClaimingId(lead.id);
    setClaimError(null);
    try {
      await api.claimLead(lead.id);
      MessagePlugin.success({ content: CLAIM_SUCCESS_MESSAGE, duration: 4000 });
      navigate(`/sales/leads/${lead.id}`);
    } catch (error) {
      const notice = mapClaimFailure(error);
      setClaimError(notice);
      MessagePlugin.error({ content: notice.message, duration: 6000 });
    } finally {
      setClaimingId(null);
    }
  }

  return (
    <section className="page pool-page" data-testid="pool-page">
      <header className="page__header">
        <div>
          <h1 className="page__title">公海线索</h1>
          <p className="page__subtitle">
            领取公海线索后请在 7 天内完成一次有效跟进；超期未跟进的线索会被自动回收，并计入历史回收次数。
          </p>
        </div>
        <div className="page__badges">
          <Tag theme={config.apiMode === "mock" ? "primary" : "success"} variant="light">
            {config.sourceLabel}
          </Tag>
          {config.mockScenario !== "ok" ? (
            <Tag theme="warning" variant="light" data-testid="scenario-badge">
              场景：{scenarioLabel(config.mockScenario)}
            </Tag>
          ) : null}
        </div>
      </header>

      <PoolInfoBar settings={settings} stats={stats} loading={loading} />

      <PoolFilterBar
        value={filter}
        onChange={setFilter}
        onSearch={() => setQuery(toPoolQuery(filter))}
        onReset={() => {
          setFilter(EMPTY_FILTER);
          setQuery({});
        }}
        loading={loading}
      />

      <ClaimErrorBanner notice={claimError} onClose={() => setClaimError(null)} />

      {loadError ? (
        <div className="pool-load-error" data-testid="pool-load-error">
          <Alert theme="error" message={loadError} />
        </div>
      ) : null}

      <PoolTable leads={leads} loading={loading} claimingId={claimingId} onClaim={handleClaim} />

      <footer className="pool-footer" data-testid="pool-footer">
        共 <strong data-testid="pool-total">{leads.length}</strong> 条公海线索；带「新留资」标签的线索已置顶。
      </footer>
    </section>
  );
}
