# Progress — Imacto Studio

_Last updated: 2026-05-31 (Video trim & clip — multi-clip export)_

## What works

- **App shell & routing:** `/` redirects to `/crop`; `/:toolId` resolves the active tool;
  unknown/disabled tools redirect to `/crop`. `/vtrim` enabled for video trim.
- **Upload:** drag-and-drop / browse, validation (type + 25 MB cap), object-URL lifecycle
  for images (`imageUpload.ts`) and videos (`videoUpload.ts`).
- **State management:** `StudioContext` as single source of truth (`useStudio()`); image and
  video media are mutually exclusive.
- **Crop & resize, Compress, Convert, Rotate & flip, Background remove** — all working (see
  prior entries).
- **Video trim & clip (`vtrim`):** upload MP4/WebM/MOV, interactive timeline with playhead +
  multi-clip regions, in/out selection (I/O keys), FFmpeg.wasm consent gate, fast (stream-copy)
  or accurate (re-encode) export, batch download of multiple clips.
- **Sidebar** with image tools + video tools (`vtrim` enabled; convert/compress coming soon).
- **Unit tests** for pure libs (`cropGeometry`, `estimate`, `timelineGeometry`) via Vitest.

## What's left to build

- **Watermark** rendering — stubbed.
- **Video convert / compress** (`vconvert`, `vcompress`) — sidebar placeholders.
- Optional **ZIP batch download** for multi-clip export.
- **Apply/commit** action to replace in-state media after an edit (undo stack later).
- Persistence/projects/history and auth — not started (may be out of scope).

## Current status

Six image tools and one video tool (`vtrim`) are production-real and export locally.
Watermark and remaining video tools are stubs. FFmpeg.wasm used for video processing
(pragmatic client-side exception, similar to background-removal ONNX WASM).

## Known issues / limitations

- **Video 25 MB cap** — same as images; suited to short clips.
- **Fast trim** is keyframe-aligned, not sample-accurate.
- **Accurate trim** re-encodes → slower, slight quality loss.
- **Batch download** triggers sequential file downloads (no ZIP in v1).
- Canvas/image limitations unchanged (GIF/BMP/TIFF fallbacks, etc.).
- Background remove ONNX WASM + CDN model weights (~24 MB engine + ~40–80 MB weights).
- Manual-brush undo history is unbounded and full-resolution on large images.
