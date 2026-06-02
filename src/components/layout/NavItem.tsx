import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface NavItemProps {
  icon: string
  label: string
  active?: boolean
  disabled?: boolean
  onClick?: () => void
  soon?: boolean
  tooltip?: string
}

export function NavItem({ icon, label, active, disabled, onClick, soon, tooltip }: NavItemProps) {
  const button = (
    <button
      type="button"
      className={cn("nav-item", active && "active", disabled && "disabled")}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-current={active ? "page" : undefined}
      aria-label={disabled && tooltip ? `${label} (${tooltip})` : undefined}
      title={disabled && tooltip ? tooltip : undefined}
    >
      <i className={`ti ${icon}`} aria-hidden="true" />
      <span>{label}</span>
      {soon && (
        <Badge
          variant="outline"
          className="soon-pill ml-auto border-[var(--color-warn-border)] bg-[var(--color-warn-bg)] text-[var(--color-warn-fg)]"
        >
          soon
        </Badge>
      )}
    </button>
  )

  if (disabled && tooltip) {
    return (
      <div className="tooltip-wrap">
        {button}
        <div className="tooltip" role="tooltip" aria-hidden="true">
          {tooltip}
        </div>
      </div>
    )
  }

  return button
}
