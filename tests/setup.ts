import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { MessagePlugin } from "tdesign-react";
import { afterEach } from "vitest";

/** TDesign 部分组件依赖以下浏览器 API，jsdom 未实现，这里补最小实现。 */
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}

if (typeof window.matchMedia !== "function") {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false
  })) as unknown as typeof window.matchMedia;
}

if (typeof Element.prototype.scrollTo !== "function") {
  Element.prototype.scrollTo = () => undefined;
}

afterEach(() => {
  cleanup();
  // Message 由 TDesign 单例托管，必须用它自己的接口关闭，直接删 DOM 会让后续 Toast 渲染到已脱离文档的节点。
  MessagePlugin.closeAll();
  document.querySelectorAll(".t-popup, .t-dialog__ctx").forEach((node) => node.remove());
});
