import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { BookOpenIcon, HomeIcon, InboxIcon, SearchIcon } from "lucide-react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AppShell, type ShellSection } from "../registry/base-nova/blocks/app-shell"
import { installUiSdkStubs } from "./setup/ui-sdk"

installUiSdkStubs()

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(window, "matchMedia")
})

const section = (id: string, label: string, icon: React.ReactNode): ShellSection => ({
  id,
  label,
  href: `/${id}`,
  icon,
})

const four: ShellSection[] = [
  section("home", "Home", <HomeIcon />),
  section("inbox", "Inbox", <InboxIcon />),
  section("search", "Search", <SearchIcon />),
  section("library", "Library", <BookOpenIcon />),
]

const apps = [
  { id: "shell", name: "Shell", href: "https://myargus.cc/", description: "Launcher", icon: <HomeIcon /> },
  { id: "reader", name: "Reader", href: "https://myargus.cc/reader/" },
]

const openSwitcher = () => fireEvent.click(screen.getByRole("button", { name: /Reader/ }))

describe("AppShell: switch app menu", () => {
  it("stays on a page with the tab bar by default, as before", () => {
    render(<AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home">x</AppShell>)

    expect(screen.getByRole("button", { name: /Reader/ })).toBeTruthy()
  })

  it("is hidden on a page with the tab bar when switchAppMenu is without-tab-bar", () => {
    const { container } = render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" switchAppMenu="without-tab-bar">
        x
      </AppShell>
    )

    expect(screen.queryByRole("button", { name: /Reader/ })).toBeNull()
    expect(container.querySelector("[data-slot=app-switcher-name]")!.textContent).toBe("Reader")
  })

  it("stays on a sub page, a page with a back link, even with the tab bar", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" back={{ href: "/home" }} switchAppMenu="without-tab-bar">
        x
      </AppShell>
    )

    expect(screen.getByRole("button", { name: /Reader/ })).toBeTruthy()
  })

  it("stays in an app that has no tab bar, with one section", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={[four[0]!]} switchAppMenu="without-tab-bar">
        x
      </AppShell>
    )

    expect(screen.getByRole("button", { name: /Reader/ })).toBeTruthy()
  })
})

describe("AppSwitcher: names only", () => {
  it("shows each app's icon and description by default", () => {
    render(<AppShell appName="Reader" apps={apps} currentAppId="reader" sections={[four[0]!]}>x</AppShell>)
    openSwitcher()

    const dialog = screen.getByRole("dialog")
    expect(within(dialog).getByText("Launcher")).toBeTruthy()
    expect(dialog.querySelector("[data-slot=app-switcher-list] svg")).not.toBeNull()
  })

  it("lists app names only when switchAppNamesOnly is set", () => {
    render(<AppShell appName="Reader" apps={apps} currentAppId="reader" sections={[four[0]!]} switchAppNamesOnly>x</AppShell>)
    openSwitcher()

    const dialog = screen.getByRole("dialog")
    expect(within(dialog).queryByText("Launcher")).toBeNull()
    expect(dialog.querySelector("[data-slot=app-switcher-list] .size-8")).toBeNull()
    expect(within(dialog).getByRole("link", { name: "Shell" })).toBeTruthy()
  })
})

describe("AppShell: colour mode", () => {
  it("sits in the More sheet with a tab bar when colourModeInMore is set", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" mode="system" onModeChange={vi.fn()} colourModeInMore>
        x
      </AppShell>
    )

    fireEvent.click(screen.getByRole("button", { name: "More" }))
    expect(within(screen.getByRole("dialog")).getByRole("group", { name: "Colour mode" })).toBeTruthy()
  })

  it("leaves the switcher without the colour mode when colourModeInMore is set", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" mode="system" onModeChange={vi.fn()} colourModeInMore>
        x
      </AppShell>
    )
    openSwitcher()

    expect(within(screen.getByRole("dialog")).queryByRole("group", { name: "Colour mode" })).toBeNull()
  })

  it("moves to More when the switcher is hidden, so it is never unreachable", () => {
    const onModeChange = vi.fn()
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" mode="dark" onModeChange={onModeChange} switchAppMenu="without-tab-bar">
        x
      </AppShell>
    )

    fireEvent.click(screen.getByRole("button", { name: "More" }))
    const group = within(screen.getByRole("dialog")).getByRole("group", { name: "Colour mode" })
    fireEvent.click(within(group).getByRole("button", { name: "Light" }))

    expect(onModeChange).toHaveBeenCalledWith("light")
  })

  it("stays in the switcher with a tab bar by default, as before", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" mode="system" onModeChange={vi.fn()}>
        x
      </AppShell>
    )
    openSwitcher()

    expect(within(screen.getByRole("dialog")).getByRole("group", { name: "Colour mode" })).toBeTruthy()
  })

  it("stays in the switcher with no tab bar, whatever colourModeInMore says", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={[four[0]!]} mode="system" onModeChange={vi.fn()} colourModeInMore>
        x
      </AppShell>
    )
    openSwitcher()

    expect(within(screen.getByRole("dialog")).getByRole("group", { name: "Colour mode" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "More" })).toBeNull()
  })
})

