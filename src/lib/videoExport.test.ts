import { describe, expect, it } from "vitest"
import {
  compressCodecArgs,
  defaultConvertFormat,
  estimateVideoCompressKB,
  estimateVideoConvertKB,
  resolveCompressOutputExt,
} from "@/lib/videoExport"
import type { LoadedVideo } from "@/lib/videoUpload"

function mockVideo(name: string): LoadedVideo {
  return {
    file: new File([], name),
    objectUrl: "",
    duration: 10,
    width: 1920,
    height: 1080,
    name,
    size: 5_000_000,
    sizeLabel: "4.8 MB",
    formatLabel: "MP4",
    mimeType: "video/mp4",
  }
}

describe("defaultConvertFormat", () => {
  it("suggests mp4 for webm and mov sources", () => {
    expect(defaultConvertFormat("WEBM")).toBe("mp4")
    expect(defaultConvertFormat("MOV")).toBe("mp4")
  })

  it("suggests webm for mp4 sources", () => {
    expect(defaultConvertFormat("MP4")).toBe("webm")
  })
})

describe("estimateVideoConvertKB", () => {
  it("returns smaller estimate for fast preset", () => {
    const high = estimateVideoConvertKB(10_000_000, "high")
    const fast = estimateVideoConvertKB(10_000_000, "fast")
    expect(fast).toBeLessThan(high)
  })
})

describe("resolveCompressOutputExt", () => {
  it("keeps source extension when format is keep", () => {
    expect(resolveCompressOutputExt(mockVideo("clip.webm"), "keep")).toBe("webm")
    expect(resolveCompressOutputExt(mockVideo("clip.mov"), "keep")).toBe("mov")
    expect(resolveCompressOutputExt(mockVideo("clip.mp4"), "keep")).toBe("mp4")
  })

  it("uses override format when not keep", () => {
    expect(resolveCompressOutputExt(mockVideo("clip.mp4"), "webm")).toBe("webm")
    expect(resolveCompressOutputExt(mockVideo("clip.webm"), "mov")).toBe("mov")
  })

  it("defaults to mp4 for unknown source extension", () => {
    expect(resolveCompressOutputExt(mockVideo("clip.avi"), "keep")).toBe("mp4")
  })
})

describe("estimateVideoCompressKB", () => {
  it("returns smallest estimate for smallest preset", () => {
    const high = estimateVideoCompressKB(10_000_000, "high")
    const balanced = estimateVideoCompressKB(10_000_000, "balanced")
    const smallest = estimateVideoCompressKB(10_000_000, "smallest")
    expect(smallest).toBeLessThan(balanced)
    expect(balanced).toBeLessThan(high)
  })
})

describe("compressCodecArgs", () => {
  it("includes scale filter for smallest preset", () => {
    const args = compressCodecArgs("mp4", "smallest")
    expect(args).toContain("-vf")
    expect(args.join(" ")).toContain("scale")
  })

  it("omits scale filter for balanced preset", () => {
    const args = compressCodecArgs("mp4", "balanced")
    expect(args).not.toContain("-vf")
  })
})
