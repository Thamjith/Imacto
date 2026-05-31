import type { VideoClip } from "@/constants/tools"

export function createClipFromPending(
  pendingIn: number | null,
  pendingOut: number | null,
  duration: number,
  existingCount: number
): VideoClip | null {
  if (pendingIn === null || pendingOut === null) return null
  const start = Math.min(pendingIn, pendingOut)
  const end = Math.max(pendingIn, pendingOut)
  if (end - start < 0.5) return null
  return {
    id: crypto.randomUUID(),
    start: Math.max(0, start),
    end: Math.min(duration, end),
    label: `Clip ${existingCount + 1}`,
  }
}
