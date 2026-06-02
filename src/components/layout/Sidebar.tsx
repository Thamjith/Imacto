import { SidebarNav } from "./SidebarNav"

interface SidebarProps {
  active: string
  onSelect: (id: string) => void
}

export function Sidebar({ active, onSelect }: SidebarProps) {
  return (
    <aside className="sidebar hidden md:flex" aria-label="Tools">
      <SidebarNav active={active} onSelect={onSelect} />
    </aside>
  )
}
