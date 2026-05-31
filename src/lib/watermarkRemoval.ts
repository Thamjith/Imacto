import { formatFileSize, type LoadedImage } from "@/lib/imageUpload"
import { triggerDownload, type ExportResult } from "@/lib/imageExport"
import { createModelStore, type DownloadProgress } from "@/lib/mlModelStore"

const STORE_KEY = "imacto.wmmodel.v1"
const CACHE_NAME = "imacto-wm-model-v1"
const MODEL_URL = "https://huggingface.co/Carve/LaMa-ONNX/resolve/main/lama_fp32.onnx"
const MODEL_VERSION = "1.0.0"
const MODEL_SIZE = 512
const ORT_VERSION = "1.21.0"

export const MODEL_REPO_URL = "https://github.com/advimman/lama"
export const MODEL_SIZE_LABEL = "~208 MB"

export type { DownloadProgress }

export interface WmModelStatus {
  consented: boolean
  downloaded: boolean
  version: string | null
  downloadedAt: number | null
}

export interface WatermarkExportState {
  format?: string
}

const store = createModelStore(STORE_KEY)

let sessionPromise: Promise<import("onnxruntime-web").InferenceSession> | null = null

export function getModelStatus(): WmModelStatus {
  return store.getStatus()
}

export function forgetModel(): void {
  store.forget()
  sessionPromise = null
  caches.delete(CACHE_NAME).catch(() => {})
}

export async function fetchLatestModelVersion(): Promise<string | null> {
  return MODEL_VERSION
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("Could not load the image."))
    img.src = src
  })
}

async function fetchModelBuffer(onProgress?: (progress: DownloadProgress) => void): Promise<ArrayBuffer> {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(MODEL_URL)
  if (cached) {
    onProgress?.({ phase: "fetch", ratio: 1, label: "Model loaded from cache" })
    return cached.arrayBuffer()
  }

  const res = await fetch(MODEL_URL)
  if (!res.ok) throw new Error("Could not download the inpainting model.")

  const contentLength = Number(res.headers.get("content-length") ?? 0)
  const reader = res.body?.getReader()
  if (!reader) return res.arrayBuffer()

  const chunks: Uint8Array[] = []
  let received = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.length
    onProgress?.({
      phase: "fetch",
      ratio: contentLength > 0 ? received / contentLength : 0,
      label: "Downloading model",
    })
  }

  const buffer = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    buffer.set(chunk, offset)
    offset += chunk.length
  }

  await cache.put(MODEL_URL, new Response(buffer))
  onProgress?.({ phase: "fetch", ratio: 1, label: "Model downloaded" })
  return buffer.buffer
}

