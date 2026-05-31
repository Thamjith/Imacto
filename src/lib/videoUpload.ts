import { formatFileSize } from "@/lib/imageUpload"

const MAX_BYTES = 25 * 1024 * 1024

const ACCEPTED_MIME = new Set<string>(["video/mp4", "video/webm", "video/quicktime"])

const EXT_TO_MIME: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
}

export const VIDEO_ACCEPT = "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"

export interface LoadedVideo {
  file: File
  objectUrl: string
  duration: number
  width: number
  height: number
  name: string
  size: number
  sizeLabel: string
  formatLabel: string
  mimeType: string
}

export interface ValidationResult {
  ok: boolean
  error?: string
}

export function formatLabelFromVideoFile(file: File): string {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  const map: Record<string, string> = {
    mp4: "MP4",
    webm: "WEBM",
    mov: "MOV",
  }
  return (map[ext] ?? ext.toUpperCase()) || "VIDEO"
}

function mimeFromFile(file: File): string | null {
  if (file.type && ACCEPTED_MIME.has(file.type)) return file.type
  const ext = file.name.split(".").pop()?.toLowerCase()
  return ext ? (EXT_TO_MIME[ext] ?? null) : null
}

export function validateVideoFile(file: File | null | undefined): ValidationResult {
  if (!file) return { ok: false, error: "No file selected." }
  if (!mimeFromFile(file))
    return { ok: false, error: "Unsupported format. Use MP4, WebM, or MOV." }
  if (file.size > MAX_BYTES) return { ok: false, error: "File exceeds 25 MB limit." }
  return { ok: true }
}

export function isVideoFile(file: File): boolean {
  return validateVideoFile(file).ok
}

export function loadVideoFromFile(file: File): Promise<LoadedVideo> {
  const validation = validateVideoFile(file)
  if (!validation.ok) return Promise.reject(new Error(validation.error))

  const objectUrl = URL.createObjectURL(file)

  return new Promise((resolve, reject) => {
    const video = document.createElement("video")
    video.preload = "metadata"

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0
      if (duration <= 0) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error("Could not read video duration. The file may be corrupted."))
        return
      }
      resolve({
        file,
        objectUrl,
        duration,
        width: video.videoWidth,
        height: video.videoHeight,
        name: file.name,
        size: file.size,
        sizeLabel: formatFileSize(file.size),
        formatLabel: formatLabelFromVideoFile(file),
        mimeType: file.type || mimeFromFile(file) || "",
      })
    }

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error("Could not read video. The file may be corrupted."))
    }

    video.src = objectUrl
  })
}

export function revokeVideoUrl(objectUrl?: string | null): void {
  if (objectUrl) URL.revokeObjectURL(objectUrl)
}
