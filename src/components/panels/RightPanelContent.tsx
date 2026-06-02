import { type ComponentType, type Dispatch, type SetStateAction } from "react"
import { Button } from "@/components/ui/button"
import { TOOL_META, type ToolId, type ToolState } from "@/constants/tools"
import { type LoadedImage } from "@/lib/imageUpload"
import { type LoadedVideo } from "@/lib/videoUpload"
import { BgRemovePanel } from "./BgRemovePanel"
import { CompressPanel } from "./CompressPanel"
import { ConvertPanel } from "./ConvertPanel"
import { CropPanel } from "./CropPanel"
import { RotatePanel } from "./RotatePanel"
import { VCompressPanel } from "./VCompressPanel"
import { VConvertPanel } from "./VConvertPanel"
import { VTrimPanel } from "./VTrimPanel"
import { WatermarkPanel } from "./WatermarkPanel"

const PANELS = {
  crop: CropPanel,
  compress: CompressPanel,
  convert: ConvertPanel,
  rotate: RotatePanel,
  bgremove: BgRemovePanel,
  watermark: WatermarkPanel,
  vtrim: VTrimPanel,
  vconvert: VConvertPanel,
  vcompress: VCompressPanel,
} satisfies Record<ToolId, ComponentType<never>>

export interface RightPanelContentProps {
  tool: ToolId
  toolState: ToolState
  setToolState: Dispatch<SetStateAction<ToolState>>
  onExport: () => void
  onCollapse: () => void
  disabled?: boolean
  exporting?: boolean
  image: LoadedImage | null
  video: LoadedVideo | null
}

export function RightPanelContent({
  tool,
  toolState,
  setToolState,
  onExport,
  onCollapse,
  disabled,
  exporting,
  image,
  video,
}: RightPanelContentProps) {
  const meta = TOOL_META[tool]
  const Panel = PANELS[tool] as unknown as ComponentType<Record<string, unknown>>

  const update =
    <K extends ToolId>(key: K) =>
    (patch: Partial<ToolState[K]>) =>
      setToolState((s) => ({ ...s, [key]: { ...s[key], ...patch } }) as ToolState)

  const panelProps: Record<string, unknown> =
    tool === "crop"
      ? {
          state: toolState.crop,
          set: update("crop"),
          imageWidth: image?.width,
          imageHeight: image?.height,
        }
      : tool === "compress"
        ? { state: toolState.compress, set: update("compress"), image }
        : tool === "vtrim"
          ? { state: toolState.vtrim, set: update("vtrim"), video }
          : tool === "vconvert"
            ? { state: toolState.vconvert, set: update("vconvert"), video }
            : tool === "vcompress"
              ? { state: toolState.vcompress, set: update("vcompress"), video }
              : { state: toolState[tool], set: update(tool), image }

  const clipCount = tool === "vtrim" ? toolState.vtrim.clips.length : 0
  const exportLabel =
    exporting
      ? "Exporting…"
      : tool === "vtrim" && clipCount > 1
        ? `Export ${clipCount} clips`
        : tool === "vtrim" && clipCount === 1
          ? "Export clip"
          : "Export file"

  return (
    <div className="rightpanel" aria-labelledby="rp-title">
      <div className="rp-header">
        <div className="rp-header-row">
          <div className="rp-header-text">
            <div className="rp-title" id="rp-title">
              <i className={`ti ${meta.icon}`} aria-hidden="true" />
              <span>{meta.title}</span>
            </div>
            <div className="rp-subtitle">{meta.sub}</div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rp-collapse-btn"
            onClick={onCollapse}
            aria-label="Collapse control panel"
          >
            <i className="ti ti-x" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="rp-body">
        <Panel {...panelProps} />
      </div>
      <div className="rp-footer">
        <Button
          className="btn-primary w-full"
          onClick={onExport}
          disabled={disabled || exporting}
          aria-busy={exporting}
        >
          <i className="ti ti-download" aria-hidden="true" />
          {exportLabel}
        </Button>
      </div>
    </div>
  )
}
