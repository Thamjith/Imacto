import { useCallback, useState, type ReactNode } from "react"
import { ModelConsentGate } from "@/components/common/ModelConsentGate"
import { useStudio } from "@/context/StudioContext"
import { FFMPEG_REPO_URL, FFMPEG_SIZE_LABEL } from "@/lib/ffmpegClient"

interface FfmpegEngineGateProps {
  description: string
  progressLabel?: string
  children: ReactNode
}

export function FfmpegEngineGate({ description, progressLabel, children }: FfmpegEngineGateProps) {
  const { ffmpegStatus, downloadFfmpeg, forgetFfmpeg } = useStudio()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [loadLabel, setLoadLabel] = useState("")
  const [error, setError] = useState<string | null>(null)

  const handleDownload = useCallback(async () => {
    setBusy(true)
    setError(null)
    setProgress(0)
    try {
      await downloadFfmpeg((p) => {
        setProgress(p.ratio)
        setLoadLabel(p.label)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load FFmpeg.")
    } finally {
      setBusy(false)
    }
  }, [downloadFfmpeg])

  if (!ffmpegStatus.consented || !ffmpegStatus.loaded) {
    return (
      <ModelConsentGate
        title="Download FFmpeg engine"
        description={description}
        repoUrl={FFMPEG_REPO_URL}
        modelSizeLabel={FFMPEG_SIZE_LABEL}
        downloadButtonLabel="Download FFmpeg engine"
        busy={busy || ffmpegStatus.loading}
        progress={progress}
        progressLabel={progressLabel ?? (loadLabel || "Loading FFmpeg…")}
        error={error}
        onDownload={handleDownload}
      />
    )
  }

  return (
    <div className="vtrim-panel">
      <div className="rp-section vtrim-panel-intro">
        <div className="vtrim-ffmpeg-card">
          <div className="flex items-center gap-1.5 text-[var(--color-text-primary)]">
            <i className="ti ti-circle-check text-[var(--color-success)]" />
            <span>FFmpeg ready · cached locally</span>
          </div>
          <button type="button" onClick={forgetFfmpeg} className="vtrim-forget-link">
            Forget engine (re-ask consent)
          </button>
        </div>
      </div>
      {children}
    </div>
  )
}
