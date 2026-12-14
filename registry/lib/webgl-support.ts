// Browser WebGL 2 probe for components backed by three.js (e.g. `graph-3d`).
// Probing before the lazy engine import lets the component fall back cleanly
// without loading three.js or triggering `THREE.WebGLRenderer`'s console.error
// where there is no GPU (such as headless Chromium in CI).

export type ProbeContext = {
  getExtension?: (name: "WEBGL_lose_context") => { loseContext: () => void } | null
}

export type ProbeCanvas = {
  getContext: (contextId: "webgl2") => ProbeContext | null
}

/**
 * Returns whether the current environment can create a WebGL 2 context — the
 * context `THREE.WebGLRenderer` requires. Releases the probe context immediately
 * via `WEBGL_lose_context` so repeated checks do not exhaust browser context limits.
 *
 * Accepts an optional `createCanvas` factory for environments or tests that supply
 * their own probe surface; defaults to `document.createElement("canvas")` when
 * `document` and `WebGL2RenderingContext` are present.
 */
export function isWebGLSupported(createCanvas?: () => ProbeCanvas | null): boolean {
  let context: ProbeContext | null
  try {
    const canvas = createCanvas
      ? createCanvas()
      : typeof document !== "undefined" && typeof WebGL2RenderingContext !== "undefined"
        ? document.createElement("canvas")
        : null
    if (!canvas || typeof canvas.getContext !== "function") return false
    context = canvas.getContext("webgl2")
  } catch {
    return false
  }
  if (!context) return false
  try {
    if (typeof context.getExtension === "function") {
      context.getExtension("WEBGL_lose_context")?.loseContext()
    }
  } catch {
    return true
  }
  return true
}
