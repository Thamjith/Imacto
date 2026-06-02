import { ENABLED_VIDEO_TOOL_IDS, IMAGE_TOOLS, VIDEO_TOOLS, type VideoSidebarId } from "@/constants/tools"
import { NavItem } from "./NavItem"

interface SidebarNavProps {
  active: string
  onSelect: (id: string) => void
  onNavigate?: () => void
}

export function SidebarNav({ active, onSelect, onNavigate }: SidebarNavProps) {
  const handleSelect = (id: string) => {
    onSelect(id)
    onNavigate?.()
  }

  return (
    <>
      <nav className="nav-group" aria-label="Image tools">
        <div className="nav-label" id="nav-label-image">
          image tools
        </div>
        {IMAGE_TOOLS.map((t) => (
          <NavItem
            key={t.id}
            icon={t.icon}
            label={t.label}
            active={active === t.id}
            onClick={() => handleSelect(t.id)}
            disabled={t.soon}
            soon={t.soon}
            tooltip={t.soon ? "Coming soon" : undefined}
          />
        ))}
      </nav>
      <nav className="nav-group" aria-label="Video tools">
        <div className="nav-label" id="nav-label-video">
          video tools
        </div>
        {VIDEO_TOOLS.map((t) => {
          const enabled = ENABLED_VIDEO_TOOL_IDS.includes(t.id as VideoSidebarId)
          return (
            <NavItem
              key={t.id}
              icon={t.icon}
              label={t.label}
              active={active === t.id}
              onClick={enabled ? () => handleSelect(t.id) : undefined}
              disabled={!enabled}
              soon={!enabled}
              tooltip={enabled ? undefined : "Video processing in development"}
            />
          )
        })}
      </nav>
    </>
  )
}
