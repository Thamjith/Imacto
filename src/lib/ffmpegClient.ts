const STORE_KEY = "imacto.ffmpeg.v1"
const CORE_VERSION = "0.12.6"
const CORE_BASE = `https://unpkg.com/@ffmpeg/core@${CORE_VERSION}/dist/esm`

export const FFMPEG_SIZE_LABEL = "~31 MB"
export const FFMPEG_REPO_URL = "https://github.com/ffmpegwasm/ffmpeg.wasm"

export interface FfmpegStatus {
  consented: boolean
  loaded: boolean
  loading: boolean
  downloadedAt: number | null
}

export interface FfmpegProgress {
  phase: "load" | "process"
  ratio: number
  label: string
}

interface FfmpegStore {
  consented: boolean
  downloadedAt: number | null
}

let ffmpegInstance: import("@ffmpeg/ffmpeg").FFmpeg | null = null
let loadPromise: Promise<void> | null = null

function readStore(): FfmpegStore {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return { consented: false, downloadedAt: null }
    const parsed = JSON.parse(raw) as Partial<FfmpegStore>
    return {
      consented: Boolean(parsed.consented),
      downloadedAt: parsed.downloadedAt ?? null,
    }
  } catch {
    return { consented: false, downloadedAt: null }
  }
}

function writeStore(patch: Partial<FfmpegStore>): void {
  const next = { ...readStore(), ...patch }
  localStorage.setItem(STORE_KEY, JSON.stringify(next))
}

export function getFfmpegStatus(): FfmpegStatus {
  const store = readStore()
  return {
    consented: store.consented,
    loaded: ffmpegInstance?.loaded ?? false,
    loading: loadPromise !== null && !(ffmpegInstance?.loaded ?? false),
    downloadedAt: store.downloadedAt,
  }
}

export function consentFfmpeg(): void {
  writeStore({ consented: true })
}

export function forgetFfmpeg(): void {
  writeStore({ consented: false, downloadedAt: null })
  ffmpegInstance = null
  loadPromise = null
}

export async function loadFfmpeg(onProgress?: (p: FfmpegProgress) => void): Promise<void> {
  if (ffmpegInstance?.loaded) return
  if (loadPromise) return loadPromise

  consentFfmpeg()

  loadPromise = (async () => {
    onProgress?.({ phase: "load", ratio: 0.05, label: "Loading FFmpeg" })

    const { FFmpeg } = await import("@ffmpeg/ffmpeg")
    const { toBlobURL } = await import("@ffmpeg/util")

    const ffmpeg = new FFmpeg()
    ffmpeg.on("progress", ({ progress }) => {
      onProgress?.({
        phase: "process",
        ratio: Math.min(1, Math.max(0, progress)),
        label: "Processing",
      })
    })

    onProgress?.({ phase: "load", ratio: 0.15, label: "Fetching WASM core" })

    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm"),
    })

    ffmpegInstance = ffmpeg
    writeStore({ downloadedAt: Date.now() })
    onProgress?.({ phase: "load", ratio: 1, label: "FFmpeg ready" })
  })()

  try {
    await loadPromise
  } catch (err) {
    loadPromise = null
    ffmpegInstance = null
    throw err
  }
}

export function getFfmpeg(): import("@ffmpeg/ffmpeg").FFmpeg {
  if (!ffmpegInstance?.loaded) throw new Error("FFmpeg is not loaded.")
  return ffmpegInstance
}

export function formatFfmpegTime(seconds: number): string {
  return seconds.toFixed(3)
}
