import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

/**
 * 用无头浏览器实拍交付截图（不生成占位图）。
 * 用法：
 *   PREVIEW_URL=<已启动的预览地址> node scripts/screenshots.mjs
 *
 * 前置条件（只需其一）：本机已安装 Microsoft Edge 或 Google Chrome；
 * 或自行指定浏览器，见下列环境变量。脚本按顺序探测，任一可用即继续：
 *   1. BROWSER_EXECUTABLE  浏览器可执行文件绝对路径（最高优先级）
 *   2. EDGE_PATH           同 BROWSER_EXECUTABLE，兼容旧用法
 *   3. BROWSER_CHANNEL     playwright 通道名，如 msedge / chrome / chromium
 *   4. 常见安装路径         Program Files 下的 msedge.exe / chrome.exe
 *
 * 若机器上没有任何 Chromium 内核浏览器，可改为安装完整版 playwright 并下载浏览器：
 *   npm i -D playwright && npx playwright install chromium
 *   然后 BROWSER_CHANNEL=chromium node scripts/screenshots.mjs
 * 截图脚本只用于复现证据，不影响 npm test（42 个用例纯 jsdom，无需浏览器）。
 */
const PREVIEW_URL = process.env.PREVIEW_URL;
const OUT_DIR = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));

if (!PREVIEW_URL) {
  console.error("缺少 PREVIEW_URL，请先启动预览服务并传入地址。");
  process.exit(1);
}

await mkdir(OUT_DIR, { recursive: true });

const launchCandidates = [];
if (process.env.BROWSER_EXECUTABLE) {
  launchCandidates.push({ label: "BROWSER_EXECUTABLE", options: { executablePath: process.env.BROWSER_EXECUTABLE } });
}
if (process.env.EDGE_PATH) {
  launchCandidates.push({ label: "EDGE_PATH", options: { executablePath: process.env.EDGE_PATH } });
}
for (const channel of (process.env.BROWSER_CHANNEL ? [process.env.BROWSER_CHANNEL] : ["msedge", "chrome", "chromium"])) {
  launchCandidates.push({ label: `channel=${channel}`, options: { channel } });
}
for (const executablePath of [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/usr/bin/microsoft-edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
]) {
  if (existsSync(executablePath)) {
    launchCandidates.push({ label: executablePath, options: { executablePath } });
  }
}

let browser = null;
let lastLaunchError = null;
for (const candidate of launchCandidates) {
  try {
    browser = await chromium.launch({ headless: true, ...candidate.options });
    console.log(`browser=${candidate.label}`);
    break;
  } catch (error) {
    lastLaunchError = error;
  }
}
if (!browser) {
  console.error("无法启动 Chromium 内核浏览器，截图未生成。");
  console.error("请安装 Microsoft Edge 或 Google Chrome；或执行：npm i -D playwright && npx playwright install chromium");
  console.error("再以 BROWSER_CHANNEL=chromium node scripts/screenshots.mjs 重跑。单元测试 npm test 不需要浏览器。");
  if (lastLaunchError) console.error(String(lastLaunchError));
  process.exit(2);
}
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