async function getSession(onProgress?: (progress: DownloadProgress) => void) {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await import("onnxruntime-web")
      ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`

      onProgress?.({ phase: "compute", ratio: 0, label: "Preparing model" })
      const buffer = await fetchModelBuffer(onProgress)
      const session = await ort.InferenceSession.create(buffer, {
        executionProviders: ["wasm"],
      })
      onProgress?.({ phase: "compute", ratio: 1, label: "Model ready" })
      return session
    })()
  }
  return sessionPromise
}

export async function downloadModel(onProgress?: (progress: DownloadProgress) => void): Promise<string> {
  await getSession(onProgress)
  store.write({
    consented: true,
    version: MODEL_VERSION,
    downloadedAt: Date.now(),
  })
  return MODEL_VERSION
}

function imageToTensor(imageData: ImageData): Float32Array {
  const { width, height, data } = imageData
  const planeSize = width * height
  const tensor = new Float32Array(3 * planeSize)

  for (let i = 0; i < planeSize; i += 1) {
    const px = i * 4
    tensor[i] = data[px] / 255
    tensor[planeSize + i] = data[px + 1] / 255
    tensor[2 * planeSize + i] = data[px + 2] / 255
  }
  return tensor
}

function maskToTensor(imageData: ImageData): Float32Array {
  const { width, height, data } = imageData
  const tensor = new Float32Array(width * height)

  for (let i = 0; i < width * height; i += 1) {
    const px = i * 4
    tensor[i] = data[px] > 127 ? 1 : 0
  }
  return tensor
}

function hasMaskPixels(maskCanvas: HTMLCanvasElement): boolean {
  const ctx = maskCanvas.getContext("2d")
  if (!ctx) return false
  const { data } = ctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height)
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 127) return true
  }
  return false
}

function normalizeChannel(value: number): number {
  if (value <= 1) return Math.min(255, Math.max(0, Math.round(value * 255)))
  return Math.min(255, Math.max(0, Math.round(value)))
}

export async function runWatermarkRemoval(
  image: LoadedImage,
  maskCanvas: HTMLCanvasElement,
  onProgress?: (progress: DownloadProgress) => void
): Promise<Blob> {
  if (!hasMaskPixels(maskCanvas)) {
    throw new Error("Paint over the watermark area before removing.")
  }

  const ort = await import("onnxruntime-web")
  const session = await getSession(onProgress)

  onProgress?.({ phase: "compute", ratio: 0.1, label: "Removing watermark" })

  const img = await loadImageElement(image.objectUrl)

  const imageCanvas = document.createElement("canvas")
  imageCanvas.width = image.width
  imageCanvas.height = image.height
  const imageCtx = imageCanvas.getContext("2d")
  if (!imageCtx) throw new Error("Canvas is not available.")
  imageCtx.drawImage(img, 0, 0)

  const modelCanvas = document.createElement("canvas")
  modelCanvas.width = MODEL_SIZE
  modelCanvas.height = MODEL_SIZE
  const modelCtx = modelCanvas.getContext("2d")
  if (!modelCtx) throw new Error("Canvas is not available.")
  modelCtx.drawImage(imageCanvas, 0, 0, MODEL_SIZE, MODEL_SIZE)
  const modelImageData = modelCtx.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE)

  const maskModelCanvas = document.createElement("canvas")
  maskModelCanvas.width = MODEL_SIZE
  maskModelCanvas.height = MODEL_SIZE
  const maskModelCtx = maskModelCanvas.getContext("2d")
  if (!maskModelCtx) throw new Error("Canvas is not available.")
  maskModelCtx.drawImage(maskCanvas, 0, 0, MODEL_SIZE, MODEL_SIZE)
  const modelMaskData = maskModelCtx.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE)

  const imageTensor = new ort.Tensor("float32", imageToTensor(modelImageData), [1, 3, MODEL_SIZE, MODEL_SIZE])
  const maskTensor = new ort.Tensor("float32", maskToTensor(modelMaskData), [1, 1, MODEL_SIZE, MODEL_SIZE])

  onProgress?.({ phase: "compute", ratio: 0.35, label: "Removing watermark" })
  const results = await session.run({ image: imageTensor, mask: maskTensor })
  const outputKey = Object.keys(results)[0]
  const output = results[outputKey]
  const outData = output.data as Float32Array
  const planeSize = MODEL_SIZE * MODEL_SIZE

  onProgress?.({ phase: "compute", ratio: 0.7, label: "Removing watermark" })

  const inpaintedModel = document.createElement("canvas")
  inpaintedModel.width = MODEL_SIZE
  inpaintedModel.height = MODEL_SIZE
  const inpaintedCtx = inpaintedModel.getContext("2d")
  if (!inpaintedCtx) throw new Error("Canvas is not available.")
  const inpaintedData = inpaintedCtx.createImageData(MODEL_SIZE, MODEL_SIZE)

  for (let i = 0; i < planeSize; i += 1) {
    const px = i * 4
    inpaintedData.data[px] = normalizeChannel(outData[i])
    inpaintedData.data[px + 1] = normalizeChannel(outData[planeSize + i])
    inpaintedData.data[px + 2] = normalizeChannel(outData[2 * planeSize + i])
    inpaintedData.data[px + 3] = 255
  }
  inpaintedCtx.putImageData(inpaintedData, 0, 0)

  const inpaintedFull = document.createElement("canvas")
  inpaintedFull.width = image.width
  inpaintedFull.height = image.height
  const inpaintedFullCtx = inpaintedFull.getContext("2d")
  if (!inpaintedFullCtx) throw new Error("Canvas is not available.")
  inpaintedFullCtx.drawImage(inpaintedModel, 0, 0, image.width, image.height)

  const maskCtx = maskCanvas.getContext("2d")
  if (!maskCtx) throw new Error("Canvas is not available.")
  const fullMaskData = maskCtx.getImageData(0, 0, image.width, image.height)
  const originalData = imageCtx.getImageData(0, 0, image.width, image.height)
  const inpaintedFullData = inpaintedFullCtx.getImageData(0, 0, image.width, image.height)

  const resultCanvas = document.createElement("canvas")
  resultCanvas.width = image.width
  resultCanvas.height = image.height
  const resultCtx = resultCanvas.getContext("2d")
  if (!resultCtx) throw new Error("Canvas is not available.")
  const resultData = resultCtx.createImageData(image.width, image.height)

  for (let i = 0; i < image.width * image.height; i += 1) {
    const px = i * 4
    const masked = fullMaskData.data[px] > 127
    const source = masked ? inpaintedFullData : originalData
    resultData.data[px] = source.data[px]
    resultData.data[px + 1] = source.data[px + 1]
    resultData.data[px + 2] = source.data[px + 2]
    resultData.data[px + 3] = 255
  }
  resultCtx.putImageData(resultData, 0, 0)

  onProgress?.({ phase: "compute", ratio: 1, label: "Done" })

  return new Promise((resolve, reject) => {
    resultCanvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode result."))),
      "image/png"
    )
  })
}

export async function previewWatermarkRemoval(
  image: LoadedImage,
  maskCanvas: HTMLCanvasElement,
  onProgress?: (progress: DownloadProgress) => void
): Promise<string> {
  const blob = await runWatermarkRemoval(image, maskCanvas, onProgress)
  return URL.createObjectURL(blob)
}

export async function exportWatermarkRemoval(
  resultUrl: string,
  image: LoadedImage,
  state: WatermarkExportState
): Promise<ExportResult> {
  const img = await loadImageElement(resultUrl)
  const format = state.format === "webp" ? "webp" : "png"
  const mime = format === "webp" ? "image/webp" : "image/png"

  const canvas = document.createElement("canvas")
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas is not available.")
  ctx.drawImage(img, 0, 0)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Export failed: could not encode image."))),
      mime,
      format === "webp" ? 0.92 : undefined
    )
  })

  const base = image.name.replace(/\.[^.]+$/, "") || "imacto-export"
  const filename = `${base}-nowm.${format}`
  triggerDownload(blob, filename)

  return {
    filename,
    size: blob.size,
    sizeLabel: formatFileSize(blob.size),
    width: image.width,
    height: image.height,
  }
}
