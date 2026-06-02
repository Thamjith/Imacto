import { useId, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react"
import { Badge } from "@/components/ui/badge"
import { isVideoFile, VIDEO_ACCEPT } from "@/lib/videoUpload"
import { cn } from "@/lib/utils"

const FORMATS = ["MP4", "WEBM", "MOV"]

function pickVideoFile(fileList: FileList | null): File | null {
  if (!fileList?.length) return null
  return Array.from(fileList).find((f) => isVideoFile(f)) ?? null
}

interface VideoDropZoneProps {
  onFile: (file: File) => void
  error?: string | null
}

const INVALID_VIDEO_MSG = "Unsupported format. Use MP4, WebM, or MOV."

export function VideoDropZone({ onFile, error }: VideoDropZoneProps) {
  const [dragover, setDragover] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const inputId = useId()
  const errorId = useId()
  const displayError = error ?? localError

  const handleFiles = (fileList: FileList | null) => {
    setLocalError(null)
    const file = pickVideoFile(fileList)
    if (file) onFile(file)
    else if (fileList?.length) setLocalError(INVALID_VIDEO_MSG)
  }

  return (
    <div className="drop-zone-wrap">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={VIDEO_ACCEPT}
        className="sr-only"
        aria-describedby={displayError ? errorId : undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          handleFiles(e.target.files)
          e.target.value = ""
        }}
      />
      <div
        className={cn("drop-card", dragover && "dragover", displayError && "drop-card-error")}
        onDragOver={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault()
          setDragover(true)
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault()
          setDragover(false)
          handleFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Upload video. Drop a file here or press Enter to browse."
        aria-describedby={displayError ? errorId : undefined}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
      >
        <div className="drop-icon" aria-hidden="true">
          <i className="ti ti-movie" />
        </div>
        <div className="drop-title">Drop your video here</div>
        <div className="drop-sub">or click to browse</div>
        <div className="format-pills" aria-hidden="true">
          {FORMATS.map((f) => (
            <Badge key={f} variant="secondary" className="format-pill font-mono text-[10px] font-normal">
              {f}
            </Badge>
          ))}
        </div>
      </div>
      {displayError ? (
        <p className="drop-error" id={errorId} role="alert">
          {displayError}
        </p>
      ) : null}
    </div>
  )
}
