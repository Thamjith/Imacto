import { useCallback, useState } from "react"
import { Button } from "@/components/ui/button"
import { ChipGroup, type ChipOption } from "@/components/common/ChipGroup"
import { ModelConsentGate } from "@/components/common/ModelConsentGate"
import { PanelSection } from "@/components/common/PanelSection"
import { createClipFromPending } from "@/lib/videoClips"
import { useStudio } from "@/context/StudioContext"
import { clipDuration, formatTime } from "@/lib/timelineGeometry"
import { estimateClipExportKB } from "@/lib/videoExport"
import { FFMPEG_REPO_URL, FFMPEG_SIZE_LABEL } from "@/lib/ffmpegClient"
import { cn } from "@/lib/utils"
import type { VTrimToolState } from "@/constants/tools"
import type { LoadedVideo } from "@/lib/videoUpload"

const ACCURACY_OPTIONS: ChipOption[] = [
  { id: "fast", label: "Fast" },
  { id: "accurate", label: "Accurate" },
]

const FORMAT_OPTIONS = [
  { value: "keep", label: "Keep original" },
  { value: "mp4", label: "MP4" },
  { value: "webm", label: "WebM" },
]

interface VTrimPanelProps {
  state: VTrimToolState
  set: (patch: Partial<VTrimToolState>) => void
  video: LoadedVideo | null
}

export function VTrimPanel({ state, set, video }: VTrimPanelProps) {
  const { ffmpegStatus, downloadFfmpeg, forgetFfmpeg, exportProgress } = useStudio()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState("")
  const [error, setError] = useState<string | null>(null)

  const activeProgressLabel = exportProgress
    ? `Clip ${exportProgress.clipIndex} of ${exportProgress.clipCount} · ${Math.round(exportProgress.ffmpeg.ratio * 100)}%`
    : progressLabel

  const handleDownload = useCallback(async () => {
    setBusy(true)
    setError(null)
    setProgress(0)
    try {
      await downloadFfmpeg((p) => {
        setProgress(p.ratio)
        setProgressLabel(p.label)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load FFmpeg.")
    } finally {
      setBusy(false)
    }
  }, [downloadFfmpeg])

  const canAddClip =
    video &&
    state.pendingIn !== null &&
    state.pendingOut !== null &&
    Math.abs(state.pendingOut - state.pendingIn) >= 0.5

  const addClip = () => {
    if (!video || !canAddClip) return
    const clip = createClipFromPending(state.pendingIn, state.pendingOut, video.duration, state.clips.length)
    if (!clip) return
    set({
      clips: [...state.clips, clip],
      activeClipId: clip.id,
      pendingIn: null,
      pendingOut: null,
    })
  }

  const totalClipDuration = state.clips.reduce((sum, c) => sum + clipDuration(c), 0)
  const estimateKB = video
    ? state.clips.reduce(
        (sum, c) =>
          sum +
          estimateClipExportKB(video.size, clipDuration(c), video.duration, state.accuracy),
        0
      )
    : 0

  if (!ffmpegStatus.consented || !ffmpegStatus.loaded) {
    return (
      <ModelConsentGate
        title="Download FFmpeg engine"
        description="Video trimming runs locally in your browser using FFmpeg compiled to WebAssembly. The engine is downloaded once and cached for future sessions."
        repoUrl={FFMPEG_REPO_URL}
        modelSizeLabel={FFMPEG_SIZE_LABEL}
        busy={busy || ffmpegStatus.loading}
        progress={progress}
        progressLabel={activeProgressLabel || "Loading FFmpeg…"}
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

      <PanelSection label="Clips">
        <div className="vtrim-clip-list">
          {state.clips.length === 0 ? (
            <p className="vtrim-empty-hint">
              Scrub the timeline, set in/out points, then add a clip. Use I and O keyboard shortcuts.
            </p>
          ) : (
            state.clips.map((clip, i) => (
              <button
                key={clip.id}
                type="button"
                onClick={() => set({ activeClipId: clip.id })}
                className={cn(
                  "vtrim-clip-item",
                  state.activeClipId === clip.id && "vtrim-clip-item-active"
                )}
              >
                <span>{clip.label ?? `Clip ${i + 1}`}</span>
                <span className="text-[var(--color-text-tertiary)]">
                  {formatTime(clip.start)} → {formatTime(clip.end)}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="vtrim-clip-actions">
          <Button className="btn-primary w-full" onClick={addClip} disabled={!canAddClip}>
            <i className="ti ti-plus" />
            Add clip
          </Button>
          {state.activeClipId ? (
            <Button
              variant="secondary"
              className="btn-secondary w-full"
              onClick={() => {
                const next = state.clips.filter((c) => c.id !== state.activeClipId)
                set({
                  clips: next,
                  activeClipId: next[0]?.id ?? null,
                })
              }}
            >
              <i className="ti ti-trash" />
              Remove active clip
            </Button>
          ) : null}
        </div>
      </PanelSection>

      <PanelSection label="Export settings">
        <div className="vtrim-setting-block">
          <span className="vtrim-setting-label">Accuracy</span>
          <ChipGroup
            options={ACCURACY_OPTIONS}
            value={state.accuracy}
            onChange={(v) => set({ accuracy: v as VTrimToolState["accuracy"] })}
          />
          <p className="vtrim-setting-hint">
            {state.accuracy === "fast"
              ? "Keyframe-aligned · no re-encode"
              : "Frame-accurate · re-encodes"}
          </p>
        </div>
        <div className="vtrim-setting-block vtrim-setting-block-spaced">
          <span className="vtrim-setting-label">Output format</span>
          <div className="chip-row">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => set({ format: opt.value as VTrimToolState["format"] })}
                className={cn(
                  "chip",
                  state.format === opt.value && "chip-active"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </PanelSection>

      {video && state.clips.length > 0 ? (
        <div className="rp-section vtrim-panel-estimate">
          <div className="estimate-row vtrim-estimate-row">
            <span>
              Original: {video.sizeLabel}{" "}
              <span className="estimate-good">
                → est. ~
                {estimateKB >= 1024 ? `${(estimateKB / 1024).toFixed(1)} MB` : `${estimateKB} KB`}
              </span>
            </span>
            <span className="vtrim-estimate-meta">
              {formatTime(totalClipDuration)} selected ·{" "}
              {state.accuracy === "fast" ? "stream copy" : "re-encode"}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
