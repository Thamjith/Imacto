import type { VCompressToolState, VConvertToolState, VTrimToolState } from "@/constants/tools"
import { formatFfmpegTime, getFfmpeg, type FfmpegProgress } from "@/lib/ffmpegClient"
import { triggerDownload } from "@/lib/imageExport"
import { formatFileSize } from "@/lib/imageUpload"
import { type LoadedVideo } from "@/lib/videoUpload"

export interface VideoExportProgress {
  clipIndex: number
  clipCount: number
  ffmpeg: FfmpegProgress
}

export interface VideoExportResult {
  clipCount: number
  totalSize: number
  totalSizeLabel: string
}

export interface VideoConvertResult {
  filename: string
  size: number
  sizeLabel: string
}

export type VideoOutputFormat = VConvertToolState["format"]
export type VideoConvertPreset = VConvertToolState["preset"]
export type VideoCompressPreset = VCompressToolState["preset"]
export type VideoCompressFormat = VCompressToolState["format"]

function inputNameForVideo(video: LoadedVideo): string {
  const ext = video.name.split(".").pop()?.toLowerCase() || "mp4"
  return `input.${ext}`
}

function mimeForExt(ext: string): string {
  if (ext === "webm") return "video/webm"
  if (ext === "mov") return "video/quicktime"
  return "video/mp4"
}

function blobFromFfmpegData(data: Uint8Array | string, ext: string): Blob {
  const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(String(data))
  const copy = new Uint8Array(bytes)
  return new Blob([copy], { type: mimeForExt(ext) })
}

function resolveTrimOutputExt(video: LoadedVideo, format: VTrimToolState["format"]): string {
  if (format === "mp4") return "mp4"
  if (format === "webm") return "webm"
  const ext = video.name.split(".").pop()?.toLowerCase()
  if (ext === "mp4" || ext === "webm" || ext === "mov") return ext === "mov" ? "mp4" : ext
  return "mp4"
}

function trimCodecArgs(accuracy: VTrimToolState["accuracy"], ext: string): string[] {
  if (accuracy === "fast") return ["-c", "copy"]
  return convertCodecArgs(ext === "webm" ? "webm" : "mp4", "balanced")
}

export function convertCodecArgs(format: VideoOutputFormat, preset: VideoConvertPreset): string[] {
  const x264Preset = preset === "fast" ? "ultrafast" : preset === "high" ? "slow" : "fast"
  const x264Crf = preset === "high" ? "18" : preset === "balanced" ? "23" : "28"
  const vp9Crf = preset === "high" ? "28" : preset === "balanced" ? "31" : "35"

  if (format === "webm") {
    return [
      "-c:v",
      "libvpx-vp9",
      "-crf",
      vp9Crf,
      "-b:v",
      "0",
      "-c:a",
      "libopus",
      "-b:a",
      "128k",
    ]
  }

  return [
    "-c:v",
    "libx264",
    "-preset",
    x264Preset,
    "-crf",
    x264Crf,
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
  ]
}

function buildClipFilename(originalName: string, ext: string, index: number): string {
  const base = originalName.replace(/\.[^.]+$/, "") || "imacto-export"
  return `${base}-clip-${index}.${ext}`
}

function buildConvertFilename(originalName: string, ext: string): string {
  const base = originalName.replace(/\.[^.]+$/, "") || "imacto-export"
  return `${base}-converted.${ext}`
}

function buildCompressFilename(originalName: string, ext: string): string {
  const base = originalName.replace(/\.[^.]+$/, "") || "imacto-export"
  return `${base}-compressed.${ext}`
}

export function resolveCompressOutputExt(
  video: LoadedVideo,
  format: VideoCompressFormat
): string {
  if (format === "mp4") return "mp4"
  if (format === "webm") return "webm"
  if (format === "mov") return "mov"
  const ext = video.name.split(".").pop()?.toLowerCase()
  if (ext === "mp4" || ext === "webm" || ext === "mov") return ext
  return "mp4"
}

export function compressCodecArgs(ext: string, preset: VideoCompressPreset): string[] {
  const isWebm = ext === "webm"
  const x264Crf = preset === "high" ? "22" : preset === "balanced" ? "28" : "34"
  const vp9Crf = preset === "high" ? "28" : preset === "balanced" ? "34" : "40"
  const x264Preset = preset === "smallest" ? "slow" : "medium"

  const scaleFilter =
    preset === "smallest" ? ["-vf", "scale='min(1280,iw)':-2"] : []

  if (isWebm) {
    return [
      ...scaleFilter,
      "-c:v",
      "libvpx-vp9",
      "-crf",
      vp9Crf,
      "-b:v",
      "0",
      "-c:a",
      "libopus",
      "-b:a",
      "128k",
    ]
  }

  const movflags = ext === "mov" || ext === "mp4" ? ["-movflags", "+faststart"] : []

  return [
    ...scaleFilter,
    "-c:v",
    "libx264",
    "-preset",
    x264Preset,
    "-crf",
    x264Crf,
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    ...movflags,
  ]
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function exportVideoConvert(
  video: LoadedVideo,
  state: VConvertToolState,
  options?: {
    onProgress?: (p: VideoExportProgress) => void
  }
): Promise<VideoConvertResult> {
  const ffmpeg = getFfmpeg()
  const ext = state.format
  const inputName = inputNameForVideo(video)
  const outputName = `output.${ext}`
  const { fetchFile } = await import("@ffmpeg/util")

  await ffmpeg.writeFile(inputName, await fetchFile(video.file))

  options?.onProgress?.({
    clipIndex: 1,
    clipCount: 1,
    ffmpeg: { phase: "process", ratio: 0, label: "Converting" },
  })

  try {
    await ffmpeg.exec(["-i", inputName, ...convertCodecArgs(state.format, state.preset), outputName])

    const data = await ffmpeg.readFile(outputName)
    const blob = blobFromFfmpegData(
      data instanceof Uint8Array ? data : String(data),
      ext
    )
    const filename = buildConvertFilename(video.name, ext)
    triggerDownload(blob, filename)

    return {
      filename,
      size: blob.size,
      sizeLabel: formatFileSize(blob.size),
    }
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {})
    await ffmpeg.deleteFile(outputName).catch(() => {})
  }
}

