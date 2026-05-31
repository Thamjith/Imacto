import { useCallback, useRef, useState } from "react"
import type { LoadedImage } from "@/lib/imageUpload"
import type { MaskBrushMode } from "@/constants/tools"

export interface MaskSegment {
  x0: number
  y0: number
  x1: number
  y1: number
  mode: MaskBrushMode
  radius: number
}

export interface WatermarkMask {
  ready: boolean
  hasMask: boolean
  canUndo: boolean
  canRedo: boolean
  version: number
  init: (image: LoadedImage) => Promise<void>
  paintSegment: (segment: MaskSegment) => void
  endStroke: () => void
  undo: () => void
  redo: () => void
  clearMask: () => void
  getMaskCanvas: () => HTMLCanvasElement | null
  getImageCanvas: () => HTMLCanvasElement | null
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("Could not load image for masking."))
    img.src = src
  })
}

function snapshotHasMask(imageData: ImageData): boolean {
  for (let i = 0; i < imageData.data.length; i += 4) {
    if (imageData.data[i] > 127) return true
  }
  return false
}

export function useWatermarkMask(): WatermarkMask {
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const undoStackRef = useRef<ImageData[]>([])
  const redoStackRef = useRef<ImageData[]>([])
  const lastImageRef = useRef<string | null>(null)

  const [ready, setReady] = useState(false)
  const [hasMask, setHasMask] = useState(false)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [version, setVersion] = useState(0)

  const bump = useCallback(() => setVersion((v) => v + 1), [])

  const syncMaskState = useCallback((data: ImageData) => {
    setHasMask(snapshotHasMask(data))
  }, [])

  const init = useCallback(
    async (image: LoadedImage) => {
      if (!image?.objectUrl) return
      if (lastImageRef.current === image.objectUrl) return
      lastImageRef.current = image.objectUrl

      const mask = maskCanvasRef.current ?? document.createElement("canvas")
      mask.width = image.width
      mask.height = image.height
      const maskCtx = mask.getContext("2d")
      if (!maskCtx) return
      maskCtx.fillStyle = "#000000"
      maskCtx.fillRect(0, 0, mask.width, mask.height)

      const imageCanvas = imageCanvasRef.current ?? document.createElement("canvas")
      imageCanvas.width = image.width
      imageCanvas.height = image.height
      const imageCtx = imageCanvas.getContext("2d")
      if (!imageCtx) return
      const img = await loadImageElement(image.objectUrl)
      imageCtx.clearRect(0, 0, imageCanvas.width, imageCanvas.height)
      imageCtx.drawImage(img, 0, 0)

      maskCanvasRef.current = mask
      imageCanvasRef.current = imageCanvas
      const baseline = maskCtx.getImageData(0, 0, mask.width, mask.height)
      undoStackRef.current = [baseline]
      redoStackRef.current = []
      setCanUndo(false)
      setCanRedo(false)
      syncMaskState(baseline)
      setReady(true)
      bump()
    },
    [bump, syncMaskState]
  )

  const paintSegment = useCallback(({ x0, y0, x1, y1, mode, radius }: MaskSegment) => {
    const mask = maskCanvasRef.current
    const ctx = mask?.getContext("2d")
    if (!mask || !ctx) return
    const r = Math.max(1, radius)
    const dist = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.ceil(dist / (r * 0.4)))

    ctx.save()
    ctx.fillStyle = mode === "paint" ? "#ffffff" : "#000000"
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps
      ctx.beginPath()
      ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }, [])

  const endStroke = useCallback(() => {
    const mask = maskCanvasRef.current
    const ctx = mask?.getContext("2d")
    if (!mask || !ctx) return
    const snapshot = ctx.getImageData(0, 0, mask.width, mask.height)
    undoStackRef.current.push(snapshot)
    redoStackRef.current = []
    setCanUndo(undoStackRef.current.length > 1)
    setCanRedo(false)
    syncMaskState(snapshot)
    bump()
  }, [bump, syncMaskState])

  const undo = useCallback(() => {
    const stack = undoStackRef.current
    const ctx = maskCanvasRef.current?.getContext("2d")
    if (!ctx || stack.length <= 1) return
    redoStackRef.current.push(stack.pop() as ImageData)
    const current = stack[stack.length - 1]
    ctx.putImageData(current, 0, 0)
    setCanUndo(stack.length > 1)
    setCanRedo(true)
    syncMaskState(current)
    bump()
  }, [bump, syncMaskState])

  const redo = useCallback(() => {
    const redoStack = redoStackRef.current
    const ctx = maskCanvasRef.current?.getContext("2d")
    if (!ctx || redoStack.length === 0) return
    const next = redoStack.pop() as ImageData
    undoStackRef.current.push(next)
    ctx.putImageData(next, 0, 0)
    setCanUndo(true)
    setCanRedo(redoStack.length > 0)
    syncMaskState(next)
    bump()
  }, [bump, syncMaskState])

  const clearMask = useCallback(() => {
    const base = undoStackRef.current[0]
    const ctx = maskCanvasRef.current?.getContext("2d")
    if (!base || !ctx) return
    ctx.putImageData(base, 0, 0)
    undoStackRef.current = [base]
    redoStackRef.current = []
    setCanUndo(false)
    setCanRedo(false)
    syncMaskState(base)
    bump()
  }, [bump, syncMaskState])

  const getMaskCanvas = useCallback(() => maskCanvasRef.current, [])
  const getImageCanvas = useCallback(() => imageCanvasRef.current, [])

  return {
    ready,
    hasMask,
    canUndo,
    canRedo,
    version,
    init,
    paintSegment,
    endStroke,
    undo,
    redo,
    clearMask,
    getMaskCanvas,
    getImageCanvas,
  }
}
