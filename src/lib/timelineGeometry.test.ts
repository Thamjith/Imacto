import { describe, expect, it } from "vitest"
import {
  clampClip,
  clipDuration,
  formatTime,
  snapToFrame,
  timeToX,
  tickInterval,
  xToTime,
} from "@/lib/timelineGeometry"

describe("timeToX / xToTime", () => {
  it("maps time to x proportionally", () => {
    expect(timeToX(5, 10, 200)).toBe(100)
    expect(xToTime(100, 10, 200)).toBe(5)
  })

  it("clamps xToTime to duration bounds", () => {
    expect(xToTime(-10, 10, 200)).toBe(0)
    expect(xToTime(999, 10, 200)).toBe(10)
  })
})

describe("clampClip", () => {
  it("enforces minimum clip duration", () => {
    const { start, end } = clampClip(0, 0.1, 10, 0.5)
    expect(end - start).toBeGreaterThanOrEqual(0.5)
  })

  it("keeps clip within video duration", () => {
    const { start, end } = clampClip(9.8, 10.5, 10)
    expect(start).toBeGreaterThanOrEqual(0)
    expect(end).toBeLessThanOrEqual(10)
  })
})

describe("snapToFrame", () => {
  it("snaps to nearest frame at 30fps", () => {
    expect(snapToFrame(0.034, 30)).toBeCloseTo(0.033, 3)
  })
})

describe("formatTime", () => {
  it("formats mm:ss.ms", () => {
    expect(formatTime(65.5)).toBe("1:05.50")
    expect(formatTime(5)).toBe("0:05.00")
  })
})

describe("clipDuration", () => {
  it("returns end minus start", () => {
    expect(clipDuration({ start: 2, end: 7 })).toBe(5)
  })
})

describe("tickInterval", () => {
  it("picks a sensible tick step", () => {
    expect(tickInterval(60, 400)).toBeGreaterThan(0)
    expect(tickInterval(600, 400)).toBeGreaterThanOrEqual(30)
  })
})
