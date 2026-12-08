import { useCallback, useEffect, useState } from "react";
import { Alert, Button, MessagePlugin, Tag } from "tdesign-react";
import { useNavigate, useParams } from "react-router-dom";
import { usePoolApi } from "../app/PoolApiContext";
import { AbandonToPoolDialog } from "../components/AbandonToPoolDialog";
import { MoreActionsMenu } from "../components/MoreActionsMenu";
import { CONTRACTING_ABANDON_BLOCKED_REASON, ENTER_REASON_LABELS, STAGE_LABELS } from "../domain/catalog";
import { formatDateTime } from "../domain/format";
import type { AbandonInput, LeadDetail } from "../domain/types";

const STAGE_THEME: Record<string, "success" | "primary" | "warning" | "default" | "danger"> = {
  new: "success",
  contacting: "primary",
  contracting: "warning",
  won: "success",
  lost: "danger"
};

/** 线索详情页：承载「更多 → 放弃到公海」入口。 */
export function LeadDetailPage() {
  const { leadId } = useParams<{ leadId: string }>();
  const navigate = useNavigate();
  const { api, config } = usePoolApi();

  const [detail, setDetail] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    setLoadError(null);
    try {
      setDetail(await api.getLeadDetail(leadId));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "线索详情加载失败");
    } finally {
      setLoading(false);
    }
  }, [api, leadId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const isContracting = detail?.stage === "contracting";

  async function handleAbandon(input: AbandonInput) {
    if (!detail) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await api.abandonLead(detail.id, input);
      setDialogVisible(false);
      MessagePlugin.success({ content: "已放弃到公海，线索已释放，其他业务员可领取。", duration: 4000 });
      navigate("/sales/pool");
    } catch (error) {
      const message = error instanceof Error ? error.message : "放弃到公海失败";
      setServerError(message);
      MessagePlugin.error({ content: message, duration: 6000 });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page lead-detail-page" data-testid="lead-detail-page">
      <header className="page__header">
        <div>
          <Button variant="text" className="page__back" onClick={() => navigate("/sales/pool")} data-testid="back-to-pool">
            ← 返回公海列表
          </Button>
          <h1 className="page__title" data-testid="detail-enterprise">
            {detail?.enterpriseName ?? (loading ? "加载中…" : "线索不存在")}
          </h1>
          <div className="page__subtitle">
            线索编号 <span data-testid="detail-lead-id">{detail?.id ?? "—"}</span>
            {detail ? (
              <span className="page__stage" data-testid="detail-stage">
                <Tag theme={STAGE_THEME[detail.stage]} variant="light">
                  {STAGE_LABELS[detail.stage]}
                </Tag>
              </span>
            ) : null}
          </div>
        </div>
        <div className="page__actions">
          {detail ? (
            <MoreActionsMenu
              leadId={detail.id}
              abandonDisabled={isContracting}
              onAbandon={() => {
                setServerError(null);
                setDialogVisible(true);
              }}
              onCopyId={(id) => {
                void navigator.clipboard?.writeText(id).catch(() => undefined);
                MessagePlugin.info({ content: `已复制线索编号 ${id}`, duration: 2000 });
              }}
            />
          ) : null}
        </div>
      </header>

      {loadError ? (
        <div data-testid="detail-load-error">
          <Alert theme="error" message={loadError} />
        </div>
      ) : null}

      {isContracting ? (
        <div className="detail-banner" data-testid="contracting-banner">
          <Alert theme="warning" message={CONTRACTING_ABANDON_BLOCKED_REASON} />
        </div>
      ) : null}

      <div className="detail-card">
        <dl className="detail-grid">
          <div className="detail-grid__item">
            <dt>行业</dt>
            <dd data-testid="detail-industry">{detail?.industry ?? "—"}</dd>
          </div>
          <div className="detail-grid__item">
            <dt>来源渠道</dt>
            <dd data-testid="detail-source">{detail?.sourceChannel ?? "—"}</dd>
          </div>
          <div className="detail-grid__item">
            <dt>进入公海时间</dt>
            <dd data-testid="detail-entered-at">{detail ? formatDateTime(detail.poolEnteredAt) : "—"}</dd>
          </div>
          <div className="detail-grid__item">
            <dt>进入原因</dt>
            <dd data-testid="detail-enter-reason">{detail ? ENTER_REASON_LABELS[detail.poolEnterReason] : "—"}</dd>
          </div>
          <div className="detail-grid__item">
            <dt>历史回收次数</dt>
            <dd data-testid="detail-reclaim-count">{detail ? `${detail.reclaimCount} 次` : "—"}</dd>
          </div>
          <div className="detail-grid__item">
            <dt>负责人</dt>
            <dd data-testid="detail-owner">{detail?.ownerName ?? "公海（未分配）"}</dd>
          </div>
        </dl>
        <p className="detail-note">{detail?.note ?? ""}</p>
        <p className="detail-privacy" data-testid="detail-privacy-note">
          按数据最小化要求，公海阶段不展示客户联系方式；领取后请在 CRM 中查看授权范围内的联系方式。
        </p>
      </div>

      {detail ? (
        <AbandonToPoolDialog
          visible={dialogVisible}
          enterpriseName={detail.enterpriseName}
          submitting={submitting}
          serverError={serverError}
          onCancel={() => setDialogVisible(false)}
          onSubmit={handleAbandon}
        />
      ) : null}

      <p className="detail-mock">
        数据来源：{config.sourceLabel}
        {config.forceStage ? `（演示阶段：${config.forceStage}）` : ""}
      </p>
    </section>
  );
}
