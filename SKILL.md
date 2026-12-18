---
name: exploded-iso-motion
description: >-
  Generate looping 60fps isometric 2.5D exploded-view assembly animations across 6 distinct
  original visual styles (Industrial Monograph, CAD Cyanotype Blueprint, Dark Cyber Terminal,
  Japanese 2-Pass Risograph Zine, Soft Nordic Clay Minimal, and Retro 1984 Mac / Playdate)
  for any physical object, device, vehicle, or miniature scene—such as an espresso machine,
  mineral water bottle, retro boombox, arcade cabinet, camera, turntable, handheld console,
  keyboard, or vending machine. Renders true 30-degree isometric vector art with 10 curated
  palettes, custom backdrops & frame chrome, 4 shadow textures (halftone dots, crosshatch,
  1-bit dither, soft solid), dashed explosion alignment guide lines, staggered snap-and-settle
  assembly, a lively active state, snappy reverse-stagger re-explosion, dynamic auto-fit
  camera framing, and built-in zero-dependency 48kHz stereo procedural foley sound effects
  (6 style-matched acoustic profiles + 6 scene alive soundscapes synced to the exact timeline).
  Delivers both a standalone interactive HTML5 preview (with live style/palette/SFX switcher)
  and deterministic 1080x1080 @ 60fps MP4/GIF renders via zero-dependency Chrome CDP + ffmpeg.
  Use when the user asks for an exploded-view animation, isometric assembly loop, "put back
  together" motion, technical blueprint/risograph/retro/dark-mode diagram animation, 爆炸图动画,
  等距拆解组装, 工业图纸/蓝图/赛博终端/孔版印刷动效, 带音效拆解动画, or 2.5D 物件拼装循环.
---

# Exploded Iso Motion

Create crisp, seamlessly looping **7.0-second, 60fps (`1080 × 1080`)** isometric 2.5D exploded-view assembly videos and interactive standalone HTML previews for any object—using the bundled zero-dependency Canvas 2D engine (`templates/iso-engine.js`) and headless Chrome CDP renderer (`scripts/render.mjs`).

## 6 Complete Visual Style Presets (`style` / `--style`)

Every scene is style-agnostic (built with semantic tokens `accent1`, `accent2`, `charcoal`, `white`, `light`, `mid`, `dark`, `deep`) and renders cleanly in **6 distinct art directions**, each combining its own backdrop, frame chrome, ink weight, plinth surface, shadow texture, and palette (all mix-and-matchable):

| Style Preset | Aesthetic | Backdrop & Frame | Ink & Shadow | Default Palette |
|---|---|---|---|---|
| `monograph` *(default)* | Swiss Industrial Monograph | Warm paper + micro dots + L-tick `FIG. XX` frame | `2.15 px` deep slate · halftone `dots` · `crosshair` plinth | `sage-vermilion` |
| `blueprint` | Architectural CAD Cyanotype | Deep Prussian blue + mm grid + double-border CAD title block | `1.9 px` white-cyan ink · `crosshatch` · `grid` plinth | `blueprint-cyan` |
| `cyber-terminal` | Dark Studio OLED / Instrument | Matte obsidian + radial glow + `+` crosses + `[ ]` telemetry HUD | `1.85 px` titanium silver · emerald `dots` · `crosshair` plinth | `obsidian-lime` |
| `risograph` | Japanese 2-Pass Risograph Zine | Grained cream paper + double zine stamp border + **`(+2.4, +1.8)px` color misregistration** | `2.35 px` indigo ink · coarse cobalt `dots` · `grid` plinth | `riso-coral` |
| `clay-minimal` | Soft Nordic Ceramic / Lineless-Lite | Serene bare gallery (`frame: false`) | `1.15 px` soft tonal hairlines · soft `solid` shadow · `plain` plinth | `clay-nordic` |
| `retro-mac` | Classic 1984 Mac / Playdate 1-Bit | Stippled desktop + hard-shadowed pinstripe window bar | `2.3 px` pure black ink · 1-bit `dither` shadow · `grid` plinth | `playdate-ink` |

