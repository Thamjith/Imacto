import { ChipGroup, type ChipOption } from "@/components/common/ChipGroup"
import { FfmpegEngineGate } from "@/components/common/FfmpegEngineGate"
import { FormatSelect } from "@/components/common/FormatSelect"
import { PanelSection } from "@/components/common/PanelSection"
import { useStudio } from "@/context/StudioContext"
import { estimateVideoConvertKB } from "@/lib/videoExport"
import { formatTime } from "@/lib/timelineGeometry"
import type { VConvertToolState } from "@/constants/tools"
import type { LoadedVideo } from "@/lib/videoUpload"

const FORMAT_OPTIONS = [
  { value: "mp4", label: "MP4 (H.264 + AAC)" },
  { value: "webm", label: "WebM (VP9 + Opus)" },
  { value: "mov", label: "MOV (H.264 + AAC)" },
]

const PRESET_OPTIONS: ChipOption[] = [
  { id: "high", label: "High quality" },
  { id: "balanced", label: "Balanced" },
  { id: "fast", label: "Fast encode" },
]

interface VConvertPanelProps {
  state: VConvertToolState
  set: (patch: Partial<VConvertToolState>) => void
  video: LoadedVideo | null
}

export function VConvertPanel({ state, set, video }: VConvertPanelProps) {
  const { exportProgress } = useStudio()

  const progressLabel = exportProgress
    ? `Converting · ${Math.round(exportProgress.ffmpeg.ratio * 100)}%`
    : undefined

  const estimateKB = video ? estimateVideoConvertKB(video.size, state.preset) : 0

  return (
    <FfmpegEngineGate
      description="Video conversion runs locally in your browser using FFmpeg compiled to WebAssembly. The engine is downloaded once and cached for future sessions."
      progressLabel={progressLabel}
    >
      <PanelSection label="Target format">
        <FormatSelect
          value={state.format}
          onChange={(format) => set({ format: format as VConvertToolState["format"] })}
          options={FORMAT_OPTIONS}
        />
        <p className="vtrim-setting-hint">
          Source: {video?.formatLabel ?? "—"} · re-encodes to the selected container
        </p>
      </PanelSection>

      <PanelSection label="Quality">
        <ChipGroup
          options={PRESET_OPTIONS}
          value={state.preset}
          onChange={(preset) => set({ preset: preset as VConvertToolState["preset"] })}
        />
        <p className="vtrim-setting-hint">
          {state.preset === "high"
            ? "Best quality · slower encode · larger file"
            : state.preset === "fast"
              ? "Fastest encode · lower quality · smaller file"
              : "Good balance of quality, speed, and size"}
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
              {formatTime(video.duration)} · {video.width}×{video.height} · {state.format.toUpperCase()}
            </span>
          </div>
        </div>
      ) : null}
    </FfmpegEngineGate>
  )
}
