import { useId, type ReactNode } from "react"
import { PanelSectionContext } from "./panelSectionContext"

interface PanelSectionProps {
  label: ReactNode
  children: ReactNode
}

export function PanelSection({ label, children }: PanelSectionProps) {
  const labelId = useId()

  return (
    <PanelSectionContext.Provider value={labelId}>
      <section className="rp-section" aria-labelledby={labelId}>
        <div className="rp-label" id={labelId}>
          {label}
        </div>
        {children}
      </section>
    </PanelSectionContext.Provider>
  )
}