describe("AppShell: profile slot", () => {
  it("is absent by default", () => {
    render(<AppShell appName="Reader" sections={four}>x</AppShell>)

    expect(screen.queryByRole("link", { name: /Account/ })).toBeNull()
  })

  it("links the initials to the profile address, with a 44px target", () => {
    render(<AppShell appName="Reader" sections={four} profile={{ label: "Account: Dean", href: "/account", initials: "DS" }}>x</AppShell>)

    const link = screen.getByRole("link", { name: "Account: Dean" })
    expect(link.getAttribute("href")).toBe("/account")
    expect(link.textContent).toBe("DS")
    expect(link.className).toContain("min-h-11")
    expect(link.className).toContain("min-w-11")
  })

  it("shows the picture when there is one, and no initials", () => {
    const { container } = render(
      <AppShell appName="Reader" sections={four} profile={{ label: "Account", href: "/account", image: "/me.png", initials: "DS" }}>
        x
      </AppShell>
    )

    const image = container.querySelector<HTMLImageElement>("[data-slot=app-shell-header] img")!
    expect(image.getAttribute("src")).toBe("/me.png")
    expect(screen.getByRole("link", { name: "Account" }).textContent).toBe("")
  })
})

describe("AppShell: title as the menu", () => {
  it("opens the switcher from the page title, shown with a chevron", () => {
    const { container } = render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={[four[0]!]} pageTitle="Library" titleMenu>x</AppShell>
    )

    const heading = screen.getByRole("heading", { level: 1 })
    const trigger = within(heading).getByRole("button", { name: "Library" })
    expect(trigger.querySelector("[data-slot=app-switcher-chevron]")).not.toBeNull()
    expect(container.querySelectorAll("h1")).toHaveLength(1)
  })

  it("stays a plain title when titleMenu is off", () => {
    render(<AppShell appName="Reader" apps={apps} currentAppId="reader" sections={[four[0]!]} pageTitle="Library">x</AppShell>)

    expect(screen.getByRole("heading", { level: 1 }).querySelector("button")).toBeNull()
  })

  it("is no menu on a page with the tab bar when the switcher is hidden there", () => {
    render(
      <AppShell appName="Reader" apps={apps} currentAppId="reader" sections={four} activeSectionId="home" pageTitle="Library" titleMenu switchAppMenu="without-tab-bar">
        x
      </AppShell>
    )

    expect(screen.getByRole("heading", { level: 1 }).querySelector("button")).toBeNull()
  })
})

describe("AppShell: no large heading on tab pages", () => {
  it("shows the tab's label as the phone heading and marks the page", () => {
    const { container } = render(
      <AppShell appName="Reader" sections={four} activeSectionId="inbox" hideTabPageHeadings>
        x
      </AppShell>
    )

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Inbox")
    expect(container.querySelector("[data-slot=app-shell]")!.getAttribute("data-tab-page")).toBe("")
    expect(container.querySelector("[data-slot=app-shell]")!.className).toContain("max-sm:[&_[data-slot=page-header-title]]:hidden")
  })

  it("is off by default, so the page's own heading stays", () => {
    const { container } = render(<AppShell appName="Reader" sections={four} activeSectionId="inbox">x</AppShell>)

    expect(container.querySelector("[data-slot=app-shell]")!.getAttribute("data-tab-page")).toBeNull()
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull()
  })

  it("does not apply to a sub page that is not in the tab bar", () => {
    const { container } = render(
      <AppShell appName="Reader" sections={four} activeSectionId={undefined} hideTabPageHeadings>
        x
      </AppShell>
    )

    expect(container.querySelector("[data-slot=app-shell]")!.getAttribute("data-tab-page")).toBeNull()
  })
})

describe("AppShell: round primary action", () => {
  const add = <button type="button">Add</button>

  it("floats at the bottom right with the label it was given as its accessible name", () => {
    const { container } = render(
      <AppShell appName="Reader" sections={four} primaryAction={add} primaryActionRound primaryActionLabel="Add item">
        x
      </AppShell>
    )

    const floating = container.querySelector<HTMLElement>("[data-slot=app-shell-round-action]")!
    expect(floating.className).toContain("right-[max(1.3rem,env(safe-area-inset-right))]")
    expect(floating.className).toContain("min-h-14")
    expect(screen.getByRole("button", { name: "Add item" })).toBeTruthy()
    expect(container.querySelector("[data-slot=app-shell-header]")!.contains(floating)).toBe(false)
  })

  it("keeps a name the node already has", () => {
    render(
      <AppShell appName="Reader" sections={four} primaryAction={<button type="button" aria-label="New note">+</button>} primaryActionRound primaryActionLabel="Add item">
        x
      </AppShell>
    )

    expect(screen.getByRole("button", { name: "New note" })).toBeTruthy()
  })

  it("is absent by default: the action stays in the header", () => {
    const { container } = render(<AppShell appName="Reader" sections={four} primaryAction={add}>x</AppShell>)

    expect(container.querySelector("[data-slot=app-shell-round-action]")).toBeNull()
    expect(container.querySelector("[data-slot=app-shell-header]")!.textContent).toContain("Add")
  })
})
