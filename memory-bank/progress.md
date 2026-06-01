# Progress — Imacto Studio

_Last updated: 2026-06-01 (Video compress enabled)_

## What works

- **App shell & routing:** `/` redirects to `/crop`; `/:toolId` resolves the active tool;
  unknown/disabled tools redirect to `/crop`. `/vtrim` enabled for video trim.
- **Upload:** drag-and-drop / browse, validation (type + 25 MB cap), object-URL lifecycle
  for images (`imageUpload.ts`) and videos (`videoUpload.ts`).
- **State management:** `StudioContext` as single source of truth (`useStudio()`); image and
  video media are mutually exclusive.
- **Crop & resize, Compress, Convert, Rotate & flip, Background remove** — all working (see
  prior entries).
- **Video trim & clip (`vtrim`):** multi-clip timeline + batch export.
- **Video convert format (`vconvert`):** MP4/WebM/MOV re-encode with quality presets → `-converted` download.
- **Video compress (`vcompress`):** keep or override format; High/Balanced/Smallest presets → `-compressed` download (Smallest downscales to 1280px max width).
- **Shared FFmpeg gate:** `FfmpegEngineGate` used by all video tools.
- **Unit tests** for pure libs (`cropGeometry`, `estimate`, `timelineGeometry`) via Vitest.

## What's left to build

- **Watermark** rendering — stubbed.
- Optional **ZIP batch download** for multi-clip export.
- **Apply/commit** action to replace in-state media after an edit (undo stack later).
- Persistence/projects/history and auth — not started (may be out of scope).

## Current status

Six image tools and three video tools (`vtrim`, `vconvert`, `vcompress`) are production-real and export locally.
Watermark is the remaining stub. FFmpeg.wasm used for video processing
(pragmatic client-side exception, similar to background-removal ONNX WASM).

## Known issues / limitations

- **Video 25 MB cap** — same as images; suited to short clips.
- **Fast trim** is keyframe-aligned, not sample-accurate.
- **Accurate trim** re-encodes → slower, slight quality loss.
- **Batch download** triggers sequential file downloads (no ZIP in v1).
- Canvas/image limitations unchanged (GIF/BMP/TIFF fallbacks, etc.).
- Background remove ONNX WASM + CDN model weights (~24 MB engine + ~40–80 MB weights).
- Manual-brush undo history is unbounded and full-resolution on large images.
