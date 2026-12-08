import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConfigProvider } from "tdesign-react";
import zhConfig from "tdesign-react/es/locale/zh_CN";
import "tdesign-react/es/style/index.css";
import "./styles.css";
import App from "./App";
import { readRuntimeConfig } from "./app/runtime";

const container = document.getElementById("root");
if (!container) {
  throw new Error("缺少 #root 挂载点");
}

const config = readRuntimeConfig(window.location.search);

createRoot(container).render(
  <React.StrictMode>
    <ConfigProvider globalConfig={zhConfig}>
      <BrowserRouter>
        <App config={config} />
      </BrowserRouter>
    </ConfigProvider>
  </React.StrictMode>
);
