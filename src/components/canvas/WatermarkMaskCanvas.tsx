import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { type MaskBrushMode } from "@/constants/tools"
import { type WatermarkMask } from "@/hooks/useWatermarkMask"

interface WatermarkMaskCanvasProps {
  displayW: number
  displayH: number
  sourceWidth: number
  sourceHeight: number
  mode: MaskBrushMode
  brushSize: number
  mask: WatermarkMask
}

interface CursorState {
  x: number
  y: number
  visible: boolean
}

export function WatermarkMaskCanvas({
  displayW,
  displayH,
  sourceWidth,
  sourceHeight,
  mode,
  brushSize,
  mask,
}: WatermarkMaskCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const lastRef = useRef<{ sx: number; sy: number } | null>(null)
  const [cursor, setCursor] = useState<CursorState>({ x: 0, y: 0, visible: false })

  const ratio = sourceWidth / displayW

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    const imageCanvas = mask.getImageCanvas()
    const maskCanvas = mask.getMaskCanvas()
    if (!canvas || !ctx || !imageCanvas || !maskCanvas) return

    ctx.clearRect(0, 0, displayW, displayH)
    ctx.drawImage(imageCanvas, 0, 0, displayW, displayH)

    const overlay = document.createElement("canvas")
    overlay.width = sourceWidth
    overlay.height = sourceHeight
    const overlayCtx = overlay.getContext("2d")
    if (!overlayCtx) return

    overlayCtx.drawImage(maskCanvas, 0, 0)
    overlayCtx.globalCompositeOperation = "source-in"
    overlayCtx.fillStyle = "rgba(248, 113, 113, 0.55)"
    overlayCtx.fillRect(0, 0, overlay.width, overlay.height)

    ctx.drawImage(overlay, 0, 0, displayW, displayH)
  }, [displayH, displayW, mask, sourceHeight, sourceWidth])

  useEffect(() => {
    redraw()
  }, [redraw, mask.version])

  const toSource = (e: ReactPointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    const lx = e.clientX - rect.left
    const ly = e.clientY - rect.top
    return { lx, ly, sx: lx * ratio, sy: ly * (sourceHeight / displayH) }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    drawingRef.current = true
    const { sx, sy } = toSource(e)
    lastRef.current = { sx, sy }
    mask.paintSegment({ x0: sx, y0: sy, x1: sx, y1: sy, mode, radius: (brushSize / 2) * ratio })
    redraw()
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const { lx, ly, sx, sy } = toSource(e)
    setCursor({ x: lx, y: ly, visible: true })
    if (!drawingRef.current) return
    const last = lastRef.current ?? { sx, sy }
    mask.paintSegment({ x0: last.sx, y0: last.sy, x1: sx, y1: sy, mode, radius: (brushSize / 2) * ratio })
    lastRef.current = { sx, sy }
    redraw()
  }

  const endStroke = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    lastRef.current = null
    mask.endStroke()
  }

  return (
    <div className="bg-brush-layer" style={{ width: displayW, height: displayH }}>
      <canvas
        ref={canvasRef}
        width={displayW}
        height={displayH}
        className="bg-brush-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerLeave={() => {
          setCursor((c) => ({ ...c, visible: false }))
          endStroke()
        }}
      />
      {cursor.visible ? (
        <div
          className="bg-brush-cursor"
          style={{
            left: cursor.x,
            top: cursor.y,
            width: brushSize,
            height: brushSize,
          }}
        />
      ) : null}
    </div>
  )
}
