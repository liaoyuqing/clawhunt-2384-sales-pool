import { Button, Dialog, Radio, Textarea } from "tdesign-react";
import { ABANDON_REASONS } from "../domain/catalog";
import type { AbandonInput } from "../domain/types";
import { useEffect, useState } from "react";

export interface AbandonToPoolDialogProps {
  visible: boolean;
  enterpriseName: string;
  submitting?: boolean;
  /** 服务端返回的错误（例如合同签订中不允许放弃）。 */
  serverError?: string | null;
  onCancel: () => void;
  onSubmit: (input: AbandonInput) => void;
}

const NOTE_MAX_LENGTH = 200;

/**
 * 「放弃到公海」弹窗：放弃原因必选，可填补充说明（选「其他」时必填）。
 * 挂在线索详情页「更多」菜单里。
 */
export function AbandonToPoolDialog({
  visible,
  enterpriseName,
  submitting,
  serverError,
  onCancel,
  onSubmit
}: AbandonToPoolDialogProps) {
  const [reasonCode, setReasonCode] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setReasonCode("");
      setNote("");
      setError(null);
    }
  }, [visible]);

  function handleConfirm() {
    if (!reasonCode) {
      setError("请选择放弃原因");
      return;
    }
    if (reasonCode === "other" && note.trim().length === 0) {
      setError("选择「其他」时请填写补充说明");
      return;
    }
    setError(null);
    onSubmit({ reasonCode, note: note.trim() });
  }

  const footer = (
    <div className="abandon-dialog__footer">
      <Button variant="outline" onClick={onCancel} disabled={submitting} data-testid="abandon-cancel">
        取消
      </Button>
      <Button theme="danger" onClick={handleConfirm} loading={submitting} data-testid="abandon-confirm">
        确认放弃
      </Button>
    </div>
  );

  return (
    <div data-testid="abandon-dialog-host">
      <Dialog
        visible={visible}
        header={`放弃到公海 · ${enterpriseName}`}
        footer={footer}
        width={560}
        destroyOnClose
        onClose={onCancel}
      >
        <div className="abandon-dialog" data-testid="abandon-dialog">
          <p className="abandon-dialog__intro">
            放弃后线索将立即回到公海，其他业务员可领取；线索历史跟进记录会保留。
          </p>
          <div className="abandon-dialog__field">
            <div className="abandon-dialog__label">
              放弃原因 <span className="abandon-dialog__required">*</span>
            </div>
            <Radio.Group
              value={reasonCode}
              onChange={(next) => {
                setReasonCode(String(next ?? ""));
                setError(null);
              }}
              className="abandon-dialog__reasons"
              data-testid="abandon-reason-group"
            >
              {ABANDON_REASONS.map((reason) => (
                <Radio key={reason.code} value={reason.code} data-testid={`abandon-reason-${reason.code}`}>
                  {reason.label}
                </Radio>
              ))}
            </Radio.Group>
          </div>
          <div className="abandon-dialog__field">
            <div className="abandon-dialog__label">补充说明</div>
            <Textarea
              data-testid="abandon-note"
              value={note}
              maxlength={NOTE_MAX_LENGTH}
              placeholder="可补充客户跟进情况、放弃理由等，最多 200 字"
              onChange={(next) => setNote(String(next ?? ""))}
            />
            <div className="abandon-dialog__counter" data-testid="abandon-note-counter">
              {note.length} / {NOTE_MAX_LENGTH}
            </div>
          </div>
          {error ? (
            <div className="abandon-dialog__error" data-testid="abandon-form-error">
              {error}
            </div>
          ) : null}
          {serverError ? (
            <div className="abandon-dialog__error" data-testid="abandon-server-error">
              {serverError}
            </div>
          ) : null}
        </div>
      </Dialog>
    </div>
  );
}
