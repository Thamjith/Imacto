import { describe, expect, it } from "vitest"
import { defaultConvertFormat, estimateVideoConvertKB } from "@/lib/videoExport"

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
