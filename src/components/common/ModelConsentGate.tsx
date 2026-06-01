import { type ReactNode } from "react"
import { Button } from "@/components/ui/button"

export interface ModelConsentGateProps {
  title: string
  description: string
  repoUrl: string
  modelSizeLabel: string
  downloadButtonLabel?: string
  busy: boolean
  progress: number
  progressLabel: string
  error: string | null
  onDownload: () => void
  children?: ReactNode
}

export function ModelConsentGate({
  title,
  description,
  repoUrl,
  modelSizeLabel,
  downloadButtonLabel = "Download model",
  busy,
  progress,
  progressLabel,
  error,
  onDownload,
  children,
}: ModelConsentGateProps) {
  const pct = Math.round(progress * 100)

  return (
    <div className="flex flex-col gap-3 px-[14px] py-3">
      <div className="rounded-[var(--border-radius-md)] border border-[var(--color-border-tertiary)] bg-[var(--color-background-secondary)] p-3">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--color-text-primary)]">
          <i className="ti ti-download" />
          <span>{title}</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">{description}</p>
        <ul className="mt-2 flex flex-col gap-1 text-xs text-[var(--color-text-tertiary)]">
          <li className="flex items-center gap-1.5">
            <i className="ti ti-lock" /> Processed 100% locally — privacy preserving
          </li>
          <li className="flex items-center gap-1.5">
            <i className="ti ti-database" /> Cached after first download — no repeat fetch
          </li>
        </ul>
        <a
          className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--color-text-secondary)] underline"
          href={repoUrl}
          target="_blank"
          rel="noreferrer"
        >
          <i className="ti ti-brand-github" /> Technical details &amp; source repository
        </a>
      </div>

      {children}

      {busy ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span>{progressLabel}</span>
            <span>{pct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-background-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--color-text-primary)] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="consent-download-wrap">
          <Button className="btn-primary w-full" onClick={onDownload}>
            <i className="ti ti-download" />
            <span>{downloadButtonLabel}</span>
          </Button>
          <p className="consent-download-info">{modelSizeLabel} · one-time download</p>
        </div>
      )}

      {error ? <p className="text-xs text-[#f87171]">{error}</p> : null}
    </div>
  )
}

export interface ModelReadyCardProps {
  version: string | null
  downloadedAt: number | null
  updateAvailable: boolean
  latestVersion: string | null
  busy: boolean
  progress: number
  progressLabel: string
  checking: boolean
  error: string | null
  onUpdate: () => void
  onCheckUpdates: () => void
  onForget: () => void
}

export function ModelReadyCard({
  version,
  downloadedAt,
  updateAvailable,
  latestVersion,
  busy,
  progress,
  progressLabel,
  checking,
  error,
  onUpdate,
  onCheckUpdates,
  onForget,
}: ModelReadyCardProps) {
  const pct = Math.round(progress * 100)

  return (
    <div className="rounded-[var(--border-radius-md)] border border-[var(--color-border-tertiary)] bg-[var(--color-background-secondary)] p-3 text-xs">
      <div className="flex items-center gap-1.5 text-[var(--color-text-primary)]">
        <i className="ti ti-circle-check text-[var(--color-success)]" />
        <span>Model ready{version ? ` · v${version}` : ""}</span>
      </div>
      {downloadedAt ? (
        <div className="mt-1 text-[var(--color-text-tertiary)]">
          Downloaded {new Date(downloadedAt).toLocaleDateString()} · cached locally
        </div>
      ) : null}

      {updateAvailable ? (
        <div className="mt-2 flex flex-col gap-2 rounded-[var(--border-radius-sm)] border border-[var(--color-border-tertiary)] bg-[var(--color-background-tertiary)] p-2">
          <span className="text-[var(--color-text-secondary)]">New model available · v{latestVersion}</span>
          <Button variant="secondary" size="sm" className="btn-secondary w-full" onClick={onUpdate} disabled={busy}>
            {busy ? `${pct}%` : "Update"}
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="btn-secondary"
            onClick={onCheckUpdates}
            disabled={checking || busy}
          >
            {checking ? "Checking…" : "Check for updates"}
          </Button>
          {!updateAvailable && latestVersion ? (
            <span className="text-[var(--color-text-tertiary)]">Up to date</span>
          ) : null}
        </div>
      )}

      {busy && updateAvailable ? (
        <div className="mt-2 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--color-text-secondary)]">
            <span>{progressLabel}</span>
            <span>{pct}%</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-background-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--color-text-primary)] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      ) : null}

      <button type="button" onClick={onForget} className="mt-2 block text-[var(--color-text-tertiary)] underline">
        Forget model (re-ask consent)
      </button>
      {error ? <p className="mt-2 text-[#f87171]">{error}</p> : null}
    </div>
  )
}
