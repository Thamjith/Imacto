import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ChipGroup, type ChipOption } from "@/components/common/ChipGroup"
import { ColorSwatches } from "@/components/common/ColorSwatches"
import { FormatSelect } from "@/components/common/FormatSelect"
import { ModelConsentGate, ModelReadyCard } from "@/components/common/ModelConsentGate"
import { PanelSection } from "@/components/common/PanelSection"
import { SliderField } from "@/components/common/SliderField"
import { useStudio } from "@/context/StudioContext"
import { cn } from "@/lib/utils"
import {
  MODEL_OPTIONS,
  MODEL_REPO_URL,
  fetchLatestModelVersion,
  modelSize,
  type ModelVariant,
} from "@/lib/backgroundRemoval"
import { isNewerVersion } from "@/lib/mlModelStore"
import { type BgRemoveToolState, type BrushMode } from "@/constants/tools"

const FORMAT_OPTIONS = [
  { value: "png", label: "PNG (recommended)" },
  { value: "webp", label: "WebP" },
]

function isNewer(latest: string | null, current: string | null): boolean {
  return isNewerVersion(latest, current)
}

interface ModelChooserProps {
  selected: ModelVariant
  onChoose: (id: ModelVariant) => void
  disabled?: boolean
}

function ModelChooser({ selected, onChoose, disabled }: ModelChooserProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {MODEL_OPTIONS.map((m) => (
        <button
          key={m.id}
          type="button"
          disabled={disabled}
          onClick={() => onChoose(m.id)}
          className={cn(
            "flex items-center justify-between gap-2 rounded-[var(--border-radius-md)] border px-2.5 py-2 text-left disabled:opacity-50",
            selected === m.id
              ? "border-[var(--color-text-primary)] bg-[var(--color-background-secondary)]"
              : "border-[var(--color-border-tertiary)]"
          )}
        >
          <span className="flex flex-col">
            <span className="text-xs text-[var(--color-text-primary)]">{m.label}</span>
            <span className="text-[10px] leading-tight text-[var(--color-text-tertiary)]">{m.hint}</span>
          </span>
          <span className="shrink-0 text-[11px] text-[var(--color-text-secondary)]">{m.size}</span>
        </button>
      ))}
    </div>
  )
}

const EXTERNAL_NOTE =
  "Only these IS-Net variants are supported by the on-device engine. Arbitrary external ONNX models (e.g. from the onnx/models zoo) use different inputs/outputs and aren't compatible."

const BRUSH_MODES: ChipOption[] = [
  { id: "off", label: "Off" },
  { id: "erase", label: "Erase" },
  { id: "restore", label: "Restore" },
]

type Phase = "idle" | "downloading" | "checking"

interface BgRemovePanelProps {
  state: BgRemoveToolState
  set: (patch: Partial<BgRemoveToolState>) => void
}

