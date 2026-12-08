import { Button, Table, Tag } from "tdesign-react";
import type { PrimaryTableCol } from "tdesign-react";
import { ENTER_REASON_LABELS } from "../domain/catalog";
import { formatDateTime } from "../domain/format";
import type { PoolLead } from "../domain/types";

export interface PoolTableProps {
  leads: PoolLead[];
  loading?: boolean;
  claimingId: string | null;
  onClaim: (lead: PoolLead) => void;
}

/**
 * 公海列表。列固定为：企业名、行业、来源渠道、进入公海时间、进入原因、历史回收次数、操作。
 * 注意：这里没有、也不允许出现任何联系方式列（联系方式在 DTO 层已被剥离）。
 */
export function PoolTable({ leads, loading, claimingId, onClaim }: PoolTableProps) {
  const columns: PrimaryTableCol<PoolLead>[] = [
    {
      colKey: "enterpriseName",
      title: "企业名",
      width: 340,
      cell: ({ row }) => (
        <div className="pool-enterprise" data-testid={`pool-row-${row.id}`}>
          <span className="pool-enterprise__name" data-testid={`lead-name-${row.id}`}>
            {row.enterpriseName}
          </span>
          {row.hasNewInquiry ? (
            <span className="pool-enterprise__tag" data-testid={`new-inquiry-tag-${row.id}`}>
              <Tag theme="success" variant="light" size="small">
                新留资
              </Tag>
            </span>
          ) : null}
        </div>
      )
    },
    { colKey: "industry", title: "行业", width: 120 },
    { colKey: "sourceChannel", title: "来源渠道", width: 120 },
    {
      colKey: "poolEnteredAt",
      title: "进入公海时间",
      width: 170,
      cell: ({ row }) => <span data-testid={`entered-at-${row.id}`}>{formatDateTime(row.poolEnteredAt)}</span>
    },
    {
      colKey: "poolEnterReason",
      title: "进入原因",
      width: 120,
      cell: ({ row }) => (
        <Tag theme={row.poolEnterReason === "auto_reclaim" ? "warning" : "default"} variant="light" size="small">
          {ENTER_REASON_LABELS[row.poolEnterReason]}
        </Tag>
      )
    },
    {
      colKey: "reclaimCount",
      title: "历史回收次数",
      width: 130,
      align: "right",
      cell: ({ row }) => <span data-testid={`reclaim-count-${row.id}`}>{row.reclaimCount} 次</span>
    },
    {
      colKey: "operations",
      title: "操作",
      width: 110,
      fixed: "right",
      cell: ({ row }) => (
        <Button
          theme="primary"
          variant="outline"
          size="small"
          loading={claimingId === row.id}
          disabled={claimingId !== null && claimingId !== row.id}
          data-testid={`claim-${row.id}`}
          onClick={() => onClaim(row)}
        >
          领取
        </Button>
      )
    }
  ];

  return (
    <div className="pool-table" data-testid="pool-table">
      <Table
        rowKey="id"
        size="medium"
        hover
        stripe
        loading={loading}
        data={leads}
        columns={columns}
        rowAttributes={(params) =>
          ({ "data-testid": `pool-row-wrapper-${(params.row as PoolLead).id}` }) as unknown as Record<string, never>
        }
        empty="当前筛选条件下暂无公海线索"
      />
    </div>
  );
}
