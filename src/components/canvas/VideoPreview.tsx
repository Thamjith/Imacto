import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import type { VTrimToolState } from "@/constants/tools"
import { formatTime } from "@/lib/timelineGeometry"
import { type LoadedVideo } from "@/lib/videoUpload"
import { Timeline } from "./Timeline"

interface VideoPreviewProps {
  video: LoadedVideo
  mode?: "trim" | "playback"
  vtrimState?: VTrimToolState
  onVtrimChange?: (patch: Partial<VTrimToolState>) => void
  onUpdateActiveClip?: (start: number, end: number) => void
}

export function VideoPreview({
  video,
  mode = "trim",
  vtrimState,
  onVtrimChange,
  onUpdateActiveClip,
}: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const isTrim = mode === "trim" && vtrimState && onVtrimChange && onUpdateActiveClip

  const seek = useCallback(
    (time: number) => {
      const el = videoRef.current
      if (!el) return
      const t = Math.max(0, Math.min(video.duration, time))
      el.currentTime = t
      setCurrentTime(t)
    },
    [video.duration]
  )

  useEffect(() => {
    const el = videoRef.current
    if (!el) return

    const onTimeUpdate = () => setCurrentTime(el.currentTime)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => setPlaying(false)

    el.addEventListener("timeupdate", onTimeUpdate)
    el.addEventListener("play", onPlay)
    el.addEventListener("pause", onPause)
    el.addEventListener("ended", onEnded)
    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate)
      el.removeEventListener("play", onPlay)
      el.removeEventListener("pause", onPause)
      el.removeEventListener("ended", onEnded)
    }
  }, [video.objectUrl])

  useEffect(() => {
    if (!isTrim || !onVtrimChange) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const el = videoRef.current
      if (!el) return

      if (e.code === "Space") {
        e.preventDefault()
        if (el.paused) void el.play()
        else el.pause()
      }
      if (e.key === "i" || e.key === "I") {
        onVtrimChange({ pendingIn: el.currentTime })
      }
      if (e.key === "o" || e.key === "O") {
        onVtrimChange({ pendingOut: el.currentTime })
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isTrim, onVtrimChange])

  useEffect(() => {
    if (isTrim) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code !== "Space") return
      const el = videoRef.current
      if (!el) return
      e.preventDefault()
      if (el.paused) void el.play()
      else el.pause()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isTrim])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) void el.play()
    else el.pause()
  }

  return (
    <div className="video-preview-wrap">
      <div className="video-preview-stage">
        <video
          ref={videoRef}
          src={video.objectUrl}
          className="video-preview-element"
          muted={muted}
          playsInline
          preload="metadata"
          aria-label={`Video preview: ${video.name}`}
        />
      </div>
      <div className="video-preview-controls" aria-label="Video playback controls">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={togglePlay}
          aria-label={playing ? "Pause" : "Play"}
        >
          <i className={`ti ${playing ? "ti-player-pause" : "ti-player-play"}`} aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? "Unmute" : "Mute"}
        >
          <i className={`ti ${muted ? "ti-volume-off" : "ti-volume"}`} aria-hidden="true" />
        </Button>
        {isTrim ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onVtrimChange!({ pendingIn: currentTime })}
              aria-label="Set in point (keyboard shortcut: I)"
            >
              <i className="ti ti-bracket" aria-hidden="true" />
              <span>Set in</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onVtrimChange!({ pendingOut: currentTime })}
              aria-label="Set out point (keyboard shortcut: O)"
            >
              <i className="ti ti-brackets-contain" aria-hidden="true" />
              <span>Set out</span>
            </Button>
          </>
        ) : null}
      </div>
      {isTrim ? (
        <Timeline
          duration={video.duration}
          currentTime={currentTime}
          clips={vtrimState!.clips}
          activeClipId={vtrimState!.activeClipId}
          pendingIn={vtrimState!.pendingIn}
          pendingOut={vtrimState!.pendingOut}
          onSeek={seek}
          onActiveClipChange={onUpdateActiveClip!}
          onTrackClick={seek}
        />
      ) : null}
      <div className="meta-row">
        <span>
          {video.width} × {video.height}
        </span>
        <span className="sep" />
        <span>{video.formatLabel}</span>
        <span className="sep" />
        <span>{formatTime(video.duration)}</span>
        {isTrim ? (
          <>
            <span className="sep" />
            <span>
              {vtrimState!.clips.length} clip{vtrimState!.clips.length === 1 ? "" : "s"}
            </span>
          </>
        ) : null}
      </div>
    </div>
  )
}
