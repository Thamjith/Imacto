import { ENABLED_VIDEO_TOOL_IDS, IMAGE_TOOLS, VIDEO_TOOLS, type VideoSidebarId } from "@/constants/tools"
import { NavItem } from "./NavItem"

interface SidebarProps {
  active: string
  onSelect: (id: string) => void
}

export function Sidebar({ active, onSelect }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="nav-group">
        <div className="nav-label">image tools</div>
        {IMAGE_TOOLS.map((t) => (
          <NavItem
            key={t.id}
            icon={t.icon}
            label={t.label}
            active={active === t.id}
            onClick={() => onSelect(t.id)}
            disabled={t.soon}
            soon={t.soon}
            tooltip={t.soon ? "Coming soon" : undefined}
          />
        ))}
      </div>
      <div className="nav-group">
        <div className="nav-label">video tools</div>
        {VIDEO_TOOLS.map((t) => {
          const enabled = ENABLED_VIDEO_TOOL_IDS.includes(t.id as VideoSidebarId)
          return (
            <NavItem
              key={t.id}
              icon={t.icon}
              label={t.label}
              active={active === t.id}
              onClick={enabled ? () => onSelect(t.id) : undefined}
              disabled={!enabled}
              soon={!enabled}
              tooltip={enabled ? undefined : "Video processing in development"}
            />
          )
        })}
      </div>
    </aside>
  )
}
