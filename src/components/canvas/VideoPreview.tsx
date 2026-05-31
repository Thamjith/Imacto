import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import type { VTrimToolState } from "@/constants/tools"
import { type LoadedVideo } from "@/lib/videoUpload"
import { Timeline } from "./Timeline"

interface VideoPreviewProps {
  video: LoadedVideo
  vtrimState: VTrimToolState
  onVtrimChange: (patch: Partial<VTrimToolState>) => void
  onUpdateActiveClip: (start: number, end: number) => void
}

export function VideoPreview({ video, vtrimState, onVtrimChange, onUpdateActiveClip }: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  const seek = useCallback((time: number) => {
    const el = videoRef.current
    if (!el) return
    const t = Math.max(0, Math.min(video.duration, time))
    el.currentTime = t
    setCurrentTime(t)
  }, [video.duration])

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
  }, [onVtrimChange])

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
        />
      </div>
      <div className="video-preview-controls">
        <Button variant="outline" size="icon-sm" onClick={togglePlay} title={playing ? "Pause" : "Play"}>
          <i className={`ti ${playing ? "ti-player-pause" : "ti-player-play"}`} />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setMuted((m) => !m)}
          title={muted ? "Unmute" : "Mute"}
        >
          <i className={`ti ${muted ? "ti-volume-off" : "ti-volume"}`} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onVtrimChange({ pendingIn: currentTime })}
          title="Set in point (I)"
        >
          <i className="ti ti-bracket" />
          <span>Set in</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onVtrimChange({ pendingOut: currentTime })}
          title="Set out point (O)"
        >
          <i className="ti ti-brackets-contain" />
          <span>Set out</span>
        </Button>
      </div>
      <Timeline
        duration={video.duration}
        currentTime={currentTime}
        clips={vtrimState.clips}
        activeClipId={vtrimState.activeClipId}
        pendingIn={vtrimState.pendingIn}
        pendingOut={vtrimState.pendingOut}
        onSeek={seek}
        onActiveClipChange={onUpdateActiveClip}
        onTrackClick={seek}
      />
      <div className="meta-row">
        <span>
          {video.width} × {video.height}
        </span>
        <span className="sep" />
        <span>{video.formatLabel}</span>
        <span className="sep" />
        <span>{vtrimState.clips.length} clip{vtrimState.clips.length === 1 ? "" : "s"}</span>
      </div>
    </div>
  )
}
