import type { Box } from "@/lib/cropGeometry"
import type { ModelVariant } from "@/lib/backgroundRemoval"

export interface ToolDef {
  id: string
  label: string
  icon: string
  soon?: boolean
}

export interface ToolMetaEntry {
  icon: string
  title: string
  sub: string
}

export type BrushMode = "off" | "erase" | "restore"
export type MaskBrushMode = "paint" | "erase"

export interface CropToolState {
  aspect: string
  width: number | string
  height: number | string
  linked: boolean
  quality: number
  format: string
  region: Box
}

export interface CompressToolState {
  preset: string
  quality: number
  stripExif: boolean
}

export interface ConvertToolState {
  format: string
  profile: string
  bg: string
}

export interface RotateToolState {
  rotation: number
  flipH: boolean
  flipV: boolean
  format: string
}

export interface BgRemoveToolState {
  model: ModelVariant
  bg: string
  format: string
  brushMode: BrushMode
  brushSize: number
}

export interface WatermarkToolState {
  brushMode: MaskBrushMode
  brushSize: number
  format: string
}

export interface VideoClip {
  id: string
  start: number
  end: number
  label?: string
}

export interface VTrimToolState {
  clips: VideoClip[]
  activeClipId: string | null
  pendingIn: number | null
  pendingOut: number | null
  accuracy: "fast" | "accurate"
  format: "keep" | "mp4" | "webm"
}

export interface VConvertToolState {
  format: "mp4" | "webm" | "mov"
  preset: "high" | "balanced" | "fast"
}

export interface VCompressToolState {
  format: "keep" | "mp4" | "webm" | "mov"
  preset: "high" | "balanced" | "smallest"
}

export interface ToolState {
  crop: CropToolState
  compress: CompressToolState
  convert: ConvertToolState
  rotate: RotateToolState
  bgremove: BgRemoveToolState
  watermark: WatermarkToolState
  vtrim: VTrimToolState
  vconvert: VConvertToolState
  vcompress: VCompressToolState
}

export type ToolId = keyof ToolState

export type VideoSidebarId = "vtrim" | "vconvert" | "vcompress"

export function isVideoToolId(id: string): id is "vtrim" | "vconvert" | "vcompress" {
  return id === "vtrim" || id === "vconvert" || id === "vcompress"
}

export const IMAGE_TOOLS: ToolDef[] = [
  { id: "crop", label: "Crop & resize", icon: "ti-crop" },
  { id: "compress", label: "Compress", icon: "ti-arrows-minimize" },
  { id: "convert", label: "Convert format", icon: "ti-transform" },
  { id: "rotate", label: "Rotate & flip", icon: "ti-rotate-clockwise" },
  { id: "bgremove", label: "Background remove", icon: "ti-eraser" },
  { id: "watermark", label: "Watermark remove", icon: "ti-eraser-off" },
]

export const VIDEO_TOOLS: ToolDef[] = [
  { id: "vtrim", label: "Trim & clip", icon: "ti-scissors" },
  { id: "vconvert", label: "Convert format", icon: "ti-transform" },
  { id: "vcompress", label: "Compress video", icon: "ti-arrows-minimize" },
]

export const VIDEO_TOOL_IDS = VIDEO_TOOLS.map((t) => t.id) as VideoSidebarId[]

export const IMAGE_TOOL_IDS = IMAGE_TOOLS.map((t) => t.id) as ToolId[]

export const ENABLED_IMAGE_TOOL_IDS = IMAGE_TOOLS.filter((t) => !t.soon).map((t) => t.id) as ToolId[]

export const ENABLED_VIDEO_TOOL_IDS: VideoSidebarId[] = ["vtrim", "vconvert", "vcompress"]

export const ENABLED_TOOL_IDS: ToolId[] = [...ENABLED_IMAGE_TOOL_IDS, "vtrim", "vconvert", "vcompress"]

export const TOOL_META: Record<string, ToolMetaEntry> = {
  crop: { icon: "ti-crop", title: "Crop & resize", sub: "drag handles or set manually" },
  compress: { icon: "ti-arrows-minimize", title: "Compress", sub: "balance quality and file size" },
  convert: { icon: "ti-transform", title: "Convert format", sub: "change file type" },
  rotate: { icon: "ti-rotate-clockwise", title: "Rotate & flip", sub: "reorient your image" },
  bgremove: { icon: "ti-eraser", title: "Background remove", sub: "isolate the subject" },
  watermark: { icon: "ti-eraser-off", title: "Watermark remove", sub: "paint and inpaint away marks" },
  vtrim: { icon: "ti-scissors", title: "Trim & clip", sub: "cut multiple segments from your video" },
  vconvert: { icon: "ti-transform", title: "Convert format", sub: "change video container and codec" },
  vcompress: {
    icon: "ti-arrows-minimize",
    title: "Compress video",
    sub: "reduce file size while keeping quality usable",
  },
}

export const DEFAULT_TOOL_STATE: ToolState = {
  crop: {
    aspect: "Free",
    width: 1920,
    height: 1080,
    linked: true,
    quality: 85,
    format: "keep",
    region: { x: 0, y: 0, width: 0, height: 0 },
  },
  compress: { preset: "Balanced", quality: 80, stripExif: true },
  convert: { format: "webp", profile: "sRGB", bg: "white" },
  rotate: { rotation: 0, flipH: false, flipV: false, format: "keep" },
  bgremove: { model: "isnet", bg: "transparent", format: "png", brushMode: "off", brushSize: 28 },
  watermark: { brushMode: "paint", brushSize: 32, format: "png" },
  vtrim: {
    clips: [],
    activeClipId: null,
    pendingIn: null,
    pendingOut: null,
    accuracy: "fast",
    format: "keep",
  },
  vconvert: {
    format: "mp4",
    preset: "balanced",
  },
  vcompress: {
    format: "keep",
    preset: "balanced",
  },
}
