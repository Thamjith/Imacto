import { useEffect, useState } from "react"

const DESKTOP_QUERY = "(min-width: 768px)"

function getDefaultOpen(): boolean {
  if (typeof window === "undefined") return false
  return window.matchMedia(DESKTOP_QUERY).matches
}

/** Panel open by default on desktop; closed on mobile. Resets when crossing the breakpoint. */
export function useControlPanelOpen(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(getDefaultOpen)

  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_QUERY)
    const onBreakpointChange = (event: MediaQueryListEvent) => {
      setOpen(event.matches)
    }
    mql.addEventListener("change", onBreakpointChange)
    return () => mql.removeEventListener("change", onBreakpointChange)
  }, [])

  return [open, setOpen]
}
