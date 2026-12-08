import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

/**
 * 用无头浏览器实拍交付截图（不生成占位图）。
 * 用法：
 *   PREVIEW_URL=<已启动的预览地址> node scripts/screenshots.mjs
 * 可选环境变量：
 *   EDGE_PATH  Chromium 内核浏览器可执行文件路径（默认取本机 Edge）
 */
const PREVIEW_URL = process.env.PREVIEW_URL;
const EDGE_PATH =
  process.env.EDGE_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const OUT_DIR = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));

if (!PREVIEW_URL) {
  console.error("缺少 PREVIEW_URL，请先启动预览服务并传入地址。");
  process.exit(1);
}

await mkdir(OUT_DIR, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE_PATH, headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
  locale: "zh-CN"
});

const consoleErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

let failures = 0;
function check(name, passed, detail) {
  const line = `${passed ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`;
  console.log(line);
  if (!passed) failures += 1;
}

async function openPool(mock = "ok") {
  await page.goto(`${PREVIEW_URL}/sales/pool?mock=${mock}`, { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="pool-row-ld-1001"]');
  await page.waitForFunction(
    () => (document.querySelector('[data-testid="info-daily-claimed"]')?.textContent ?? "").trim().length > 0
  );
}

async function shot(name, options = {}) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(OUT_DIR, name), ...options });
  console.log(`captured docs/screenshots/${name}`);
}

// 01 列表页全景
await openPool();
await shot("01-pool-list.png");

// AC2 + AC3 现场断言
const rowIds = await page.$$eval('[data-testid^="lead-name-"]', (nodes) =>
  nodes.map((node) => node.getAttribute("data-testid").replace("lead-name-", ""))
);
const taggedIds = [];
for (const id of rowIds) {
  if (await page.locator(`[data-testid="new-inquiry-tag-${id}"]`).count()) taggedIds.push(id);
}
check("AC2 新留资置顶", JSON.stringify(rowIds.slice(0, taggedIds.length)) === JSON.stringify(taggedIds), `tagged=${taggedIds.join(",")} first=${rowIds.slice(0, 4).join(",")}`);

const bodyText = await page.evaluate(() => document.body.innerText);
check("AC3 列表无手机号", !/\d{11}/.test(bodyText), "页面文本中不存在连续 11 位数字");
check("AC3 无联系方式列", !/手机|电话|联系方式/.test(await page.evaluate(() => Array.from(document.querySelectorAll("thead th")).map((th) => th.textContent).join("|"))));

// 07 新留资置顶（表格区域）
await page.evaluate(() => window.scrollTo(0, 0));
const tableBox = await page.locator('[data-testid="pool-table"]').boundingBox();
await page.screenshot({
  path: join(OUT_DIR, "07-new-inquiry-first.png"),
  clip: { x: tableBox.x, y: tableBox.y, width: tableBox.width, height: Math.min(tableBox.height, 520) }
});
console.log("captured docs/screenshots/07-new-inquiry-first.png");

// 02 领取成功
await openPool();
await page.click('[data-testid="claim-ld-1001"]');
await page.waitForSelector(".t-message");
await shot("02-claim-success.png");

// 03-06 四种错误码
const errors = [
  ["already_claimed", "03-error-already-claimed.png", "POOL_ALREADY_CLAIMED"],
  ["daily_limit", "04-error-daily-limit.png", "POOL_DAILY_LIMIT"],
  ["holding_limit", "05-error-holding-limit.png", "LEAD_HOLDING_LIMIT"],
  ["cooldown", "06-error-cooldown.png", "POOL_RECLAIM_COOLDOWN"]
];
for (const [mock, file, code] of errors) {
  await openPool(mock);
  await page.click('[data-testid="claim-ld-1001"]');
  await page.waitForSelector('[data-testid="claim-error"]');
  const shown = await page.getAttribute('[data-testid="claim-error"]', "data-error-code");
  check(`AC1 ${code} 提示`, shown === code, `banner data-error-code=${shown}`);
  if (mock === "cooldown") {
    const text = await page.textContent('[data-testid="claim-error-text"]');
    check("AC1 冷却期含具体日期", /最早可于 \d{4}-\d{2}-\d{2} 再次领取/.test(text ?? ""), text);
  }
  await shot(file);
}

// 08 contracting 禁用
await page.goto(`${PREVIEW_URL}/sales/leads/ld-1003`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="detail-enterprise"]');
await page.click('[data-testid="more-actions"]');
await page.waitForSelector('[data-testid="abandon-action"]');
const disabled = await page.getAttribute('[data-testid="abandon-action"]', "aria-disabled");
check("AC4 contracting 菜单项禁用", disabled === "true", `aria-disabled=${disabled}`);
await shot("08-contracting-abandon-disabled.png");

// 09 放弃弹窗（可选补充证据）
await page.goto(`${PREVIEW_URL}/sales/leads/ld-1004`, { waitUntil: "networkidle" });
await page.waitForSelector('[data-testid="detail-enterprise"]');
await page.click('[data-testid="more-actions"]');
await page.waitForSelector('[data-testid="abandon-action"]');
await page.click('[data-testid="abandon-action"]');
await page.waitForSelector('[data-testid="abandon-dialog"]');
await shot("09-abandon-dialog.png");

check("浏览器控制台无报错", consoleErrors.length === 0, consoleErrors.join(" | ") || "0 errors");

await browser.close();
console.log(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECKS FAILED`);
process.exit(failures === 0 ? 0 : 1);
