import { afterEach, describe, expect, it, vi } from "vitest"

import { isWebGLSupported, type ProbeCanvas, type ProbeContext } from "../registry/lib/webgl-support"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("isWebGLSupported", () => {
  it("returns true when a webgl2 context is created and releases it via WEBGL_lose_context", () => {
    const loseContext = vi.fn()
    const getExtension = vi.fn((name: "WEBGL_lose_context") => (name === "WEBGL_lose_context" ? { loseContext } : null))
    const getContext = vi.fn((contextId: "webgl2"): ProbeContext | null =>
      contextId === "webgl2" ? { getExtension } : null,
    )

    expect(isWebGLSupported(() => ({ getContext }))).toBe(true)
    expect(getContext).toHaveBeenCalledTimes(1)
    expect(getContext).toHaveBeenCalledWith("webgl2")
    expect(getExtension).toHaveBeenCalledWith("WEBGL_lose_context")
    expect(loseContext).toHaveBeenCalledTimes(1)
  })

  it("returns false when getContext('webgl2') returns null", () => {
    const getContext = vi.fn((_contextId: "webgl2") => null)
    expect(isWebGLSupported(() => ({ getContext }))).toBe(false)
    expect(getContext).toHaveBeenCalledWith("webgl2")
  })

  it("returns false when getContext throws", () => {
    const canvas: ProbeCanvas = {
      getContext: () => {
        throw new Error("webgl disabled")
      },
    }
    expect(isWebGLSupported(() => canvas)).toBe(false)
  })

  it("returns false when createCanvas returns null, throws, or lacks getContext", () => {
    expect(isWebGLSupported(() => null)).toBe(false)
    expect(
      isWebGLSupported(() => {
        throw new Error("no canvas")
      }),
    ).toBe(false)
    expect(isWebGLSupported(() => ({}) as ProbeCanvas)).toBe(false)
  })

  it("still returns true when WEBGL_lose_context is absent, null, or throws on cleanup", () => {
    expect(isWebGLSupported(() => ({ getContext: () => ({}) }))).toBe(true)
    expect(isWebGLSupported(() => ({ getContext: () => ({ getExtension: () => null }) }))).toBe(true)
    expect(
      isWebGLSupported(() => ({
        getContext: () => ({
          getExtension: () => {
            throw new Error("cleanup failed")
          },
        }),
      })),
    ).toBe(true)
  })

  describe("default browser probe", () => {
    it("returns true and releases the context when WebGL2RenderingContext and webgl2 context exist", () => {
      const loseContext = vi.fn()
      const stubContext = {
        getExtension: vi.fn((name: string) => (name === "WEBGL_lose_context" ? { loseContext } : null)),
      }
      vi.stubGlobal("WebGL2RenderingContext", function WebGL2RenderingContext() {})
      const getContext = vi
        .spyOn(HTMLCanvasElement.prototype, "getContext")
        .mockImplementation((contextId: string) => (contextId === "webgl2" ? (stubContext as never) : null))

      expect(isWebGLSupported()).toBe(true)
      expect(getContext).toHaveBeenCalledWith("webgl2")
      expect(loseContext).toHaveBeenCalledTimes(1)
    })

    it("returns false quietly when WebGL2RenderingContext exists but getContext('webgl2') returns null", () => {
      vi.stubGlobal("WebGL2RenderingContext", function WebGL2RenderingContext() {})
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
      const error = vi.spyOn(console, "error").mockImplementation(() => {})
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

      expect(isWebGLSupported()).toBe(false)
      expect(error).not.toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
    })

    it("returns false quietly without touching getContext when WebGL2RenderingContext is undefined", () => {
      vi.stubGlobal("WebGL2RenderingContext", undefined)
      const createElement = vi.spyOn(document, "createElement")
      const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
      const error = vi.spyOn(console, "error").mockImplementation(() => {})
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

      expect(isWebGLSupported()).toBe(false)
      expect(createElement).not.toHaveBeenCalled()
      expect(getContext).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
    })

    it("returns false cleanly when document is undefined", () => {
      vi.stubGlobal("document", undefined)
      expect(isWebGLSupported()).toBe(false)
    })
  })
})
