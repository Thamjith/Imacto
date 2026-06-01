import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ChipGroup, type ChipOption } from "@/components/common/ChipGroup"
import { FormatSelect } from "@/components/common/FormatSelect"
import { ModelConsentGate, ModelReadyCard } from "@/components/common/ModelConsentGate"
import { PanelSection } from "@/components/common/PanelSection"
import { SliderField } from "@/components/common/SliderField"
import { useStudio } from "@/context/StudioContext"
import {
  MODEL_REPO_URL,
  MODEL_SIZE_LABEL,
  fetchLatestModelVersion,
} from "@/lib/watermarkRemoval"
import { isNewerVersion } from "@/lib/mlModelStore"
import { type MaskBrushMode, type WatermarkToolState } from "@/constants/tools"

const FORMAT_OPTIONS = [
  { value: "png", label: "PNG (recommended)" },
  { value: "webp", label: "WebP" },
]

const BRUSH_MODES: ChipOption[] = [
  { id: "paint", label: "Mark" },
  { id: "erase", label: "Unmark" },
]

type Phase = "idle" | "downloading" | "checking"

interface WatermarkPanelProps {
  state: WatermarkToolState
  set: (patch: Partial<WatermarkToolState>) => void
}

export function WatermarkPanel({ state, set }: WatermarkPanelProps) {
  const { wmModel, downloadWmModel, forgetWmModel, wmMask, wmPreview, wmPreviewValid, runWmPreview, image } = useStudio()
  const [latest, setLatest] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    if (wmModel.downloaded) {
      fetchLatestModelVersion().then((v) => {
        if (active) setLatest(v)
      })
    }
    return () => {
      active = false
    }
  }, [wmModel.downloaded])

  const download = async () => {
    setError(null)
    setPhase("downloading")
    setProgress(0)
    setProgressLabel("Starting…")
    try {
      await downloadWmModel((p) => {
        setProgress(p.ratio)
        setProgressLabel(p.label)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed. Check your connection and try again.")
    } finally {
      setPhase("idle")
    }
  }

  const busy = phase === "downloading"
  const processing = wmPreview?.status === "processing"
  const hasResult = wmPreviewValid
  const staleResult = wmPreview?.status === "ready" && !wmPreviewValid
  const runLabel = processing ? "Removing watermark…" : hasResult ? "Re-run removal" : "Remove watermark"
  const updateAvailable = wmModel.downloaded && isNewerVersion(latest, wmModel.version)

  if (!wmModel.downloaded) {
    return (
      <ModelConsentGate
        title="On-device model required"
        description="Watermark removal runs the LaMa inpainting model entirely in your browser via ONNX Runtime + WebAssembly. Paint over the watermark, then the model fills in the masked area. Your images are never uploaded — only the model weights are downloaded (once) and cached locally."
        repoUrl={MODEL_REPO_URL}
        modelSizeLabel={MODEL_SIZE_LABEL}
        downloadButtonLabel="Download model"
        busy={busy}
        progress={progress}
        progressLabel={progressLabel}
        error={error}
        onDownload={download}
      />
    )
  }

  return (
    <>
      <PanelSection label="mark watermark">
        <p className="text-[11px] leading-relaxed text-[var(--color-text-tertiary)]">
          Mark brushes over the watermark — the red overlay shows what will be removed. Unmark
          removes parts of the mask if you marked too much.
        </p>
        <div className="mt-3">
          <ChipGroup
            options={BRUSH_MODES}
            value={state.brushMode}
            onChange={(brushMode) => set({ brushMode: brushMode as MaskBrushMode })}
          />
        </div>
        <p className="mt-2 text-[10px] leading-tight text-[var(--color-text-tertiary)]">
          {state.brushMode === "paint"
            ? "Mark — add to the removal area."
            : "Unmark — subtract from the removal area."}
        </p>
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
            onClick={() => wmMask?.clearMask()}
            disabled={!wmMask?.hasMask}
          >
            <i className="ti ti-eraser" /> Clear mask
          </Button>
        </div>
      </PanelSection>
      <PanelSection label="watermark removal">
        <Button
          className="btn-primary w-full"
          onClick={() => runWmPreview()}
          disabled={!image || !wmMask?.hasMask || processing || busy}
        >
          {processing ? <i className="ti ti-loader-2 spin" /> : <i className="ti ti-wand" />}
          {runLabel}
        </Button>
        <p className="mt-2 text-[10px] leading-relaxed text-[var(--color-text-tertiary)]">
          {hasResult
            ? "Re-run after adjusting the mask to update the result."
            : "Runs the on-device LaMa model on the painted mask."}
        </p>
        {staleResult ? (
          <p className="mt-1 text-[10px] text-[var(--color-text-tertiary)]">
            Mask changed — re-run removal to update the preview before export.
          </p>
        ) : null}
        {wmPreview?.status === "error" ? (
          <p className="mt-1 text-[10px] text-[#f87171]">Removal failed. Adjust the mask and try again.</p>
        ) : null}
      </PanelSection>
      <PanelSection label="output format">
        <FormatSelect value={state.format} onChange={(format) => set({ format })} options={FORMAT_OPTIONS} />
      </PanelSection>
      <PanelSection label="model">
        <ModelReadyCard
          version={wmModel.version}
          downloadedAt={wmModel.downloadedAt}
          updateAvailable={updateAvailable}
          latestVersion={latest}
          busy={busy}
          progress={progress}
          progressLabel={progressLabel}
          checking={phase === "checking"}
          error={error}
          onUpdate={download}
          onCheckUpdates={async () => {
            setPhase("checking")
            setLatest(await fetchLatestModelVersion())
            setPhase("idle")
          }}
          onForget={forgetWmModel}
        />
      </PanelSection>
    </>
  )
}
