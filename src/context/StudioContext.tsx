import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react"
import { DEFAULT_TOOL_STATE, isVideoToolId, type ToolId, type ToolState } from "@/constants/tools"
import { exportCompress, exportConvert, exportCropResize, exportRotateFlip } from "@/lib/imageExport"
import {
  forgetFfmpeg,
  getFfmpegStatus,
  loadFfmpeg,
  type FfmpegProgress,
  type FfmpegStatus,
} from "@/lib/ffmpegClient"
import {
  exportVideoClips,
  exportVideoCompress,
  exportVideoConvert,
  defaultConvertFormat,
  type VideoExportProgress,
} from "@/lib/videoExport"
import {
  composeBackgroundRemoval,
  downloadModel,
  exportBackgroundRemoval,
  forgetModel,
  getModelStatus,
  previewBackgroundRemoval,
  type BgModelStatus,
  type DownloadProgress as BgDownloadProgress,
  type ModelVariant,
} from "@/lib/backgroundRemoval"
import {
  downloadModel as downloadWmModelLib,
  exportWatermarkRemoval,
  forgetModel as forgetWmModelLib,
  getModelStatus as getWmModelStatus,
  previewWatermarkRemoval,
  type WmModelStatus,
  type DownloadProgress as WmDownloadProgress,
} from "@/lib/watermarkRemoval"
import { loadImageFromFile, revokeImageUrl, type LoadedImage } from "@/lib/imageUpload"
import {
  isVideoFile,
  loadVideoFromFile,
  revokeVideoUrl,
  type LoadedVideo,
} from "@/lib/videoUpload"
import { useBgBrush, type BgBrush } from "@/hooks/useBgBrush"
import { useWatermarkMask, type WatermarkMask } from "@/hooks/useWatermarkMask"
import type { Box } from "@/lib/cropGeometry"

type Step = "upload" | "edit" | "export"
type BgPreviewStatus = "idle" | "processing" | "ready" | "error"
type WmPreviewStatus = "idle" | "processing" | "ready" | "error"

export interface BgPreviewState {
  status: BgPreviewStatus
  url: string | null
}

export interface WmPreviewState {
  status: WmPreviewStatus
  url: string | null
}

export interface StudioContextValue {
  image: LoadedImage | null
  video: LoadedVideo | null
  loaded: boolean
  videoLoaded: boolean
  zoom: number
  setZoom: Dispatch<SetStateAction<number>>
  step: Step
  toast: string | null
  uploadError: string | null
  toolState: ToolState
  setToolState: Dispatch<SetStateAction<ToolState>>
  uploadFile: (file: File, toolId?: ToolId) => Promise<void>
  handleUnload: () => void
  handleExport: (toolId: ToolId) => Promise<void>
  updateCropRegion: (region: Box) => void
  updateActiveVtrimClip: (start: number, end: number) => void
  exporting: boolean
  exportProgress: VideoExportProgress | null
  ffmpegStatus: FfmpegStatus
  downloadFfmpeg: (onProgress?: (p: FfmpegProgress) => void) => Promise<void>
  forgetFfmpeg: () => void
  bgModel: BgModelStatus
  downloadBgModel: (
    version: string | null,
    variant: ModelVariant,
    onProgress?: (progress: BgDownloadProgress) => void
  ) => Promise<string>
  forgetBgModel: () => void
  bgPreview: BgPreviewState
  runBgPreview: () => Promise<void>
  resetBgPreview: () => void
  bgBrush: BgBrush
  wmModel: WmModelStatus
  downloadWmModel: (onProgress?: (progress: WmDownloadProgress) => void) => Promise<string>
  forgetWmModel: () => void
  wmPreview: WmPreviewState
  wmPreviewValid: boolean
  runWmPreview: () => Promise<void>
  resetWmPreview: () => void
  wmMask: WatermarkMask
}

const StudioContext = createContext<StudioContextValue | null>(null)

