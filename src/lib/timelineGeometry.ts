export const MIN_CLIP_DURATION = 0.5

export interface ClipRange {
  start: number
  end: number
}

export function timeToX(time: number, duration: number, trackWidth: number): number {
  if (duration <= 0 || trackWidth <= 0) return 0
  return (time / duration) * trackWidth
}

export function xToTime(x: number, duration: number, trackWidth: number): number {
  if (duration <= 0 || trackWidth <= 0) return 0
  const t = (x / trackWidth) * duration
  return Math.max(0, Math.min(duration, t))
}

export function clampClip(
  start: number,
  end: number,
  duration: number,
  minDuration = MIN_CLIP_DURATION
): ClipRange {
  const maxDur = Math.max(minDuration, duration)
  let s = Math.max(0, Math.min(start, duration))
  let e = Math.max(0, Math.min(end, duration))
  if (e - s < minDuration) {
    if (s + minDuration <= duration) e = s + minDuration
    else {
      e = duration
      s = Math.max(0, e - minDuration)
    }
  }
  if (s > e) [s, e] = [e, s]
  if (e - s < minDuration && maxDur >= minDuration) {
    e = Math.min(duration, s + minDuration)
    s = Math.max(0, e - minDuration)
  }
  return { start: s, end: e }
}

export function snapToFrame(time: number, fps = 30): number {
  if (fps <= 0) return time
  return Math.round(time * fps) / fps
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, seconds)
  const mins = Math.floor(s / 60)
  const secs = Math.floor(s % 60)
  const ms = Math.floor((s % 1) * 100)
  return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`
}

export function clipDuration(clip: ClipRange): number {
  return Math.max(0, clip.end - clip.start)
}

export function tickInterval(duration: number, trackWidth: number): number {
  if (duration <= 0) return 1
  const targetTicks = Math.max(4, Math.floor(trackWidth / 80))
  const raw = duration / targetTicks
  const steps = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]
  return steps.find((s) => s >= raw) ?? steps[steps.length - 1]
}
