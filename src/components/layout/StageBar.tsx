import { Badge } from "@/components/ui/badge"

const STEPS = [
  { id: "upload", label: "Upload" },
  { id: "edit", label: "Edit" },
  { id: "export", label: "Export" },
]

function stepState(step: string, current: string): "done" | "active" | "pending" {
  const order = STEPS.map((s) => s.id)
  const idx = order.indexOf(step)
  const cur = order.indexOf(current)
  if (idx < cur) return "done"
  if (idx === cur) return "active"
  return "pending"
}

interface StageBarProps {
  step: string
  filename: string | null
  size: string | null
}

export function StageBar({ step, filename, size }: StageBarProps) {
  return (
    <div className="stagebar">
      <ol className="steps" aria-label="Workflow">
        {STEPS.map((s, i) => {
          const state = stepState(s.id, step)
          return (
            <li key={s.id} className="step-item">
              <div
                className={`step ${state}`}
                aria-current={state === "active" ? "step" : undefined}
              >
                <span className="num" aria-hidden="true">
                  {state === "done" ? (
                    <i className="ti ti-check" style={{ fontSize: 12 }} />
                  ) : (
                    i + 1
                  )}
                </span>
                <span>{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <span className="chev" aria-hidden="true">
                  <i className="ti ti-chevron-right" />
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <div className="stagebar-right">
        {filename ? (
          <>
            <span className="filename">{filename}</span>
            <Badge variant="secondary" className="size-pill font-mono text-[11px] font-normal">
              {size}
            </Badge>
          </>
        ) : (
          <span className="text-xs text-[var(--color-text-tertiary)]">no file</span>
        )}
      </div>
    </div>
  )
}
