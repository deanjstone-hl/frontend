import * as React from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

// One specimen per load: the smoke check picks it with ?item= and the scheme with ?scheme=, then
// opens it at the viewport it sets. The item starts open, so the page behind it is what the card
// floats over.
const params = new URLSearchParams(window.location.search)
const item = params.get("item") ?? "sheet"
if (params.get("scheme") === "dark") document.documentElement.classList.add("dark")

const behind = (
  <div className="page-behind">
    <h1 className="text-2xl font-semibold">Inbox</h1>
    <p>The page behind the card. The card floats 0.5rem in from each screen edge, the same inset as the top bar.</p>
    <p>Rows keep their place under the scrim.</p>
  </div>
)

function Specimen() {
  const [open, setOpen] = React.useState(true)

  if (item === "dialog") {
    return (
      <>
        {behind}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename folder</DialogTitle>
              <DialogDescription>A dialog is a centred floating card.</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </>
    )
  }

  if (item === "alert-dialog") {
    return (
      <>
        {behind}
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this note?</AlertDialogTitle>
              <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    )
  }

  if (item === "drawer") {
    return (
      <>
        {behind}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Share</DrawerTitle>
              <DrawerDescription>A drawer you swipe down, floating like the rest.</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      </>
    )
  }

  return (
    <>
      {behind}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
            <SheetDescription>The rest of this app&apos;s sections.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  )
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Specimen />
  </React.StrictMode>
)