function initialCropState(width: number, height: number): ToolState["crop"] {
  const region = { x: 0, y: 0, width, height }
  return {
    ...DEFAULT_TOOL_STATE.crop,
    width,
    height,
    region,
  }
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [image, setImage] = useState<LoadedImage | null>(null)
  const [video, setVideo] = useState<LoadedVideo | null>(null)
  const [zoom, setZoom] = useState(100)
  const [step, setStep] = useState<Step>("upload")
  const [toast, setToast] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [toolState, setToolState] = useState<ToolState>(DEFAULT_TOOL_STATE)
  const [exporting, setExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState<VideoExportProgress | null>(null)
  const [ffmpegStatus, setFfmpegStatus] = useState<FfmpegStatus>(() => getFfmpegStatus())
  const [bgModel, setBgModel] = useState<BgModelStatus>(() => getModelStatus())
  const [bgPreview, setBgPreview] = useState<BgPreviewState>({ status: "idle", url: null })
  const [wmModel, setWmModel] = useState<WmModelStatus>(() => getWmModelStatus())
  const [wmPreview, setWmPreview] = useState<WmPreviewState>({ status: "idle", url: null })
  const bgRunIdRef = useRef(0)
  const bgPreviewUrlRef = useRef<string | null>(null)
  const wmRunIdRef = useRef(0)
  const wmPreviewUrlRef = useRef<string | null>(null)
  const wmPreviewMaskVersionRef = useRef(0)
  const bgBrush = useBgBrush()
  const wmMask = useWatermarkMask()

  const downloadFfmpeg = useCallback(async (onProgress?: (p: FfmpegProgress) => void) => {
    await loadFfmpeg(onProgress)
    setFfmpegStatus(getFfmpegStatus())
  }, [])

  const handleForgetFfmpeg = useCallback(() => {
    forgetFfmpeg()
    setFfmpegStatus(getFfmpegStatus())
  }, [])

  const downloadBgModel = useCallback<StudioContextValue["downloadBgModel"]>(
    async (version, variant, onProgress) => {
      const resolved = await downloadModel(version, variant, onProgress)
      setBgModel(getModelStatus())
      return resolved
    },
    []
  )

  const forgetBgModel = useCallback(() => {
    forgetModel()
    setBgModel(getModelStatus())
  }, [])

  const downloadWmModel = useCallback<StudioContextValue["downloadWmModel"]>(async (onProgress) => {
    const resolved = await downloadWmModelLib(onProgress)
    setWmModel(getWmModelStatus())
    return resolved
  }, [])

  const forgetWmModel = useCallback(() => {
    forgetWmModelLib()
    setWmModel(getWmModelStatus())
  }, [])

  const resetWmPreview = useCallback(() => {
    wmRunIdRef.current += 1
    if (wmPreviewUrlRef.current) {
      URL.revokeObjectURL(wmPreviewUrlRef.current)
      wmPreviewUrlRef.current = null
    }
    wmPreviewMaskVersionRef.current = 0
    setWmPreview({ status: "idle", url: null })
  }, [])

  const resetBgPreview = useCallback(() => {
    bgRunIdRef.current += 1
    if (bgPreviewUrlRef.current) {
      URL.revokeObjectURL(bgPreviewUrlRef.current)
      bgPreviewUrlRef.current = null
    }
    setBgPreview({ status: "idle", url: null })
  }, [])

  // Explicit, user-triggered background removal. Re-runnable on demand (e.g. to
  // re-run with the same already-downloaded model); a run id invalidates any
  // result that finishes after a newer run started or the image changed.
  const runBgPreview = useCallback(async () => {
    if (!getModelStatus().downloaded || !image) return
    const runId = ++bgRunIdRef.current

    if (bgPreviewUrlRef.current) {
      URL.revokeObjectURL(bgPreviewUrlRef.current)
      bgPreviewUrlRef.current = null
    }
    setBgPreview({ status: "processing", url: null })
    try {
      const url = await previewBackgroundRemoval(image)
      if (bgRunIdRef.current !== runId) {
        URL.revokeObjectURL(url)
        return
      }
      bgPreviewUrlRef.current = url
      setBgPreview({ status: "ready", url })
    } catch {
      if (bgRunIdRef.current === runId) setBgPreview({ status: "error", url: null })
    }
  }, [image])

  const runWmPreview = useCallback(async () => {
    if (!getWmModelStatus().downloaded || !image) return
    const maskCanvas = wmMask.getMaskCanvas()
    if (!maskCanvas || !wmMask.hasMask) return

    const runId = ++wmRunIdRef.current
    if (wmPreviewUrlRef.current) {
      URL.revokeObjectURL(wmPreviewUrlRef.current)
      wmPreviewUrlRef.current = null
    }
    setWmPreview({ status: "processing", url: null })
    try {
      const url = await previewWatermarkRemoval(image, maskCanvas)
      if (wmRunIdRef.current !== runId) {
        URL.revokeObjectURL(url)
        return
      }
      wmPreviewUrlRef.current = url
      wmPreviewMaskVersionRef.current = wmMask.version
      setWmPreview({ status: "ready", url })
    } catch {
      if (wmRunIdRef.current === runId) setWmPreview({ status: "error", url: null })
    }
  }, [image, wmMask])

  const loaded = image !== null
  const videoLoaded = video !== null

  const showToast = useCallback((message: string, duration = 2400) => {
    setToast(message)
    const id = setTimeout(() => setToast(null), duration)
    return () => clearTimeout(id)
  }, [])

  const uploadFile = useCallback(
    async (file: File, toolId?: ToolId) => {
      setUploadError(null)
      try {
        const onVideoTool = toolId !== undefined && isVideoToolId(toolId)
        if (onVideoTool) {
          if (!isVideoFile(file)) {
            throw new Error("Unsupported format. Use MP4, WebM, or MOV.")
          }
          const result = await loadVideoFromFile(file)
          setVideo((prev) => {
            if (prev?.objectUrl) revokeVideoUrl(prev.objectUrl)
            return result
          })
          setImage((prev) => {
            if (prev?.objectUrl) revokeImageUrl(prev.objectUrl)
            return null
          })
          setToolState((s) => ({
            ...s,
            vtrim: {
              ...DEFAULT_TOOL_STATE.vtrim,
              pendingIn: 0,
              pendingOut: result.duration > 0 ? result.duration : 1,
            },
            vconvert: {
              ...s.vconvert,
              format: defaultConvertFormat(result.formatLabel),
            },
          }))
          setStep("edit")
          setZoom(100)
          return
        }

        if (isVideoFile(file)) {
          throw new Error("Open Trim & clip, Convert format, or Compress video to edit videos.")
        }

        const result = await loadImageFromFile(file)
        setImage((prev) => {
          if (prev?.objectUrl) revokeImageUrl(prev.objectUrl)
          return result
        })
        setVideo((prev) => {
          if (prev?.objectUrl) revokeVideoUrl(prev.objectUrl)
          return null
        })
        setToolState((s) => ({
          ...s,
          crop: initialCropState(result.width, result.height),
        }))
        setStep("edit")
        setZoom(100)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed."
        setUploadError(message)
        showToast(message, 3200)
      }
    },
    [showToast]
  )

  const handleUnload = useCallback(() => {
    setImage((prev) => {
      if (prev?.objectUrl) revokeImageUrl(prev.objectUrl)
      return null
    })
    setVideo((prev) => {
      if (prev?.objectUrl) revokeVideoUrl(prev.objectUrl)
      return null
    })
    setStep("upload")
    setZoom(100)
    setUploadError(null)
  }, [])

  const updateCropRegion = useCallback((region: Box) => {
    setToolState((s) => {
      const next = { ...s.crop, region }
      if (s.crop.linked && s.crop.aspect === "Free") {
        return {
          ...s,
          crop: {
            ...next,
            width: region.width,
            height: region.height,
          },
        }
      }
      return { ...s, crop: next }
    })
  }, [])

  const updateActiveVtrimClip = useCallback((start: number, end: number) => {
    setToolState((s) => {
      const activeId = s.vtrim.activeClipId
      if (!activeId) return s
      return {
        ...s,
        vtrim: {
          ...s.vtrim,
          clips: s.vtrim.clips.map((c) => (c.id === activeId ? { ...c, start, end } : c)),
        },
      }
    })
  }, [])

  const handleExport = useCallback(
    async (toolId: ToolId) => {
      if (toolId === "vtrim") {
        if (!video || exporting) return
        if (!getFfmpegStatus().loaded) {
          showToast("Download the FFmpeg engine first.", 3200)
          return
        }
        if (toolState.vtrim.clips.length === 0) {
          showToast("Add at least one clip before exporting.", 3200)
          return
        }
        setExporting(true)
        setExportProgress(null)
        try {
          const result = await exportVideoClips(video, toolState.vtrim, {
            onProgress: setExportProgress,
          })
          setStep("export")
          showToast(
            `Exported ${result.clipCount} clip${result.clipCount === 1 ? "" : "s"} · ${result.totalSizeLabel}`,
            3600
          )
        } catch (err) {
          const message = err instanceof Error ? err.message : "Video export failed."
          showToast(message, 3600)
        } finally {
          setExporting(false)
          setExportProgress(null)
        }
        return
      }

      if (toolId === "vconvert") {
        if (!video || exporting) return
        if (!getFfmpegStatus().loaded) {
          showToast("Download the FFmpeg engine first.", 3200)
          return
        }
        setExporting(true)
        setExportProgress(null)
        try {
          const result = await exportVideoConvert(video, toolState.vconvert, {
            onProgress: setExportProgress,
          })
          setStep("export")
          showToast(`Downloaded · ${result.filename} · ${result.sizeLabel}`, 3600)
        } catch (err) {
          const message = err instanceof Error ? err.message : "Video conversion failed."
          showToast(message, 3600)
        } finally {
          setExporting(false)
          setExportProgress(null)
        }
        return
      }

      if (toolId === "vcompress") {
        if (!video || exporting) return
        if (!getFfmpegStatus().loaded) {
          showToast("Download the FFmpeg engine first.", 3200)
          return
        }
        setExporting(true)
        setExportProgress(null)
        try {
          const result = await exportVideoCompress(video, toolState.vcompress, {
            onProgress: setExportProgress,
          })
          setStep("export")
          showToast(`Downloaded · ${result.filename} · ${result.sizeLabel}`, 3600)
        } catch (err) {
          const message = err instanceof Error ? err.message : "Video compression failed."
          showToast(message, 3600)
        } finally {
          setExporting(false)
          setExportProgress(null)
        }
        return
      }

      if (!image || exporting) return

      if (toolId === "bgremove") {
        if (!getModelStatus().downloaded) {
          showToast("Download the background-removal model first.", 3200)
          return
        }
        setExporting(true)
        try {
          // Prefer the brush-edited cutout, else the live-preview cutout, to skip
          // a second inference pass. Fall back to a full run only if neither exists.
          const cutoutUrl =
            bgBrush.editedUrl ?? (bgPreview.status === "ready" ? bgPreviewUrlRef.current : null)
          const result = cutoutUrl
            ? await composeBackgroundRemoval(cutoutUrl, image, toolState.bgremove)
            : await exportBackgroundRemoval(image, toolState.bgremove, (p) => {
                setToast(`${p.label}… ${Math.round(p.ratio * 100)}%`)
              })
          setStep("export")
          showToast(`Downloaded · ${result.filename} · ${result.sizeLabel}`, 3600)
        } catch (err) {
          const message = err instanceof Error ? err.message : "Background removal failed."
          showToast(message, 3600)
        } finally {
          setExporting(false)
        }
        return
      }

      if (toolId === "watermark") {
        if (!getWmModelStatus().downloaded) {
          showToast("Download the watermark-removal model first.", 3200)
          return
        }
        if (wmPreview.status !== "ready" || !wmPreviewUrlRef.current) {
          showToast("Run watermark removal first.", 3200)
          return
        }
        if (wmMask.version !== wmPreviewMaskVersionRef.current) {
          showToast("Mask changed — run watermark removal again.", 3200)
          return
        }
        setExporting(true)
        try {
          const result = await exportWatermarkRemoval(
            wmPreviewUrlRef.current,
            image,
            toolState.watermark
          )
          setStep("export")
          showToast(`Downloaded · ${result.filename} · ${result.sizeLabel}`, 3600)
        } catch (err) {
          const message = err instanceof Error ? err.message : "Watermark removal export failed."
          showToast(message, 3600)
        } finally {
          setExporting(false)
        }
        return
      }

      if (toolId === "crop" || toolId === "compress" || toolId === "convert" || toolId === "rotate") {
        setExporting(true)
        try {
          const result =
            toolId === "crop"
              ? await exportCropResize(image, toolState.crop)
              : toolId === "compress"
                ? await exportCompress(image, toolState.compress)
                : toolId === "convert"
                  ? await exportConvert(image, toolState.convert)
                  : await exportRotateFlip(image, toolState.rotate)
          setStep("export")
          showToast(`Downloaded · ${result.filename} · ${result.sizeLabel}`, 3600)
        } catch (err) {
          const message = err instanceof Error ? err.message : "Export failed."
          showToast(message, 3600)
        } finally {
          setExporting(false)
        }
        return
      }

      const toolFormat = (toolState[toolId] as { format?: string }).format
      const format = toolFormat ?? toolState.crop.format
      const ext = format === "keep" ? image.name.split(".").pop() || "jpg" : format
      setStep("export")
      showToast(`Export queued · ${image.name.replace(/\.[^.]+$/, "")}.${ext} · imacto`)
    },
    [
      image,
      video,
      exporting,
      toolState,
      showToast,
      bgPreview,
      bgBrush.editedUrl,
      wmPreview.status,
      wmMask.version,
    ]
  )

  useEffect(() => {
    return () => {
      if (image?.objectUrl) revokeImageUrl(image.objectUrl)
      if (video?.objectUrl) revokeVideoUrl(video.objectUrl)
    }
  }, [image?.objectUrl, video?.objectUrl])

  // Drop any stale background-removal preview/brush whenever the source image
  // changes (removal is explicit now, so nothing re-runs automatically).
  useEffect(() => {
    resetBgPreview()
    setToolState((s) =>
      s.bgremove.brushMode === "off" ? s : { ...s, bgremove: { ...s.bgremove, brushMode: "off" } }
    )
  }, [image?.objectUrl, resetBgPreview])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset preview when source image changes
    resetWmPreview()
  }, [image?.objectUrl, resetWmPreview])

  useEffect(() => {
    if (image) void wmMask.init(image)
  }, [image?.objectUrl, wmMask.init])

  const wmPreviewValid =
    wmPreview.status === "ready" && wmMask.version === wmPreviewMaskVersionRef.current

  // Seed the manual-brush work canvas from the model cutout once it's ready.
  const initBaseline = bgBrush.initBaseline
  useEffect(() => {
    if (bgPreview.status === "ready" && bgPreview.url && image) {
      initBaseline(bgPreview.url, image)
    }
  }, [bgPreview.status, bgPreview.url, image, initBaseline])

  const value = useMemo<StudioContextValue>(
    () => ({
      image,
      video,
      loaded,
      videoLoaded,
      zoom,
      setZoom,
      step,
      toast,
      uploadError,
      toolState,
      setToolState,
      uploadFile,
      handleUnload,
      handleExport,
      updateCropRegion,
      updateActiveVtrimClip,
      exporting,
      exportProgress,
      ffmpegStatus,
      downloadFfmpeg,
      forgetFfmpeg: handleForgetFfmpeg,
      bgModel,
      downloadBgModel,
      forgetBgModel,
      bgPreview,
      runBgPreview,
      resetBgPreview,
      bgBrush,
      wmModel,
      downloadWmModel,
      forgetWmModel,
      wmPreview,
      wmPreviewValid,
      runWmPreview,
      resetWmPreview,
      wmMask,
    }),
    [
      image,
      video,
      loaded,
      videoLoaded,
      zoom,
      step,
      toast,
      uploadError,
      toolState,
      uploadFile,
      handleUnload,
      handleExport,
      updateCropRegion,
      updateActiveVtrimClip,
      exporting,
      exportProgress,
      ffmpegStatus,
      downloadFfmpeg,
      handleForgetFfmpeg,
      bgModel,
      downloadBgModel,
      forgetBgModel,
      bgPreview,
      runBgPreview,
      resetBgPreview,
      bgBrush,
      wmModel,
      downloadWmModel,
      forgetWmModel,
      wmPreview,
      wmPreviewValid,
      runWmPreview,
      resetWmPreview,
      wmMask,
    ]
  )

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext)
  if (!ctx) throw new Error("useStudio must be used within StudioProvider")
  return ctx
}
