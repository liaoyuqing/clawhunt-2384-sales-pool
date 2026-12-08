import { Button, Popup } from "tdesign-react";
import { CONTRACTING_ABANDON_BLOCKED_REASON } from "../domain/catalog";
import { useState } from "react";

export interface MoreActionsMenuProps {
  leadId: string;
  /** contracting 阶段禁用「放弃到公海」。 */
  abandonDisabled: boolean;
  onAbandon: () => void;
  onCopyId?: (leadId: string) => void;
}

/**
 * 线索详情页「更多」菜单。「放弃到公海」在 contracting 阶段禁用，并在菜单内
 * 直接给出不可操作的原因（不只靠悬浮提示，便于截图与自动化核对）。
 */
export function MoreActionsMenu({ leadId, abandonDisabled, onAbandon, onCopyId }: MoreActionsMenuProps) {
  const [visible, setVisible] = useState(false);

  const panel = (
    <div className="more-menu" role="menu" data-testid="more-menu">
      <button
        type="button"
        role="menuitem"
        className="more-menu__item"
        data-testid="menu-copy-id"
        onClick={() => {
          onCopyId?.(leadId);
          setVisible(false);
        }}
      >
        复制线索编号
      </button>
      <button
        type="button"
        role="menuitem"
        className={`more-menu__item${abandonDisabled ? " is-disabled" : ""}`}
        data-testid="abandon-action"
        aria-disabled={abandonDisabled}
        disabled={abandonDisabled}
        title={abandonDisabled ? CONTRACTING_ABANDON_BLOCKED_REASON : "放弃到公海"}
        onClick={() => {
          if (abandonDisabled) return;
          setVisible(false);
          onAbandon();
        }}
      >
        放弃到公海
      </button>
      {abandonDisabled ? (
        <div className="more-menu__hint" data-testid="abandon-disabled-reason">
          {CONTRACTING_ABANDON_BLOCKED_REASON}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="more-actions" data-testid="more-actions-host">
      <Popup
        trigger="click"
        placement="bottom-right"
        content={panel}
        visible={visible}
        onVisibleChange={setVisible}
      >
        <Button variant="outline" data-testid="more-actions">
          更多
        </Button>
      </Popup>
    </div>
  );
}
