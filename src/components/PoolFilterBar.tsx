import { Button, DateRangePicker, Input, Select, Space } from "tdesign-react";
import { INDUSTRY_OPTIONS, SOURCE_CHANNEL_OPTIONS } from "../domain/catalog";
import type { PoolQuery } from "../domain/types";

export interface PoolFilterState {
  industry: string;
  sourceChannel: string;
  enteredRange: string[];
  keyword: string;
}

export const EMPTY_FILTER: PoolFilterState = {
  industry: "",
  sourceChannel: "",
  enteredRange: [],
  keyword: ""
};

export function toPoolQuery(filter: PoolFilterState): PoolQuery {
  return {
    industry: filter.industry || undefined,
    sourceChannel: filter.sourceChannel || undefined,
    enteredFrom: filter.enteredRange[0] || undefined,
    enteredTo: filter.enteredRange[1] || undefined,
    keyword: filter.keyword.trim() || undefined
  };
}

export interface PoolFilterBarProps {
  value: PoolFilterState;
  onChange: (next: PoolFilterState) => void;
  onSearch: () => void;
  onReset: () => void;
  loading?: boolean;
}

/** 公海筛选：行业、来源、进入公海时间区间、关键词。 */
export function PoolFilterBar({ value, onChange, onSearch, onReset, loading }: PoolFilterBarProps) {
  return (
    <div className="pool-filter" data-testid="pool-filter">
      <div className="pool-filter__row">
        <label className="pool-filter__field" data-testid="filter-industry">
          <span className="pool-filter__label">行业</span>
          <Select
            placeholder="全部行业"
            clearable
            options={INDUSTRY_OPTIONS}
            value={value.industry}
            onChange={(next) => onChange({ ...value, industry: (next as string) ?? "" })}
            style={{ width: 160 }}
          />
        </label>
        <label className="pool-filter__field" data-testid="filter-source">
          <span className="pool-filter__label">来源</span>
          <Select
            placeholder="全部来源"
            clearable
            options={SOURCE_CHANNEL_OPTIONS}
            value={value.sourceChannel}
            onChange={(next) => onChange({ ...value, sourceChannel: (next as string) ?? "" })}
            style={{ width: 160 }}
          />
        </label>
        <label className="pool-filter__field" data-testid="filter-entered-range">
          <span className="pool-filter__label">进入公海时间</span>
          <DateRangePicker
            placeholder={["开始日期", "结束日期"]}
            clearable
            value={value.enteredRange}
            onChange={(next) => {
              const range = Array.isArray(next) ? next.map((item) => String(item ?? "")) : [];
              onChange({ ...value, enteredRange: range.filter(Boolean) });
            }}
            style={{ width: 250 }}
          />
        </label>
        <label className="pool-filter__field" data-testid="filter-keyword">
          <span className="pool-filter__label">关键词</span>
          <Input
            placeholder="企业名 / 行业 / 来源"
            clearable
            value={value.keyword}
            onChange={(next) => onChange({ ...value, keyword: String(next ?? "") })}
            onEnter={onSearch}
            style={{ width: 220 }}
          />
        </label>
        <Space size={8} className="pool-filter__actions">
          <Button theme="primary" onClick={onSearch} loading={loading} data-testid="filter-search">
            查询
          </Button>
          <Button variant="outline" onClick={onReset} data-testid="filter-reset">
            重置
          </Button>
        </Space>
      </div>
    </div>
  );
}
