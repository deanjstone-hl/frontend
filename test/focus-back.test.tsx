import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { readFileSync } from "node:fs"
import type { ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { FocusBack } from "../registry/base-nova/blocks/focus-back"

afterEach(cleanup)

const focusBackSource = readFileSync("registry/base-nova/blocks/focus-back.tsx", "utf8")

describe("FocusBack", () => {
  describe("as a link", () => {
    it("renders an anchor to the href, named Back by default", () => {
      render(<FocusBack href="/inbox" />)

      const link = screen.getByRole("link", { name: "Back" })
      expect(link.getAttribute("href")).toBe("/inbox")
    })

    it("takes its accessible name from label", () => {
      render(<FocusBack href="/inbox" label="Back to Inbox" />)

      expect(screen.getByRole("link", { name: "Back to Inbox" })).toBeTruthy()
    })

    it("renders through renderLink when one is given", () => {
      const renderLink = vi.fn(({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
        <a data-testid="custom" href={`/custom${href}`} className={className}>
          {children}
        </a>
      ))
      render(<FocusBack href="/inbox" renderLink={renderLink} />)

      expect(screen.getByTestId("custom").getAttribute("href")).toBe("/custom/inbox")
      expect(renderLink).toHaveBeenCalledWith(expect.objectContaining({ href: "/inbox", "aria-label": "Back" }))
    })
  })

  describe("as a button", () => {
    it("renders a native button named by label that calls onBack", () => {
      const onBack = vi.fn()
      render(<FocusBack onBack={onBack} label="Close thread" />)

      const button = screen.getByRole("button", { name: "Close thread" })
      expect(button.tagName).toBe("BUTTON")
      expect(button.getAttribute("type")).toBe("button")
      fireEvent.click(button)
      expect(onBack).toHaveBeenCalledTimes(1)
    })
  })

  describe("keyboard", () => {
    it("is in the tab order as a native control, so Enter and Space activate it", () => {
      render(<FocusBack href="/inbox" />)

      const link = screen.getByRole("link", { name: "Back" })
      expect(link.tabIndex).toBeGreaterThanOrEqual(0)
      link.focus()
      expect(document.activeElement).toBe(link)
    })

    it("takes focus as a button too", () => {
      render(<FocusBack onBack={() => {}} />)

      const button = screen.getByRole("button", { name: "Back" })
      button.focus()
      expect(document.activeElement).toBe(button)
    })

    it("shows a visible focus ring", () => {
      render(<FocusBack href="/inbox" />)

      expect(screen.getByRole("link", { name: "Back" }).className).toContain("focus-visible:ring-3")
    })
  })

  describe("placement", () => {
    it("stays fixed while the page scrolls, and is never hidden by the scroll", () => {
      const { container } = render(<FocusBack href="/inbox" />)
      const wrapper = container.querySelector<HTMLElement>("[data-slot=focus-back]")!

      fireEvent.scroll(window, { target: { scrollY: 800 } })

      expect(wrapper.className).toContain("fixed")
      expect(wrapper.className).not.toMatch(/\b(absolute|sticky)\b/)
      expect(wrapper.hasAttribute("data-hidden")).toBe(false)
      expect(wrapper.className).not.toContain("translate")
    })

    it("sits above the page and clears the safe area in the top-left corner", () => {
      const { container } = render(<FocusBack href="/inbox" />)
      const className = container.querySelector<HTMLElement>("[data-slot=focus-back]")!.className

      expect(className).toContain("z-50")
      expect(className).toContain("top-[max(1rem,var(--safe-t))]")
      expect(className).toContain("left-[max(1rem,var(--safe-l))]")
    })

    it("keeps a 44px touch target", () => {
      render(<FocusBack href="/inbox" />)

      const className = screen.getByRole("link", { name: "Back" }).className
      expect(className).toContain("min-h-[clamp(44px,2.75rem,66px)]")
      expect(className).toContain("min-w-[clamp(44px,2.75rem,66px)]")
    })

    it("takes the wrapper's data-slot from the consumer, defaulting to focus-back", () => {
      const { container, unmount } = render(<FocusBack href="/inbox" />)
      expect(container.querySelector("[data-slot=focus-back]")).not.toBeNull()
      unmount()

      const { container: custom } = render(<FocusBack href="/inbox" dataSlot="app-shell-focus-back" />)
      expect(custom.querySelector("[data-slot=app-shell-focus-back]")).not.toBeNull()
    })

    it("hands its wrapper to ref, so a shell can measure it", () => {
      const ref = vi.fn()
      render(<FocusBack href="/inbox" ref={ref} />)

      expect(ref).toHaveBeenCalledWith(expect.any(HTMLDivElement))
    })
  })

  it("reads no side inset without a max() floor", () => {
    const lines = focusBackSource.split("\n").filter((line) => line.includes("left-[") || line.includes("top-["))
    const use = /(env\(safe-area-inset-(?:left|right)\)|var\(--safe-[lr]\))/g

    for (const line of lines) {
      for (const [, inset] of line.matchAll(use)) {
        expect(line.slice(0, line.indexOf(inset)), inset).toMatch(/max\([^()]*$/)
      }
    }
  })
})
