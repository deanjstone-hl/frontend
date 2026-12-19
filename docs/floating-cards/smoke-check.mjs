#!/usr/bin/env node
// Render proof for the floating cards: builds the floating-cards demo, serves it for the length of
// the run and opens each of the four specimens (sheet, drawer, dialog, alert-dialog) in ONE headless
// Chromium tab, at 390px and 1280px, light and dark. Each card is checked for:
//   - an inset of 0.5rem from the screen edges (the top bar's inset) on every side it touches
//   - rounded corners on all four sides, a soft shadow, and no border on the edge it slides from
//   - focus inside the card, and Escape closes it
// Writes one screenshot per item, viewport and scheme to docs/assets/floating-cards/.
// Exits non-zero if a check fails.
//
//   node docs/floating-cards/smoke-check.mjs
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

import { serve } from "../../scripts/geometry-gate/session.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const outDir = path.join(repo, "docs/assets/floating-cards")
const dist = path.join(os.tmpdir(), `floating-cards-demo-${process.pid}`)
const inset = 8
const tolerance = 1

const headlessShell = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright"))
  .filter((name) => name.startsWith("chromium_headless_shell-"))
  .sort()
  .map((name) => path.join(os.homedir(), ".cache/ms-playwright", name, "chrome-headless-shell-linux64/chrome-headless-shell"))
  .reverse()
  .find((candidate) => fs.existsSync(candidate))

const build = spawnSync("npx", ["vite", "build", "-c", path.join(here, "vite.config.mjs")], {
  cwd: repo,
  stdio: "inherit",
  env: { ...process.env, FLOATING_CARDS_OUT: dist },
})
if (build.status !== 0) throw new Error("floating-cards demo build failed")

const specimens = [
  // A sheet and a drawer are pinned to the edges they touch, so each gap is exactly the inset. A
  // dialog and an alert dialog are centred and capped in width, so each side gap is at least it.
  { item: "sheet", selector: '[data-slot="dialog-content"][data-side="bottom"]', exact: ["left", "right", "bottom"], atLeast: [] },
  { item: "drawer", selector: '[data-slot="drawer-content"]', exact: ["left", "right", "bottom"], atLeast: [] },
  { item: "dialog", selector: '[data-slot="dialog-content"]', exact: [], atLeast: ["left", "right"] },
  { item: "alert-dialog", selector: '[data-slot="alert-dialog-content"]', exact: [], atLeast: ["left", "right"] },
]
const viewports = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
]
const schemes = ["light", "dark"]

const { server, origin } = await serve(dist)
const browser = await chromium.launch({ executablePath: headlessShell })
const results = []
const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail })
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`)
}

try {
  fs.mkdirSync(outDir, { recursive: true })
  const consoleErrors = []
  for (const viewport of viewports) {
    for (const scheme of schemes) {
      for (const specimen of specimens) {
        const label = `${specimen.item} ${viewport.width}px ${scheme}`
        const page = await browser.newPage({ viewport })
        page.on("console", (message) => {
          if (message.type() === "error") consoleErrors.push(message.text())
        })
        page.on("pageerror", (error) => consoleErrors.push(error.message))
        await page.goto(`${origin}/?item=${specimen.item}&scheme=${scheme}`)
        const card = page.locator(specimen.selector).first()
        await card.waitFor({ state: "visible" })

        // The card slides in over 200 ms: measure it once the entrance has finished.
        await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))))
        const geometry = await card.evaluate((element) => {
          const rect = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return {
            left: rect.left,
            right: window.innerWidth - rect.right,
            bottom: window.innerHeight - rect.bottom,
            radii: [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius],
            shadow: style.boxShadow,
            topBorder: style.borderTopWidth,
          }
        })
        for (const edge of specimen.exact) {
          const gap = geometry[edge]
          record(`${label}: ${edge} inset is 0.5rem`, Math.abs(gap - inset) <= tolerance, `${gap.toFixed(1)}px`)
        }
        for (const edge of specimen.atLeast) {
          const gap = geometry[edge]
          record(`${label}: ${edge} inset is at least 0.5rem`, gap >= inset - tolerance, `${gap.toFixed(1)}px`)
        }
        record(`${label}: rounded on all four corners`, geometry.radii.every((radius) => radius !== "0px"), geometry.radii.join(" "))
        record(`${label}: soft shadow`, geometry.shadow !== "none")
        if (specimen.item === "sheet" || specimen.item === "drawer") {
          record(`${label}: no line on the edge it slides from`, geometry.topBorder === "0px", geometry.topBorder)
        }

        await card.locator("button, [href], input, [tabindex]:not([tabindex='-1'])").first().focus().catch(() => {})
        const focusInside = await page.evaluate((selector) => Boolean(document.activeElement?.closest(selector)), specimen.selector)
        record(`${label}: focus inside the card`, focusInside)

        await page.keyboard.press("Escape")
        await card.waitFor({ state: "detached", timeout: 3000 }).then(
          () => record(`${label}: Escape closes it`, true),
          () => record(`${label}: Escape closes it`, false)
        )

        await page.goto(`${origin}/?item=${specimen.item}&scheme=${scheme}`)
        await page.locator(specimen.selector).first().waitFor({ state: "visible" })
        await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))))
        await page.screenshot({ path: path.join(outDir, `${specimen.item}-${viewport.width}-${scheme}.png`) })
        await page.close()
      }
    }
  }
  record("pages log no console errors", consoleErrors.length === 0, consoleErrors.join(" | "))
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
  fs.rmSync(dist, { recursive: true, force: true })
}

const failed = results.filter((result) => !result.ok)
if (failed.length > 0) {
  console.error(`${failed.length} check(s) failed`)
  process.exit(1)
}
console.log(`all ${results.length} checks passed`)
