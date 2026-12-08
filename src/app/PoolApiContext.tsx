import { createContext, useContext, type ReactNode } from "react";
import type { PoolApi } from "../api/poolApi";
import type { RuntimeConfig } from "./runtime";

export interface PoolApiContextValue {
  api: PoolApi;
  config: RuntimeConfig;
}

const PoolApiContext = createContext<PoolApiContextValue | null>(null);

export function PoolApiProvider({
  api,
  config,
  children
}: {
  api: PoolApi;
  config: RuntimeConfig;
  children: ReactNode;
}) {
  return <PoolApiContext.Provider value={{ api, config }}>{children}</PoolApiContext.Provider>;
}

export function usePoolApi(): PoolApiContextValue {
  const value = useContext(PoolApiContext);
  if (!value) {
    throw new Error("usePoolApi 必须在 PoolApiProvider 内使用");
  }
  return value;
}
