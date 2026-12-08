import { Alert, Tag } from "tdesign-react";
import type { ClaimErrorNotice } from "../domain/poolErrors";

export interface ClaimErrorBannerProps {
  notice: ClaimErrorNotice | null;
  onClose: () => void;
}

/**
 * 领取失败的内联提示（Toast 会消失，这里保留最近一次错误便于核对与截图取证）。
 */
export function ClaimErrorBanner({ notice, onClose }: ClaimErrorBannerProps) {
  if (!notice) return null;
  return (
    <div className="claim-error" data-testid="claim-error" data-error-code={notice.code}>
      <Alert
        theme="error"
        message={
          <span className="claim-error__message">
            <Tag theme="danger" variant="light" size="small">
              {notice.code}
            </Tag>
            <span data-testid="claim-error-text">{notice.message}</span>
          </span>
        }
        closeBtn
        onClose={onClose}
      />
    </div>
  );
}
