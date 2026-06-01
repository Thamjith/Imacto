import { formatFileSize } from "@/lib/imageUpload"

const MAX_BYTES = 25 * 1024 * 1024

const ACCEPTED_MIME = new Set<string>(["video/mp4", "video/webm", "video/quicktime"])

const EXT_TO_MIME: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  qt: "video/quicktime",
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
  const type = file.type?.toLowerCase()
  if (type) {
    if (ACCEPTED_MIME.has(type)) return type
    if (type.startsWith("video/")) return type
    if (type === "application/mp4") return "video/mp4"
  }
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
    let settled = false

    const timeout = window.setTimeout(() => {
      if (settled) return
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) succeed()
      else fail("Could not read video metadata. The file may be corrupted or unsupported.")
    }, 8000)

    const fail = (message: string) => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      URL.revokeObjectURL(objectUrl)
      reject(new Error(message))
    }

    const succeed = () => {
      if (settled) return
      if (video.videoWidth <= 0 || video.videoHeight <= 0) return

      settled = true
      window.clearTimeout(timeout)
      const duration =
        Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0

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

    video.onloadedmetadata = succeed
    video.ondurationchange = succeed
    video.onloadeddata = succeed
    video.onerror = () => fail("Could not read video. The file may be corrupted.")

    video.src = objectUrl
  })
}

export function revokeVideoUrl(objectUrl?: string | null): void {
  if (objectUrl) URL.revokeObjectURL(objectUrl)
}
