import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { cn } from "@/lib/utils"
import { RightPanelContent, type RightPanelContentProps } from "./RightPanelContent"

export interface ControlPanelDrawerProps extends Omit<RightPanelContentProps, "onCollapse"> {
  open: boolean
  onOpenChange: (open: boolean) => void
  isDesktop: boolean
}

export function ControlPanelDrawer({
  open,
  onOpenChange,
  isDesktop,
  ...contentProps
}: ControlPanelDrawerProps) {
  const handleCollapse = () => onOpenChange(false)
  const drawerOrigin = isDesktop ? "right" : "bottom"

  return (
    <>
      {!open ? (
        <button
          type="button"
          className={cn(
            "control-panel-expand",
            !isDesktop && "control-panel-expand--bottom"
          )}
          data-drawer-origin={drawerOrigin}
          onClick={() => onOpenChange(true)}
          aria-label="Expand Control Panel"
        >
          <span className="control-panel-expand-label">Expand Control Panel</span>
        </button>
      ) : null}

      {isDesktop && open ? (
        <aside className="rightpanel control-panel-inset" aria-labelledby="rp-title">
          <RightPanelContent {...contentProps} onCollapse={handleCollapse} />
        </aside>
      ) : null}

      {!isDesktop ? (
        <Drawer
          open={open}
          onOpenChange={onOpenChange}
          direction="bottom"
          modal
          dismissible
        >
          <DrawerContent
            showOverlay
            showHandle
            className="control-panel-drawer-content rightpanel border-[var(--color-border-tertiary)] bg-[var(--color-background-primary)] p-0 data-[vaul-drawer-direction=bottom]:max-h-[85dvh]"
          >
            <RightPanelContent {...contentProps} onCollapse={handleCollapse} />
          </DrawerContent>
        </Drawer>
      ) : null}
    </>
  )
}
