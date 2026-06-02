import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { SidebarNav } from "./SidebarNav"

interface MobileNavProps {
  active: string
}

export function MobileNav({ active }: MobileNavProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="mobile-nav-trigger md:hidden"
        aria-expanded={open}
        aria-controls="mobile-nav-sheet"
        aria-label={open ? "Close tools menu" : "Open tools menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <i className={`ti ${open ? "ti-x" : "ti-menu-2"}`} aria-hidden="true" />
      </Button>
      <SheetContent
        id="mobile-nav-sheet"
        side="left"
        showCloseButton={false}
        className="mobile-nav-sheet w-[min(280px,85vw)] gap-0 border-r border-[var(--color-border-tertiary)] bg-[var(--color-background-secondary)] p-0"
      >
        <SheetHeader className="mobile-nav-sheet-header border-b border-[var(--color-border-tertiary)] px-4 py-3">
          <SheetTitle className="text-sm font-medium text-[var(--color-text-primary)]">Tools</SheetTitle>
        </SheetHeader>
        <div className="mobile-nav-sheet-body flex flex-col gap-[18px] overflow-y-auto px-[10px] py-[14px]">
          <SidebarNav
            active={active}
            onSelect={(id) => navigate(`/${id}`)}
            onNavigate={() => setOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
