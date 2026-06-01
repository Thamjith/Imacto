import { ChipGroup, type ChipOption } from "@/components/common/ChipGroup"
import { FfmpegEngineGate } from "@/components/common/FfmpegEngineGate"
import { FormatSelect } from "@/components/common/FormatSelect"
import { PanelSection } from "@/components/common/PanelSection"
import { useStudio } from "@/context/StudioContext"
import { estimateVideoCompressKB } from "@/lib/videoExport"
import { formatTime } from "@/lib/timelineGeometry"
import type { VCompressToolState } from "@/constants/tools"
import type { LoadedVideo } from "@/lib/videoUpload"

const FORMAT_OPTIONS = [
  { value: "keep", label: "Keep original" },
  { value: "mp4", label: "MP4 (H.264 + AAC)" },
  { value: "webm", label: "WebM (VP9 + Opus)" },
  { value: "mov", label: "MOV (H.264 + AAC)" },
]

const PRESET_OPTIONS: ChipOption[] = [
  { id: "high", label: "High quality" },
  { id: "balanced", label: "Balanced" },
  { id: "smallest", label: "Smallest" },
]

interface VCompressPanelProps {
  state: VCompressToolState
  set: (patch: Partial<VCompressToolState>) => void
  video: LoadedVideo | null
}

export function VCompressPanel({ state, set, video }: VCompressPanelProps) {
  const { exportProgress } = useStudio()

  const progressLabel = exportProgress
    ? `Compressing · ${Math.round(exportProgress.ffmpeg.ratio * 100)}%`
    : undefined

  const estimateKB = video ? estimateVideoCompressKB(video.size, state.preset) : 0

  return (
    <FfmpegEngineGate
      description="Video compression runs locally in your browser using FFmpeg compiled to WebAssembly. The engine is downloaded once and cached for future sessions."
      progressLabel={progressLabel}
    >
      <PanelSection label="Output format">
        <FormatSelect
          value={state.format}
          onChange={(format) => set({ format: format as VCompressToolState["format"] })}
          options={FORMAT_OPTIONS}
        />
        <p className="vtrim-setting-hint">
          Source: {video?.formatLabel ?? "—"}
          {state.format === "keep" ? " · re-encodes in the same container" : " · converts to the selected container"}
        </p>
      </PanelSection>

      <PanelSection label="Compression">
        <ChipGroup
          options={PRESET_OPTIONS}
          value={state.preset}
          onChange={(preset) => set({ preset: preset as VCompressToolState["preset"] })}
        />
        <p className="vtrim-setting-hint">
          {state.preset === "high"
            ? "Lighter compression · larger file · best detail"
            : state.preset === "smallest"
              ? "Maximum compression · downscales to 1280px max width"
              : "Good balance of quality and file size"}
        </p>
      </PanelSection>

      {video ? (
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
              {formatTime(video.duration)} · {video.width}×{video.height}
            </span>
          </div>
        </div>
      ) : null}
    </FfmpegEngineGate>
  )
}
