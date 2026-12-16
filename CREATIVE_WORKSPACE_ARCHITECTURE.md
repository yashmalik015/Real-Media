# ASSETS WEBER — CREATIVE WORKSPACE ARCHITECTURE
## Clean-Room Browser-Native Pro NLE & Multi-Room Post-Production Studio

**Platform:** https://assetsweber.com  
**Workspace Entry Route:** `/creative-workspace`

---

## 1. Core Architecture & Constraints

Assets Weber Creative Workspace runs a **100% browser-native, zero-download non-linear editing & post-production suite** powered entirely by the **user's own computer**:

- **Zero Desktop Downloads / Zero Local Connectors:** Users open `/creative-workspace` directly in Chrome, Safari, or Firefox.
- **Zero Proprietary Code Copying:** Built cleanly with open web standards (`WebGL2`, `WebGPU` detection, `Web Audio API`, `WebCodecs` probing, `IndexedDB`, `File System Access API`, `Web Workers`, `MediaRecorder`). No Blackmagic Design proprietary binaries, icons, or source files are bundled or redistributed.
- **User Compute Ownership:** Video decoding, multi-track compositing, WebGL2 color grading, effects shaders, live RGB histogram scopes, Web Audio 3-band EQ mixing, and final video encoding all execute on the **user's local CPU, GPU, RAM, and storage**.
- **Hostinger Lightweight Control Plane:** Hostinger only serves static bundles, handles authentication, stores optional lightweight JSON project metadata (`<= 512 KB`, zero video bytes), manages workspace registry settings, and proxies **Anthropic Claude API** (`ANTHROPIC_API_KEY`) requests.

---

## 2. Multi-Room Pro NLE Pipeline

The workspace implements six integrated studio rooms over a shared client-side engine (`src/studio/`):

1. **MEDIA:** Local File System Access / file picker import (`video/*`, `audio/*`, `image/*`), procedural local test-slate clip generation, metadata inspection, and bin insertion (`+V1`, `+V2`, `+A1`, `+A2`) with zero server upload.
2. **EDIT:** Multi-track timeline (`V2`, `V1`, `A1`, `A2` + Text/Subtitles) with ruler scrubbing, Split at Playhead, Trim In/Out, Merge adjacent clips, Duplicate, Track Mute/Lock, Keyframe transforms (`Scale`, `Opacity`, `X/Y`, `Rotation`), Blend modes, Playback Speed, and Transitions (`Cut`, `Crossfade`, `Fade Black`, `Slide Left`, `Zoom Dissolve`).
3. **FX & TITLES:** GPU shader filters (`Blur`, `Sharpen`, `Chromatic Shift`, `Film Grain`), styled text overlays/lower-thirds, and off-main-thread Web Worker `.srt`/`.vtt` subtitle parsing.
4. **COLOR:** Real-time `WebGL2` shader pipeline implementing Primary Controls (`Exposure`, `Contrast`, `Saturation`, `Temperature`, `Tint`, `Vignette`), **Lift / Gamma / Gain** shadow-midtone-highlight tonal offsets, curated grading looks, and a live **RGB Histogram Scope** sampled from rendered pixels.
5. **AUDIO:** Multi-track `Web Audio API` graph (`MediaElementAudioSourceNode` -> `LowShelf 120Hz` EQ -> `Peaking 1kHz` EQ -> `HighShelf 8kHz` EQ -> `StereoPannerNode` -> `GainNode`) per clip/track.
6. **DELIVER:** Client-side local export (`Canvas.captureStream()` + Web Audio `MediaStreamAudioDestinationNode` -> `MediaRecorder`) with selectable resolution (`540p`, `720p`, `1080p`), FPS (`24`, `30`, `60`), bitrate, direct disk download, and local IndexedDB export history.

---

## 3. Honest Browser Capabilities & Scope Notice

Unlike native C++ desktop suites with dedicated hardware SDKs, a clean-room browser engine has explicit sandbox boundaries documented honestly inside the workspace:
- **Supported Media Codecs:** Determined by the user's browser media pipeline (typically H.264 `.mp4`, VP8/VP9 `.webm`, AAC/Opus/MP3 audio; proprietary camera RAW formats such as BRAW/R3D/ARRIRAW require prior transcode).
- **No Native C++ Plugin ABI:** Third-party OpenFX/VST/AU binary plugins cannot run natively in browser JS/WebAssembly; visual effects and audio DSP run through built-in WebGL2 shaders and Web Audio BiquadFilter nodes.
- **No Proprietary ML Models:** AI stem separation or neural rotoscoping models from proprietary desktop installers are not included; AI assistance uses the authenticated backend Claude API to generate verified NLE timeline/color/audio operations.
