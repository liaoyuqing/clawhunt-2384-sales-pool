/** 日期/时间格式化工具（固定按 UTC+8 展示，避免运行环境时区影响测试与截图）。 */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}/;

/** ISO 字符串或时间戳 → YYYY-MM-DD；无法解析时返回空串。 */
export function formatDateOnly(value: string | null | undefined): string {
  if (!value) return "";
  if (DATE_ONLY.test(value)) return value.slice(0, 10);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).replace(/\//g, "-");
}

/** ISO 字符串 → YYYY-MM-DD HH:mm（UTC+8）；无法解析时返回空串。 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(parsed);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")} ${pick("hour")}:${pick("minute")}`;
}

/** 手机号形态：11 位、1 开头。用于「列表不得出现联系方式」的守卫断言。 */
export const MOBILE_PATTERN = /(?:^|\D)1[3-9]\d{9}(?:\D|$)/;
