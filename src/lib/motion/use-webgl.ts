"use client";

import { useSyncExternalStore } from "react";

let supported: boolean | null = null;

function detect(): boolean {
  if (supported === null) {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      supported = !!gl;
      // Release the probe context: browsers cap live WebGL contexts.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const subscribe = () => () => {};

/**
 * True when a 3D scene should render: WebGL exists and the user has not asked
 * for reduced motion. Always false on the server, so SSR renders the fallback.
 */
export function useWebGL(): boolean {
  return useSyncExternalStore(subscribe, detect, () => false);
}
