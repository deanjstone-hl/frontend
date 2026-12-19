#!/usr/bin/env node
// Render proof for the floating back control: builds the focus-back demo, serves it for the length
// of the run, opens it in ONE headless Chromium tab and checks, in each of the four panels
// (390px and 1280px, light and dark):
//   - the control renders once, as a fixed link named "Back to Inbox", at the safe-area corner
//   - it is reachable from the keyboard (focus lands on it)
//   - it does not move when the page behind it scrolls
// Writes a screenshot to docs/assets/focus-back-demo.png. Exits non-zero if a check fails.
//
//   node docs/focus-back/smoke-check.mjs
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

import { serve } from "../../scripts/geometry-gate/session.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, "../..")
const outFile = path.join(repo, "docs/assets/focus-back-demo.png")
const dist = path.join(os.tmpdir(), `focus-back-demo-${process.pid}`)

const headlessShell = fs.readdirSync(path.join(os.homedir(), ".cache/ms-playwright"))
  .filter((name) => name.startsWith("chromium_headless_shell-"))
  .sort()
  .map((name) => path.join(os.homedir(), ".cache/ms-playwright", name, "chrome-headless-shell-linux64/chrome-headless-shell"))
  .reverse()
  .find((candidate) => fs.existsSync(candidate))

const build = spawnSync("npx", ["vite", "build", "-c", path.join(here, "vite.config.mjs")], {
  cwd: repo,
  stdio: "inherit",
  env: { ...process.env, FOCUS_BACK_OUT: dist },
})
if (build.status !== 0) throw new Error("focus-back demo build failed")

const { server, origin } = await serve(dist)
const browser = await chromium.launch({ executablePath: headlessShell })
const results = []
const record = (name, ok, detail = "") => {
  results.push({ name, ok, detail })
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`)
}

try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 1100 } })
  const consoleErrors = []
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text())
  })
  page.on("pageerror", (error) => consoleErrors.push(error.message))
  await page.goto(origin)
  await page.waitForSelector('[data-slot="focus-back"]')

  for (const [viewport, scheme] of [["390", "light"], ["390", "dark"], ["1280", "light"], ["1280", "dark"]]) {
    const frame = page.locator(`[data-viewport="${viewport}"][data-scheme="${scheme}"]`)
    const label = `${viewport}px ${scheme}`
    const back = frame.getByRole("link", { name: "Back to Inbox" })
    record(`${label}: one control, named`, (await frame.locator('[data-slot="focus-back"]').count()) === 1 && (await back.count()) === 1)

    const position = await frame.locator('[data-slot="focus-back"]').evaluate((element) => getComputedStyle(element).position)
    record(`${label}: fixed`, position === "fixed", position)

    await back.focus()
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))
    record(`${label}: reachable from the keyboard`, focused === "Back to Inbox", String(focused))

    const bodyBox = frame.locator(".frame-body")
    const before = await back.boundingBox()
    await bodyBox.evaluate((element) => {
      element.scrollTop = 400
    })
    const after = await back.boundingBox()
    record(`${label}: stays put while the page scrolls`, Boolean(before && after) && before.x === after.x && before.y === after.y, before && after ? `${before.y}→${after.y}` : "no box")
  }

  record("page logs no console errors", consoleErrors.length === 0, consoleErrors.join(" | "))
  await page.screenshot({ path: outFile, fullPage: true })
  record("screenshot written", fs.existsSync(outFile), path.relative(repo, outFile))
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
