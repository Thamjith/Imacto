import { useEffect } from "react"
import { Navigate, useNavigate, useParams } from "react-router-dom"
import { Canvas } from "@/components/canvas/Canvas"
import { RightPanel } from "@/components/panels/RightPanel"
import { Sidebar } from "@/components/layout/Sidebar"
import { StageBar } from "@/components/layout/StageBar"
import { TopBar } from "@/components/layout/TopBar"
import { ENABLED_TOOL_IDS, isVideoToolId, type ToolId } from "@/constants/tools"
import { useStudio } from "@/context/StudioContext"
import "@/App.css"

export function StudioPage() {
  const { toolId } = useParams()
  const navigate = useNavigate()
  const studio = useStudio()

  const tool: ToolId | null = toolId && ENABLED_TOOL_IDS.includes(toolId as ToolId) ? (toolId as ToolId) : null
  const isVideoTool = tool ? isVideoToolId(tool) : false

  useEffect(() => {
    if (!tool && toolId) navigate("/crop", { replace: true })
  }, [tool, toolId, navigate])

  const bgRemoveActive = tool === "bgremove"
  const watermarkActive = tool === "watermark"
  const vtrimActive = tool === "vtrim"
  const vconvertActive = tool === "vconvert"

  const needsFfmpeg = tool === "vtrim" || tool === "vconvert"

  if (!tool) return <Navigate to="/crop" replace />

  const handleExport = () => studio.handleExport(tool)

  const mediaLoaded = isVideoTool ? studio.videoLoaded : studio.loaded
  const filename = isVideoTool ? studio.video?.name : studio.image?.name
  const sizeLabel = isVideoTool ? studio.video?.sizeLabel : studio.image?.sizeLabel

  return (
    <div className="app">
      <TopBar />
      <div className="main">
        <Sidebar active={tool} onSelect={(id) => navigate(`/${id}`)} />
        <div className="center">
          <StageBar step={studio.step} filename={filename ?? null} size={sizeLabel ?? null} />
          <Canvas
            isVideoTool={isVideoTool}
            loaded={mediaLoaded}
            image={studio.image}
            video={studio.video}
            onFile={studio.uploadFile}
            uploadError={studio.uploadError}
            zoom={studio.zoom}
            setZoom={studio.setZoom}
            rotation={studio.toolState.rotate.rotation}
            flipH={studio.toolState.rotate.flipH}
            flipV={studio.toolState.rotate.flipV}
            undo={studio.handleUnload}
            showCropOverlay={tool === "crop"}
            cropState={studio.toolState.crop}
            onCropRegionChange={studio.updateCropRegion}
            vtrimActive={vtrimActive}
            vconvertActive={vconvertActive}
            vtrimState={studio.toolState.vtrim}
            onVtrimChange={(patch) =>
              studio.setToolState((s) => ({ ...s, vtrim: { ...s.vtrim, ...patch } }))
            }
            onUpdateActiveVtrimClip={studio.updateActiveVtrimClip}
            bgRemoveActive={bgRemoveActive}
            bgPreview={studio.bgPreview}
            bgFill={studio.toolState.bgremove.bg}
            bgBrush={studio.bgBrush}
            brushMode={studio.toolState.bgremove.brushMode}
            brushSize={studio.toolState.bgremove.brushSize}
            watermarkActive={watermarkActive}
            wmPreview={studio.wmPreview}
            wmPreviewValid={studio.wmPreviewValid}
            wmMask={studio.wmMask}
            wmBrushMode={studio.toolState.watermark.brushMode}
            wmBrushSize={studio.toolState.watermark.brushSize}
          />
          {studio.toast && (
            <div className="toast">
              <i className="ti ti-circle-check" />
              <span>{studio.toast}</span>
            </div>
          )}
        </div>
        <RightPanel
          tool={tool}
          toolState={studio.toolState}
          setToolState={studio.setToolState}
          onExport={handleExport}
          disabled={
            !mediaLoaded ||
            (tool === "bgremove" && !studio.bgModel.downloaded) ||
            (tool === "watermark" && !studio.wmModel.downloaded) ||
            (needsFfmpeg && !studio.ffmpegStatus.loaded) ||
            (tool === "vtrim" && studio.toolState.vtrim.clips.length === 0)
          }
          exporting={studio.exporting}
          image={studio.image}
          video={studio.video}
        />
      </div>
    </div>
  )
}
