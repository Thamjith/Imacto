import { createContext, useContext } from "react"

export const PanelSectionContext = createContext<string | undefined>(undefined)

export function usePanelSectionLabelId() {
  return useContext(PanelSectionContext)
}