export function BgRemovePanel({ state, set }: BgRemovePanelProps) {
  const { bgModel, downloadBgModel, forgetBgModel, bgBrush, bgPreview, runBgPreview, image } = useStudio()
  const [latest, setLatest] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    if (bgModel.downloaded) {
      fetchLatestModelVersion().then((v) => {
        if (active) setLatest(v)
      })
    }
    return () => {
      active = false
    }
  }, [bgModel.downloaded])

  const download = async (version: string | null, variant: ModelVariant) => {
    setError(null)
    setPhase("downloading")
    setProgress(0)
    setProgressLabel("Starting…")
    try {
      await downloadBgModel(version, variant, (p) => {
        setProgress(p.ratio)
        setProgressLabel(p.label)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed. Check your connection and try again.")
    } finally {
      setPhase("idle")
    }
  }

  // Initial install uses the version bundled with the library (always compatible).
  const installModel = () => download(null, state.model)
  // Explicit opt-in to a newer published library version.
  const updateModel = () => download(latest, state.model)
  // Switch the active model variant (re-downloads that variant if needed).
  const switchVariant = (variant: ModelVariant) => {
    set({ model: variant })
    if (variant !== bgModel.variant) download(bgModel.version, variant)
  }

  const pct = Math.round(progress * 100)
  const updateAvailable = bgModel.downloaded && isNewer(latest, bgModel.version)
  const busy = phase === "downloading"
  const processing = bgPreview?.status === "processing"
  const hasResult = bgPreview?.status === "ready"
  const runLabel = processing ? "Removing background…" : hasResult ? "Re-run removal" : "Remove background"

  if (!bgModel.downloaded) {
    return (
      <ModelConsentGate
        title="On-device model required"
        description="Background removal runs a neural segmentation model (IS-Net) entirely in your browser via ONNX Runtime + WebAssembly. Your images are never uploaded — only the model weights are downloaded (once) and cached locally for future use."
        repoUrl={MODEL_REPO_URL}
        modelSizeLabel={modelSize(state.model)}
        downloadButtonLabel="Download model"
        busy={busy}
        progress={progress}
        progressLabel={progressLabel}
        error={error}
        onDownload={installModel}
      >
        <div>
          <div className="mb-2 text-[11px] uppercase tracking-wider text-[var(--color-text-tertiary)]">
            Model quality
          </div>
          <ModelChooser selected={state.model} onChoose={(m) => set({ model: m })} disabled={busy} />
          <p className="mt-2 text-[10px] leading-tight text-[var(--color-text-tertiary)]">{EXTERNAL_NOTE}</p>
        </div>
      </ModelConsentGate>
    )
  }

  return (
    <>
      <PanelSection label="background removal">
        <Button
          className="btn-primary w-full"
          onClick={() => runBgPreview()}
          disabled={!image || processing || busy}
        >
          {processing ? <i className="ti ti-loader-2 spin" /> : <i className="ti ti-wand" />}
          {runLabel}
        </Button>
        <p className="mt-2 text-[10px] leading-tight text-[var(--color-text-tertiary)]">
          {hasResult
            ? "Runs on the active model. Re-run after switching model quality to update the result."
            : "Runs the on-device model on the current image. Required before manual refine."}
        </p>
        {bgPreview?.status === "error" ? (
          <p className="mt-1 text-[10px] text-[#f87171]">Removal failed. Try again.</p>
        ) : null}
      </PanelSection>
      <PanelSection label="replace with">
        <ColorSwatches value={state.bg} onChange={(bg) => set({ bg })} />
      </PanelSection>
      <PanelSection label="output format">
        <FormatSelect value={state.format} onChange={(format) => set({ format })} options={FORMAT_OPTIONS} />
      </PanelSection>
      <PanelSection label="model quality">
        <ModelChooser selected={state.model} onChoose={switchVariant} disabled={busy} />
        {busy ? (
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
        <p className="mt-2 text-[10px] leading-tight text-[var(--color-text-tertiary)]">{EXTERNAL_NOTE}</p>
      </PanelSection>
      <PanelSection label="manual refine">
        {bgBrush?.ready ? (
          <ChipGroup
            options={BRUSH_MODES}
            value={state.brushMode}
            onChange={(brushMode) => set({ brushMode: brushMode as BrushMode })}
          />
        ) : (
          <p className="text-[11px] text-[var(--color-text-tertiary)]">
            Run “Remove background” first to enable brushing.
          </p>
        )}
        {bgBrush?.ready && state.brushMode !== "off" ? (
          <div className="mt-3 flex flex-col gap-3">
            <SliderField
              label="Brush size"
              value={state.brushSize}
              onChange={(brushSize) => set({ brushSize })}
              min={4}
              max={120}
              unit="px"
            />
            <Button
              variant="secondary"
              size="sm"
              className="btn-secondary w-full"
              onClick={() => bgBrush?.reset()}
              disabled={!bgBrush?.canUndo}
            >
              <i className="ti ti-restore" /> Reset to model output
            </Button>
          </div>
        ) : null}
        <p className="mt-2 text-[10px] leading-tight text-[var(--color-text-tertiary)]">
          Erase removes more of the subject; Restore paints original pixels back. Undo/redo is in the
          bottom-right bar.
        </p>
      </PanelSection>
      <PanelSection label="model">
        <ModelReadyCard
          version={bgModel.version}
          downloadedAt={bgModel.downloadedAt}
          updateAvailable={updateAvailable}
          latestVersion={latest}
          busy={busy}
          progress={progress}
          progressLabel={progressLabel}
          checking={phase === "checking"}
          error={error}
          onUpdate={updateModel}
          onCheckUpdates={async () => {
            setPhase("checking")
            setLatest(await fetchLatestModelVersion())
            setPhase("idle")
          }}
          onForget={forgetBgModel}
        />
      </PanelSection>
    </>
  )
}
