import type { VTrimToolState } from "@/constants/tools"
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

function resolveOutputExt(video: LoadedVideo, format: VTrimToolState["format"]): string {
  if (format === "mp4") return "mp4"
  if (format === "webm") return "webm"
  const ext = video.name.split(".").pop()?.toLowerCase()
  if (ext === "mp4" || ext === "webm" || ext === "mov") return ext === "mov" ? "mp4" : ext
  return "mp4"
}

function buildClipFilename(originalName: string, ext: string, index: number): string {
  const base = originalName.replace(/\.[^.]+$/, "") || "imacto-export"
  return `${base}-clip-${index}.${ext}`
}

function codecArgs(accuracy: VTrimToolState["accuracy"], ext: string): string[] {
  if (accuracy === "fast") return ["-c", "copy"]
  if (ext === "webm") return ["-c:v", "libvpx-vp9", "-c:a", "libopus"]
  return ["-c:v", "libx264", "-preset", "fast", "-c:a", "aac"]
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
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
  const ext = resolveOutputExt(video, state.format)
  const inputName = `input.${video.name.split(".").pop()?.toLowerCase() || "mp4"}`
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
        ...codecArgs(state.accuracy, ext),
        "-avoid_negative_ts",
        "make_zero",
        outputName,
      ]

      await ffmpeg.exec(args)

      const data = await ffmpeg.readFile(outputName)
      const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(String(data))
      const copy = new Uint8Array(bytes)
      const blob = new Blob([copy], {
        type: ext === "webm" ? "video/webm" : "video/mp4",
      })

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
