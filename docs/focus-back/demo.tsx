import * as React from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import { FocusBack } from "@/components/focus-back"

const article = (
  <div className="frame-body">
    <h1 className="text-2xl font-semibold">A detail page</h1>
    {Array.from({ length: 12 }, (_, index) => (
      <p key={index}>
        Paragraph {index + 1}. The control stays where it is while the page scrolls, in the top-left corner, clear of the
        safe area and the display curve.
      </p>
    ))}
  </div>
)

type Viewport = "390" | "1280"
type Scheme = "light" | "dark"

const panels: { viewport: Viewport; scheme: Scheme }[] = [
  { viewport: "390", scheme: "light" },
  { viewport: "390", scheme: "dark" },
  { viewport: "1280", scheme: "light" },
  { viewport: "1280", scheme: "dark" },
]

function Panel({ viewport, scheme }: { viewport: Viewport; scheme: Scheme }) {
  return (
    <section
      aria-label={`${viewport}px, ${scheme}`}
      className={[scheme === "dark" ? "dark dark-panel" : "dark-panel", viewport === "1280" ? "wide" : ""].join(" ")}
    >
      <p className="text-sm">
        {viewport}px, {scheme}
      </p>
      <div className={`frame frame-${viewport}`} data-viewport={viewport} data-scheme={scheme}>
        <FocusBack href="#inbox" label="Back to Inbox" />
        {article}
      </div>
    </section>
  )
}

function Demo() {
  return (
    <main>
      {panels.map((panel) => (
        <Panel key={`${panel.viewport}-${panel.scheme}`} viewport={panel.viewport} scheme={panel.scheme} />
      ))}
    </main>
  )
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Demo />
  </React.StrictMode>
)
