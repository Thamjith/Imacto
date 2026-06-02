import { type Dispatch, type SetStateAction } from "react"
import { Button } from "@/components/ui/button"
import { DropZone } from "./DropZone"
import { Preview } from "./Preview"
import { VideoDropZone } from "./VideoDropZone"
import { VideoPreview } from "./VideoPreview"
import { type BrushMode, type CropToolState, type MaskBrushMode, type VTrimToolState } from "@/constants/tools"
import { type BgBrush } from "@/hooks/useBgBrush"
import { type WatermarkMask } from "@/hooks/useWatermarkMask"
import { type BgPreviewState, type WmPreviewState } from "@/context/StudioContext"
import { type LoadedImage } from "@/lib/imageUpload"
import { type LoadedVideo } from "@/lib/videoUpload"
import { type Box } from "@/lib/cropGeometry"

interface CanvasProps {
  isVideoTool?: boolean
  loaded: boolean
  image: LoadedImage | null
  video: LoadedVideo | null
  onFile: (file: File) => void
  uploadError: string | null
  zoom: number
  setZoom: Dispatch<SetStateAction<number>>
  rotation: number
  flipH: boolean
  flipV: boolean
  undo: () => void
  showCropOverlay: boolean
  cropState: CropToolState
  onCropRegionChange: (region: Box) => void
  vtrimActive?: boolean
  vtrimState?: VTrimToolState
  onVtrimChange?: (patch: Partial<VTrimToolState>) => void
  onUpdateActiveVtrimClip?: (start: number, end: number) => void
  bgRemoveActive?: boolean
  bgPreview: BgPreviewState
  bgFill: string
  bgBrush: BgBrush
  brushMode?: BrushMode
  brushSize?: number
  watermarkActive?: boolean
  wmPreview: WmPreviewState
  wmPreviewValid: boolean
  wmMask: WatermarkMask
  wmBrushMode?: MaskBrushMode
  wmBrushSize?: number
}

