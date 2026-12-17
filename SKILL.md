---
name: exploded-iso-motion
description: >-
  Generate looping 60fps isometric 2.5D exploded-view assembly animations in a crisp
  Industrial Monograph / Swiss Drafting style for any physical object, device, vehicle,
  or miniature scene—such as an espresso machine, mineral water bottle, retro boombox,
  arcade cabinet, camera, turntable, handheld console, keyboard, or vending machine.
  Renders true 30-degree isometric line art with dual-weight tinted ink on warm drafting
  paper (with an optional minimalist editorial print frame, corner registration ticks,
  and live phase badge), stepped dual-band plinths with crosshair markers, world-space
  isometric halftone dot-matrix cast shadows, dashed explosion alignment guide lines,
  flat 3-tone shading across 5 curated original palettes (default Sage & Vermilion),
  staggered snap-and-settle assembly, a lively active state, snappy reverse-stagger
  re-explosion, and dynamic auto-fit camera framing. Delivers both a standalone
  interactive HTML5 preview and deterministic 1080x1080 @ 60fps MP4/GIF renders via
  zero-dependency Chrome CDP + ffmpeg. Use when the user asks for an exploded-view
  animation, isometric assembly loop, "put back together" motion, technical diagram
  animation, 爆炸图动画, 等距拆解组装, 工业图纸动效, or 2.5D 物件拼装循环.
---

# Exploded Iso Motion

Create crisp, seamlessly looping **7.0-second, 60fps (`1080 × 1080`)** isometric 2.5D exploded-view assembly videos and interactive standalone HTML previews for any object—using the bundled zero-dependency Canvas 2D engine (`templates/iso-engine.js`) and headless Chrome CDP renderer (`scripts/render.mjs`).

## Visual Identity (Industrial Monograph / Swiss Drafting)

- **Warm drafting backdrop & print frame**: warm cream paper with an ultra-subtle micro dot grid, framed by a quiet hairline perimeter rule with L-shaped corner registration ticks, `FIG. XX / TITLE`, a live status indicator dot (`EXPLODED` → `ASSEMBLING` → `ACTIVE` → `SEPARATING` → `EXPLODED`), and `ISO 30° · ORTHOGRAPHIC` / `60 FPS · 7.0S LOOP` micro-typography (toggleable via `frame: false` or `--no-frame`).
- **Dual-weight tinted ink**: confident `2.15 px` deep slate/navy/cobalt structural outlines paired with crisp `~1.0 px` interior detail lines—never dead black on stark grey.
- **Stepped architectural plinth**: dual-band beveled isometric base with a faint inset border, `+` crosshair registration ticks at tile intersections (`crosshair`, or `grid` / `plain`), and a subtle grounded shadow skirt.
- **Halftone dot-matrix shadows & dashed guide axes**: world-space isometric halftone dots over a faint tinted wash (`dots`, or `crosshatch` / `solid`), plus faint dashed alignment guide lines with tiny anchor dots connecting separated parts back to their assembly seam (automatically shrinking away as parts land).
- **Curated 2-accent palettes** (neutrals carry 65–80% of the mass; `accent1` owns 1–2 broad hero planes; `accent2` punctuates small tactile focal elements):
  - `sage-vermilion` *(default)* — warm paper, deep slate ink, eucalyptus sage + signal vermilion
  - `cobalt-butter` — warm paper, navy ink, butter yellow + Swiss cobalt
  - `sky-terracotta` — cool chalk, slate ink, Nordic sky + warm terracotta
  - `oat-lavender` — warm oat, charcoal ink, dusty lavender + warm ochre
  - `blueprint-ink` — drafting cream, deep cobalt blueprint ink + cyanotype wash
- **7.0 s seamless motion loop**: `0.55 s` exploded hold → shadow fade-in + bottom-to-top staggered magnetic snap (`easeInCubic` glide + damped `5.2%` spring settle) with dynamic auto-fit camera framing (`760×740` exploded → `650×650` centered hero) → `2.50–5.98 s` active micro-story that cleanly powers back down → `~2×` faster reverse-stagger re-explosion returning to exact `t = 0.00 s`.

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

# Optional style/format overrides:
#   --palette cobalt-butter | sky-terracotta | oat-lavender | blueprint-ink
#   --shadow dots | crosshatch | solid
#   --slab crosshair | grid | plain
#   --no-frame --no-guides
#   --gif ./<slug>/final.gif
#   --width 1080 --height 1440   # 3:4 portrait (e.g. XHS)

# Automated loop/margin/steadiness QA check (Python 3 + numpy + ffprobe/ffmpeg)
python3 "$SKILL/scripts/qa_verify.py" ./<slug>/final.mp4 --out-dir ./<slug>/qa/ --prefix verify

# Bundle into a single offline shareable HTML (with interactive preview HUD; Python 3 stdlib)
python3 "$SKILL/scripts/package_standalone.py" ./<slug>/scene.html ./<slug>/standalone.html
```

Inspect `qa/verify_sheet.png` (decoded from the final MP4) and confirm all 5 automated QA checks report `[PASS]` (`codec`, `loop_seam` with `MAE < 1.5` and `max < 25`, `framing_margin`, `hold_steadiness`, `alive_motion`) before delivering.

## Delivering to the User

Provide links/paths to:
- The final rendered MP4 (and optional GIF / 3:4 variant), noting resolution, fps, duration, palette, and QA results.
- The standalone interactive HTML file (mention `Space` to play/pause, `←/→` to step frames, scrubber bar, palette & shadow-style pickers, `Frame` toggle, and `PNG` snapshot export).
- A brief summary of the layers and active-state action, plus easy follow-up options (switch palette, toggle bare frame via `--no-frame`, change shadow style, adjust label text, or export 3:4 / GIF).
