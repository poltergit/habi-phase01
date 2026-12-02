"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
export const isMacPlatform = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** False on the server and during hydration, then the real platform value. */
export function useIsMac(): boolean {
  return useSyncExternalStore(subscribe, isMacPlatform, () => false);
}
