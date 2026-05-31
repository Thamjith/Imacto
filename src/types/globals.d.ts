declare module "*.css"

declare module "onnxruntime-web" {
  export class InferenceSession {
    static create(
      buffer: ArrayBuffer,
      options?: { executionProviders?: string[] }
    ): Promise<InferenceSession>
    run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>>
  }

  export class Tensor {
    constructor(type: string, data: Float32Array, dims: number[])
    data: Float32Array | Uint8Array
  }

  export const env: {
    wasm: {
      wasmPaths: string
    }
  }
}

interface Performance {
  memory?: {
    usedJSHeapSize: number
    totalJSHeapSize: number
    jsHeapSizeLimit: number
  }
}

interface Navigator {
  deviceMemory?: number
}
