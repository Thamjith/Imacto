import { describe, expect, it } from "vitest"
import { isVideoFile, validateVideoFile } from "@/lib/videoUpload"

function mockFile(name: string, type: string, size = 1024): File {
  return new File([new Uint8Array(size)], name, { type })
}

describe("validateVideoFile", () => {
  it("accepts mp4 by extension when MIME is empty", () => {
    expect(validateVideoFile(mockFile("clip.mp4", "")).ok).toBe(true)
  })

  it("accepts common non-canonical video MIME types", () => {
    expect(validateVideoFile(mockFile("clip.mp4", "video/x-m4v")).ok).toBe(true)
    expect(validateVideoFile(mockFile("clip.mp4", "application/mp4")).ok).toBe(true)
  })

  it("rejects image files", () => {
    const result = validateVideoFile(mockFile("photo.jpg", "image/jpeg"))
    expect(result.ok).toBe(false)
    expect(result.error).toContain("MP4")
  })
})

describe("isVideoFile", () => {
  it("matches validateVideoFile", () => {
    expect(isVideoFile(mockFile("a.webm", "video/webm"))).toBe(true)
    expect(isVideoFile(mockFile("a.png", "image/png"))).toBe(false)
  })
})
