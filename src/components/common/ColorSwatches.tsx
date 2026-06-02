import { type CSSProperties } from "react"
import { cn } from "@/lib/utils"
import { usePanelSectionLabelId } from "./panelSectionContext"

export interface Swatch {
  id: string
  checker?: boolean
  style?: CSSProperties
}

const SWATCHES: Swatch[] = [
  { id: "transparent", checker: true },
  { id: "white", style: { background: "#fff" } },
  { id: "black", style: { background: "#000" } },
  { id: "blur", style: { background: "linear-gradient(135deg,#5a6cf5,#22b5a8)" } },
]

const SWATCH_LABELS: Record<string, string> = {
  transparent: "Transparent",
  white: "White",
  black: "Black",
  blur: "Blurred gradient",
}

interface ColorSwatchesProps {
  value: string
  onChange: (id: string) => void
  options?: Swatch[]
  /** Overrides the section label for the radiogroup name */
  ariaLabel?: string
}

export function ColorSwatches({ value, onChange, options = SWATCHES, ariaLabel }: ColorSwatchesProps) {
  const sectionLabelId = usePanelSectionLabelId()

  return (
    <div
      className="swatch-row"
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : sectionLabelId}
    >
      {options.map((swatch) => (
        <button
          key={swatch.id}
          type="button"
          role="radio"
          aria-checked={value === swatch.id}
          className={cn(
            "swatch",
            swatch.checker && "checker",
            value === swatch.id && "active"
          )}
          style={swatch.style}
          onClick={() => onChange(swatch.id)}
          aria-label={SWATCH_LABELS[swatch.id] ?? swatch.id}
        />
      ))}
    </div>
  )
}