- **10 built-in palettes** (mix freely with `--palette`): `sage-vermilion`, `cobalt-butter`, `sky-terracotta`, `oat-lavender`, `blueprint-ink`, `blueprint-cyan`, `obsidian-lime`, `riso-coral`, `clay-nordic`, `playdate-ink`.
- **Built-in 48kHz stereo procedural SFX** (zero external audio files): automatically locks magnetic air-glides, ascending mechanical snap/thock detents, lateral rail brushes, spring-settle micro-ticks, confirmation latch, scene-specific `alive` foley (`fizz`, `brew`, `boombox`, `arcade`, `chime`, `mechanical`), and snappy reverse-stagger unlatch pops to every layer's exact timing—both live in the browser (`SFX` / `M`) and muxed as 192 kbps AAC stereo in rendered MP4s. Each of the 6 visual styles automatically selects its matching acoustic profile (`tactile`, `drafting`, `cyber`, `analog`, `ceramic`, `retro-1bit`).
- **7.0 s seamless motion loop**: `0.55 s` exploded hold (with faint dashed alignment guide lines) → shadow fade-in + bottom-to-top staggered magnetic snap (`easeInCubic` glide + damped `5.2%` spring settle) with dynamic auto-fit camera framing → `2.50–5.98 s` active micro-story that cleanly powers back down → `~2×` faster reverse-stagger re-explosion returning to exact `t = 0.00 s`.

## Workflow

Let `SKILL` be the directory containing this `SKILL.md` file.

### 1. Plan the Object Blueprint (Before Writing Code)
For the requested subject, decide 5 things concisely (see [style-and-motion-spec.md](./references/style-and-motion-spec.md) for exact tokens and 10+ worked examples):
- **Plinth slab**: square (`4.3 × 4.3`, `4×4` crosshairs) for tall/compact subjects, or rectangular (`5.2 × 2.75`, `grid: false` or `4×2`) for wide subjects. Leave `0.6–1.2` units of breathing room for the halftone shadow.
- **3–6 functional layers** (index `0` = lowest/first to assemble, `N-1` = top/last): keep the grounded base on `z = 0`. Stack layers strictly flush (`nextZ = prevZ + prevH`) so there are zero floating gaps when assembled.
- **Hidden interior & multi-axis explode**: reveal at least one internal mechanism when exploded (PCB, speaker drivers, boiler, water column, battery cells, sensor, coils) marked `{ interior: true }`, and use lateral `+Y` slide-in offsets (not just `+Z`) for front faceplates, wrap-around labels, lenses, portafilters, or doors.
- **Palette & massing**: omit `palette` to inherit the default `sage-vermilion`, or pick one of the 5 built-in palettes (or `customPalette`) if the user requests a specific mood. Always use semantic tokens (`accent1`, `accent2`, `charcoal`, `white`, `light`, `mid`, `dark`, `deep`) so the scene re-themes cleanly.
- **Active-state micro-story + floor props**: pick 1 hero action + 1 ambient action driven by `st.alive` (`0 → 1 → 0`, reversing cleanly before `t = 6.0 s` so `frame 0 == frame N`), plus 1–3 tiny grounded props on `z = 0` for scale. Call `scene.reserveBounds(x, y, z)` for any part that expands during `alive` (antenna, lifted cap, umbrella, flash) so the camera stays rock-steady.

### 2. Author the Scene HTML
Copy the starter or closest example into a new project directory (do not edit files inside `SKILL/` when making a user production):
- **Starter**: [templates/starter.html](./templates/starter.html)
- **Vertical stack + screen UI**: [examples/arcade.html](./examples/arcade.html)
- **Multi-axis + hidden interior + soundwaves/steam**: [examples/boombox.html](./examples/boombox.html)
- **Mechanical appliance + pour + gauge**: [examples/espresso.html](./examples/espresso.html)
- **Cylindrical + translucent glass + curved label**: [examples/mineral-water-bottle.html](./examples/mineral-water-bottle.html)

```bash
mkdir -p ./<slug>
cp "$SKILL/templates/iso-engine.js" ./<slug>/
cp "$SKILL/templates/starter.html"  ./<slug>/scene.html
```
Update `<script src="./iso-engine.js"></script>`, set `fig` and `title`, and write `build(scene, st)` using [engine-api.md](./references/engine-api.md).

**Rules while coding `build(scene, st)`:**
- Keep `build()` **100% pure & deterministic**—derive every position, animation, and color strictly from `st` (never `Math.random()` or `Date.now()`).
- Attach planar face UI, typography, stripes, shutters, vents, and gauges via `box(..., { decals: { front, right, top } })`, and cylindrical labels/graphics via `cylinder(..., { wrapDecal })`.
- Mark enclosed interior primitives with `{ interior: true }` so topological sort draws them behind outer shells when assembled and cleanly visible when exploded.
- Register the assembled main silhouette via `scene.castBoxShadow(...)` / `scene.castCylinderShadow(...)` with `scene.shadowDir = [0.45, 0.16]`.

