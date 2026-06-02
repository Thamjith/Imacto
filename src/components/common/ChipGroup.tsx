import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { usePanelSectionLabelId } from "./panelSectionContext"

export type ChipOption = string | { id: string; label: string }

interface ChipGroupProps {
  options: ChipOption[]
  value: string
  onChange: (id: string) => void
  className?: string
  /** Overrides the section label for the radiogroup name */
  ariaLabel?: string
}

export function ChipGroup({ options, value, onChange, className, ariaLabel }: ChipGroupProps) {
  const sectionLabelId = usePanelSectionLabelId()

  return (
    <div
      className={cn("chip-row", className)}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : sectionLabelId}
    >
      {options.map((option) => {
        const id = typeof option === "string" ? option : option.id
        const label = typeof option === "string" ? option : option.label
        const active = value === id
        return (
          <Button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            variant={active ? "secondary" : "outline"}
            size="sm"
            className={cn("chip h-[26px] px-2.5 text-xs", active && "chip-active")}
            onClick={() => onChange(id)}
          >
            {label}
          </Button>
        )
      })}
    </div>
  )
}
