import type { DataProvider } from "./types";
import { MockProvider } from "./mock/provider";
import { PbProvider } from "./pb/provider";

export type { DataProvider } from "./types";
export * from "./types";

function createProvider(): DataProvider {
  const source = import.meta.env.VITE_DATA_SOURCE ?? "mock";
  switch (source) {
    case "pb":
      return new PbProvider();
    case "mock":
      return new MockProvider();
    default:
      throw new Error(`Unknown VITE_DATA_SOURCE: ${source}`);
  }
}

const provider = createProvider();

/** Single access point to the data layer for components and stores. */
export function useServices(): DataProvider {
  return provider;
}

/** Non-hook access (stores, loaders). */
export function getServices(): DataProvider {
  return provider;
}