export function Canvas({
  isVideoTool = false,
  loaded,
  image,
  video,
  onFile,
  uploadError,
  zoom,
  setZoom,
  rotation,
  flipH,
  flipV,
  undo,
  showCropOverlay,
  cropState,
  onCropRegionChange,
  vtrimActive = false,
  vtrimState,
  onVtrimChange,
  onUpdateActiveVtrimClip,
  bgRemoveActive = false,
  bgPreview,
  bgFill,
  bgBrush,
  brushMode = "off",
  brushSize = 28,
  watermarkActive = false,
  wmPreview,
  wmPreviewValid,
  wmMask,
  wmBrushMode = "paint",
  wmBrushSize = 32,
}: CanvasProps) {
  if (!loaded || (isVideoTool ? !video : !image)) {
    return (
      <div className="canvas">
        {isVideoTool ? (
          <VideoDropZone onFile={onFile} error={uploadError} />
        ) : (
          <DropZone onFile={onFile} error={uploadError} />
        )}
        <div className="hint-row">
          <i className="ti ti-info-circle" aria-hidden="true" />
          <span>max 25 MB · processed locally in your browser</span>
        </div>
      </div>
    )
  }

  if (isVideoTool && video) {
    const trimMode = vtrimActive && vtrimState && onVtrimChange && onUpdateActiveVtrimClip
    return (
      <div className="canvas">
        <div className="canvas-scroll">
          <VideoPreview
            video={video}
            mode={trimMode ? "trim" : "playback"}
            vtrimState={trimMode ? vtrimState : undefined}
            onVtrimChange={trimMode ? onVtrimChange : undefined}
            onUpdateActiveClip={trimMode ? onUpdateActiveVtrimClip : undefined}
          />
        </div>
        <div className="canvas-tools" aria-label="Canvas tools">
          <Button variant="outline" size="sm" onClick={undo}>
            <i className="ti ti-arrow-back-up" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>
      </div>
    )
  }

  if (!image) return null

  const region =
    cropState.region.width > 0
      ? cropState.region
      : { x: 0, y: 0, width: image.width, height: image.height }

  const bgPreviewReady = bgRemoveActive && bgPreview?.status === "ready" && bgPreview?.url
  const wmPreviewReady = watermarkActive && wmPreviewValid && wmPreview?.url
  const previewSrc = wmPreviewReady
    ? wmPreview.url
    : bgPreviewReady
      ? bgBrush?.editedUrl ?? bgPreview.url
      : image.objectUrl
  const brushActive = bgRemoveActive && brushMode !== "off"
  const wmMaskActive = watermarkActive && !wmPreviewValid && wmMask?.ready

  return (
    <div className="canvas">
      <div className="canvas-scroll">
        <div className="preview-wrap">
          <Preview
            src={previewSrc}
            alt={image.name}
            sourceWidth={image.width}
            sourceHeight={image.height}
            outputWidth={cropState?.width ?? image.width}
            outputHeight={cropState?.height ?? image.height}
            rotation={rotation}
            flipH={flipH}
            flipV={flipV}
            zoom={zoom}
            showCropOverlay={showCropOverlay}
            cropRegion={region}
            cropAspect={cropState?.aspect}
            onCropRegionChange={onCropRegionChange}
            bgFill={bgRemoveActive ? bgFill : null}
            processing={
              (bgRemoveActive && bgPreview?.status === "processing") ||
              (watermarkActive && wmPreview?.status === "processing")
            }
            processingLabel={
              watermarkActive && wmPreview?.status === "processing"
                ? "Removing watermark…"
                : bgRemoveActive && bgPreview?.status === "processing"
                  ? "Removing background…"
                  : undefined
            }
            brushActive={brushActive}
            brushMode={brushMode}
            brushSize={brushSize}
            brush={bgBrush}
            wmMaskActive={wmMaskActive}
            wmBrushMode={wmBrushMode}
            wmBrushSize={wmBrushSize}
            wmMask={wmMask}
          />
          <div className="meta-row">
            <span>
              {Math.round(region.width)} × {Math.round(region.height)}
              {showCropOverlay ? ` → ${cropState?.width} × ${cropState?.height}` : ` · ${image.width} × ${image.height}`}
            </span>
            <span className="sep" />
            <span>{zoom}%</span>
            <span className="sep" />
            <span>{image.formatLabel} · sRGB</span>
          </div>
        </div>
      </div>
      <div className="canvas-tools" aria-label="Canvas tools">
        {wmMaskActive ? (
          <>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => wmMask?.undo()}
              disabled={!wmMask?.canUndo}
              aria-label="Undo mask stroke"
            >
              <i className="ti ti-arrow-back-up" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => wmMask?.redo()}
              disabled={!wmMask?.canRedo}
              aria-label="Redo mask stroke"
            >
              <i className="ti ti-arrow-forward-up" aria-hidden="true" />
            </Button>
            <span className="canvas-tools-sep" aria-hidden="true" />
          </>
        ) : brushActive ? (
          <>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => bgBrush?.undo()}
              disabled={!bgBrush?.canUndo}
              aria-label="Undo brush stroke"
            >
              <i className="ti ti-arrow-back-up" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => bgBrush?.redo()}
              disabled={!bgBrush?.canRedo}
              aria-label="Redo brush stroke"
            >
              <i className="ti ti-arrow-forward-up" aria-hidden="true" />
            </Button>
            <span className="canvas-tools-sep" aria-hidden="true" />
          </>
        ) : null}
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setZoom((z) => Math.min(400, z + 25))}
          aria-label="Zoom in"
        >
          <i className="ti ti-zoom-in" aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setZoom((z) => Math.max(25, z - 25))}
          aria-label="Zoom out"
        >
          <i className="ti ti-zoom-out" aria-hidden="true" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setZoom(100)}>
          <i className="ti ti-maximize" aria-hidden="true" />
          <span>Fit</span>
        </Button>
        <Button variant="outline" size="sm" onClick={undo}>
          <i className="ti ti-arrow-back-up" aria-hidden="true" />
          <span>Clear</span>
        </Button>
      </div>
    </div>
  )
}