### 3. Render Keyframe Stills & Inspect Visually First
Always inspect stills **before** rendering the full 420-frame MP4 (requires Node.js ≥ 22, Chrome/Chromium/Edge, and `ffmpeg`; zero `npm install`):

```bash
node "$SKILL/scripts/render.mjs" ./<slug>/scene.html \
  --stills 0,1.25,1.80,2.25,4.10,6.45 \
  --stills-dir ./<slug>/stills/
```

Open every generated still and inspect:
1. **Exploded (`0.00s`)**: clear vertical/lateral separation between every layer, no colliding silhouettes, hidden interior readable, dashed guide lines aligned cleanly, zero cast shadow yet.
2. **Mid-assembly (`1.25s`, `1.80s`)**: crisp halftone shadow fade-in, proper front-to-back occlusion (no prop clipping through floating panels), layers landing along true axes.
3. **Assembled & Active (`2.25s`, `4.10s`)**: zero floating seams between stacked layers, crisp `2.15 px` / `1.0 px` dual-weight outlines, halftone dot shadow clipped cleanly to the plinth, hero active action immediately readable, no camera jump vs `2.25s`.
4. **Re-explode (`6.45s`)**: active action already reverted cleanly (including liquid colors, lights, lids, and gauges), top layers lifting first, shadow fading out.

Fix any proportion, alignment, decal, or occlusion defects and re-check stills before final rendering.

### 4. Render Final MP4 / GIF & Run Mandatory QA Gate

```bash
# Full 1080x1080 @ 60fps H.264 MP4 (2x supersampled -> Lanczos, ~14s) + 5x4 contact sheet
node "$SKILL/scripts/render.mjs" ./<slug>/scene.html \
  --out ./<slug>/final.mp4 \
  --sheet ./<slug>/qa_sheet.png

# Optional style/audio/format overrides:
#   --style monograph | blueprint | cyber-terminal | risograph | clay-minimal | retro-mac
#   --palette sage-vermilion | cobalt-butter | sky-terracotta | oat-lavender | blueprint-ink | blueprint-cyan | obsidian-lime | riso-coral | clay-nordic | playdate-ink
#   --shadow dots | crosshatch | dither | solid
#   --slab crosshair | grid | plain
#   --frame-style monograph | cad | terminal | riso | mac | none
#   --no-frame --no-guides
#   --sound-style auto | tactile | drafting | cyber | analog | ceramic | retro-1bit
#   --alive-sfx auto | fizz | brew | boombox | arcade | chime | mechanical | none
#   --audio-vol 1.0 --wav ./<slug>/sfx.wav --no-audio
#   --gif ./<slug>/final.gif
#   --width 1080 --height 1440   # 3:4 portrait (e.g. XHS)

# Automated loop/margin/steadiness + audio QA check (Python 3 + numpy + ffprobe/ffmpeg)
python3 "$SKILL/scripts/qa_verify.py" ./<slug>/final.mp4 --out-dir ./<slug>/qa/ --prefix verify

# Bundle into a single offline shareable HTML (with interactive preview HUD + live Web Audio SFX; Python 3 stdlib)
python3 "$SKILL/scripts/package_standalone.py" ./<slug>/scene.html ./<slug>/standalone.html
```

Inspect `qa/verify_sheet.png` (decoded from the final MP4) and confirm all automated QA checks report `[PASS]` (`codec`, `loop_seam` with `MAE < 1.5` and `max < 25`, `framing_margin`, `hold_steadiness`, `alive_motion`, plus `audio_codec`, `audio_sync`, and `audio_level` when audio is enabled) before delivering.

## Delivering to the User

Provide links/paths to:
- The final rendered MP4 (and optional GIF / 3:4 variant), noting resolution, fps, duration, style/palette, SFX profile, and QA results.
- The standalone interactive HTML file (mention `Space` to play/pause, `M` / `SFX` button to toggle synchronized Web Audio foley, `←/→` to step frames, scrubber bar, live `Style`/`Palette`/`Shadow` switchers, `Frame` toggle, and `PNG` snapshot export).
- A brief summary of the layers and active-state action, plus easy follow-up options (switch palette, toggle bare frame via `--no-frame`, change shadow style, adjust label text, or export 3:4 / GIF).
