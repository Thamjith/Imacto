import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"
import type { VideoClip } from "@/constants/tools"
import {
  clampClip,
  formatTime,
  tickInterval,
  timeToX,
  xToTime,
} from "@/lib/timelineGeometry"
import { cn } from "@/lib/utils"

type TimelineHandle = "playhead" | "in" | "out" | "move-clip"

interface DragState {
  handle: TimelineHandle
  startX: number
  startClipStart: number
  startClipEnd: number
}

interface TimelineProps {
  duration: number
  currentTime: number
  clips: VideoClip[]
  activeClipId: string | null
  pendingIn: number | null
  pendingOut: number | null
  onSeek: (time: number) => void
  onActiveClipChange: (start: number, end: number) => void
  onTrackClick: (time: number) => void
}

export function Timeline({
  duration,
  currentTime,
  clips,
  activeClipId,
  pendingIn,
  pendingOut,
  onSeek,
  onActiveClipChange,
  onTrackClick,
}: TimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [trackWidth, setTrackWidth] = useState(400)
  const dragRef = useRef<DragState | null>(null)
  const onSeekRef = useRef(onSeek)
  const onActiveClipChangeRef = useRef(onActiveClipChange)
  const onTrackClickRef = useRef(onTrackClick)

  useEffect(() => {
    onSeekRef.current = onSeek
    onActiveClipChangeRef.current = onActiveClipChange
    onTrackClickRef.current = onTrackClick
  }, [onSeek, onActiveClipChange, onTrackClick])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const update = () => setTrackWidth(el.clientWidth || 400)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current
      const track = trackRef.current
      if (!drag || !track) return

      const rect = track.getBoundingClientRect()
      const w = rect.width
      const dx = e.clientX - drag.startX
      const dt = (dx / w) * duration

      if (drag.handle === "playhead") {
        const x = e.clientX - rect.left
        onSeekRef.current(xToTime(x, duration, w))
        return
      }

      if (drag.handle === "move-clip") {
        const len = drag.startClipEnd - drag.startClipStart
        let start = drag.startClipStart + dt
        let end = drag.startClipEnd + dt
        if (start < 0) {
          end -= start
          start = 0
        }
        if (end > duration) {
          start -= end - duration
          end = duration
        }
        const clamped = clampClip(start, end, duration)
        if (clamped.end - clamped.start >= len - 0.001) {
          onActiveClipChangeRef.current(clamped.start, clamped.end)
        }
        return
      }

      if (drag.handle === "in") {
        const clamped = clampClip(drag.startClipStart + dt, drag.startClipEnd, duration)
        onActiveClipChangeRef.current(clamped.start, clamped.end)
        return
      }

      if (drag.handle === "out") {
        const clamped = clampClip(drag.startClipStart, drag.startClipEnd + dt, duration)
        onActiveClipChangeRef.current(clamped.start, clamped.end)
      }
    }

    const onPointerUp = () => {
      dragRef.current = null
    }

    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
    }
  }, [duration])

  const startDrag = useCallback(
    (handle: TimelineHandle, e: ReactPointerEvent, clip?: VideoClip) => {
      e.preventDefault()
      e.stopPropagation()
      dragRef.current = {
        handle,
        startX: e.clientX,
        startClipStart: clip?.start ?? 0,
        startClipEnd: clip?.end ?? duration,
      }
    },
    [duration]
  )

  const ticks = duration > 0 ? tickInterval(duration, trackWidth) : 1
  const tickCount = duration > 0 ? Math.ceil(duration / ticks) : 0

  const seekByKey = useCallback(
    (delta: number) => {
      const next = Math.max(0, Math.min(duration, currentTime + delta))
      onSeekRef.current(next)
    },
    [currentTime, duration]
  )

  const onTrackKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (duration <= 0) return
      const step = e.shiftKey ? 5 : 1
      if (e.key === "ArrowLeft") {
        e.preventDefault()
        seekByKey(-step)
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        seekByKey(step)
      } else if (e.key === "Home") {
        e.preventDefault()
        onSeekRef.current(0)
      } else if (e.key === "End") {
        e.preventDefault()
        onSeekRef.current(duration)
      }
    },
    [duration, seekByKey]
  )

  return (
    <div className="video-timeline" role="group" aria-label="Video timeline">
      <div className="video-timeline-ruler" aria-hidden="true">
        {Array.from({ length: tickCount + 1 }, (_, i) => {
          const t = i * ticks
          if (t > duration) return null
          return (
            <span
              key={t}
              className="video-timeline-tick"
              style={{ left: `${(t / duration) * 100}%` }}
            >
              {formatTime(t)}
            </span>
          )
        })}
      </div>
      <div
        ref={trackRef}
        className="video-timeline-track"
        role="slider"
        tabIndex={0}
        aria-label="Playhead position"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration * 10) / 10}
        aria-valuenow={Math.round(currentTime * 10) / 10}
        aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
        onKeyDown={onTrackKeyDown}
        onClick={(e) => {
          if (dragRef.current) return
          const rect = e.currentTarget.getBoundingClientRect()
          const x = e.clientX - rect.left
          onTrackClickRef.current(xToTime(x, duration, rect.width))
        }}
      >
        {clips.map((clip, i) => {
          const isActive = clip.id === activeClipId
          const left = (clip.start / duration) * 100
          const width = ((clip.end - clip.start) / duration) * 100
          return (
            <div
              key={clip.id}
              className={cn("video-timeline-clip", isActive && "video-timeline-clip-active")}
              style={{ left: `${left}%`, width: `${width}%` }}
              onPointerDown={(e) => isActive && startDrag("move-clip", e, clip)}
            >
              <span className="video-timeline-clip-label">{clip.label ?? `Clip ${i + 1}`}</span>
              {isActive ? (
                <>
                  <div
                    className="video-timeline-handle video-timeline-handle-in"
                    onPointerDown={(e) => startDrag("in", e, clip)}
                  />
                  <div
                    className="video-timeline-handle video-timeline-handle-out"
                    onPointerDown={(e) => startDrag("out", e, clip)}
                  />
                </>
              ) : null}
            </div>
          )
        })}

        {pendingIn !== null && pendingOut !== null && pendingOut > pendingIn ? (
          <div
            className="video-timeline-pending"
            style={{
              left: `${(pendingIn / duration) * 100}%`,
              width: `${((pendingOut - pendingIn) / duration) * 100}%`,
            }}
          />
        ) : null}

        <div
          className="video-timeline-playhead"
          style={{ left: `${timeToX(currentTime, duration, 100)}%` }}
          onPointerDown={(e) => startDrag("playhead", e)}
          aria-hidden="true"
        />
      </div>
      <div className="video-timeline-meta" aria-live="off">
        <span>{formatTime(currentTime)}</span>
        <span className="sep">/</span>
        <span>{formatTime(duration)}</span>
        {pendingIn !== null ? (
          <>
            <span className="sep">·</span>
            <span>In {formatTime(pendingIn)}</span>
          </>
        ) : null}
        {pendingOut !== null ? (
          <>
            <span className="sep">·</span>
            <span>Out {formatTime(pendingOut)}</span>
          </>
        ) : null}
      </div>
    </div>
  )
}