export async function exportVideoClips(
  video: LoadedVideo,
  state: VTrimToolState,
  options?: {
    onProgress?: (p: VideoExportProgress) => void
  }
): Promise<VideoExportResult> {
  const clips = state.clips
  if (!clips.length) throw new Error("Add at least one clip before exporting.")

  const ffmpeg = getFfmpeg()
  const ext = resolveTrimOutputExt(video, state.format)
  const inputName = inputNameForVideo(video)
  const { fetchFile } = await import("@ffmpeg/util")

  await ffmpeg.writeFile(inputName, await fetchFile(video.file))

  let totalSize = 0

  try {
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i]
      const outputName = `clip_${i}.${ext}`

      options?.onProgress?.({
        clipIndex: i + 1,
        clipCount: clips.length,
        ffmpeg: { phase: "process", ratio: 0, label: `Clip ${i + 1} of ${clips.length}` },
      })

      const args = [
        "-ss",
        formatFfmpegTime(clip.start),
        "-to",
        formatFfmpegTime(clip.end),
        "-i",
        inputName,
        ...trimCodecArgs(state.accuracy, ext),
        "-avoid_negative_ts",
        "make_zero",
        outputName,
      ]

      await ffmpeg.exec(args)

      const data = await ffmpeg.readFile(outputName)
      const blob = blobFromFfmpegData(
        data instanceof Uint8Array ? data : String(data),
        ext
      )

      totalSize += blob.size
      triggerDownload(blob, buildClipFilename(video.name, ext, i + 1))
      await ffmpeg.deleteFile(outputName)

      if (i < clips.length - 1) await delay(400)
    }
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {})
  }

  return {
    clipCount: clips.length,
    totalSize,
    totalSizeLabel: formatFileSize(totalSize),
  }
}

export function estimateClipExportKB(
  videoSize: number,
  clipDuration: number,
  totalDuration: number,
  accuracy: VTrimToolState["accuracy"]
): number {
  if (totalDuration <= 0) return 0
  const ratio = clipDuration / totalDuration
  const base = videoSize / 1024
  if (accuracy === "fast") return Math.round(base * ratio)
  return Math.round(base * ratio * 0.85)
}

export function estimateVideoConvertKB(videoSize: number, preset: VideoConvertPreset): number {
  const base = videoSize / 1024
  if (preset === "high") return Math.round(base * 1.1)
  if (preset === "fast") return Math.round(base * 0.65)
  return Math.round(base * 0.85)
}

export function estimateVideoCompressKB(videoSize: number, preset: VideoCompressPreset): number {
  const base = videoSize / 1024
  if (preset === "high") return Math.round(base * 0.75)
  if (preset === "smallest") return Math.round(base * 0.38)
  return Math.round(base * 0.55)
}

export async function exportVideoCompress(
  video: LoadedVideo,
  state: VCompressToolState,
  options?: {
    onProgress?: (p: VideoExportProgress) => void
  }
): Promise<VideoConvertResult> {
  const ffmpeg = getFfmpeg()
  const ext = resolveCompressOutputExt(video, state.format)
  const inputName = inputNameForVideo(video)
  const outputName = `output.${ext}`
  const { fetchFile } = await import("@ffmpeg/util")

  await ffmpeg.writeFile(inputName, await fetchFile(video.file))

  options?.onProgress?.({
    clipIndex: 1,
    clipCount: 1,
    ffmpeg: { phase: "process", ratio: 0, label: "Compressing" },
  })

  try {
    await ffmpeg.exec(["-i", inputName, ...compressCodecArgs(ext, state.preset), outputName])

    const data = await ffmpeg.readFile(outputName)
    const blob = blobFromFfmpegData(
      data instanceof Uint8Array ? data : String(data),
      ext
    )
    const filename = buildCompressFilename(video.name, ext)
    triggerDownload(blob, filename)

    return {
      filename,
      size: blob.size,
      sizeLabel: formatFileSize(blob.size),
    }
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {})
    await ffmpeg.deleteFile(outputName).catch(() => {})
  }
}

export function defaultConvertFormat(sourceLabel: string): VideoOutputFormat {
  const normalized = sourceLabel.toLowerCase()
  if (normalized === "webm") return "mp4"
  if (normalized === "mov") return "mp4"
  return "webm"
}
