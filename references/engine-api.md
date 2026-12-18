# `iso-engine.js` & Scripts API Reference

Include via classic `<script src="../templates/iso-engine.js"></script>` (works directly via `file://` with zero build step). All exports live on `window.IsoMotion`.

## `IsoMotion.mount(config)`

```js
mount({
  fig: 'FIG. 01',          // top-left figure code on editorial frame
  title: 'My Object',
  duration: 7.0,           // seconds (default 7.0)
  fps: 60,                 // default 60
  style: 'monograph',      // monograph | blueprint | cyber-terminal | risograph | clay-minimal | retro-mac
  // Optional overrides (default inherited from chosen style preset):
  palette: null,           // 10 built-ins: sage-vermilion, cobalt-butter, sky-terracotta, oat-lavender,
                           // blueprint-ink, blueprint-cyan, obsidian-lime, riso-coral, clay-nordic, playdate-ink
  customPalette: null,     // optional custom palette object overriding palette
  shadowStyle: null,       // 'dots' | 'crosshatch' | 'dither' | 'solid'
  slabStyle: null,         // 'crosshair' | 'grid' | 'plain'
  frameStyle: null,        // 'monograph' | 'cad' | 'terminal' | 'riso' | 'mac' | 'none'
  backdropStyle: null,     // 'dots' | 'cad-grid' | 'crosses' | 'grain' | 'mac-desktop' | 'clean'
  risoOffset: null,        // [oxPx, oyPx] 2-pass fill-vs-ink misregistration (e.g. [2.4, 1.8])
  showGuides: true,        // dashed explosion alignment guide lines while separated
  frame: true,             // toggle frame chrome on/off
  strokePx: null,          // primary structural ink width at assembled 1080x1080 scale
  dotStepPx: null,         // halftone / 1-bit dither spacing at assembled 1080x1080 scale
  assembledRect: { maxW: 645, maxH: 645, cx: 540, cy: 546 },
  explodedRect:  { maxW: 750, maxH: 730, cx: 540, cy: 528 },
  maxPunchRatio: 1.11,     // cap on live zoom-in overshoot vs assembled scale
  timeline: { ... },       // optional overrides: holdStart, shadowInStart/End, assembleStart/Span,
                           // fallDur, bounceDur, bounceAmp, aliveInStart/End, aliveOutStart/End,
                           // reExplodeStart/Span/Dur, shadowOutStart/End
  build(scene, st) { ... } // called once per frame; pure function of st!
});
```

### Timeline State `st`
- `st.t` — wrapped time in `[0, duration)`
- `st.layerFactor(idx, count)` — `1` (exploded) → `0` (assembled with bounce) → `1` (re-exploded)
- `st.shadowAlpha` — `0 → 1 → 0`
- `st.alive` — eased `0 → 1 → 0` (`easeOutCubic` in, `easeInOutCubic` out)
- `st.aliveTime` — seconds elapsed since `aliveInStart` (0 before)
- `st.settleBlend` — camera blend (`0` dynamic exploded fit, `1` steady centered assembled fit)
- `st.phase` — `'Exploded' | 'Assembling' | 'Assembled' | 'Power On' | 'Alive' | 'Power Down' | 'Exploding'`
- `st.window(a, b, ease?)` — clamped eased progress over `[a, b]`

## `scene` Primitives

All primitives automatically respect `scene.withLayer(...)` / `scene.withOffset(...)` and register 3D AABBs for exact topological painter's sorting.

| Method | Signature / Key Options |
|---|---|
| `scene.slab` | `(w, d, h=0.24, { x0=0, y0=0, color='slab', slabStyle, grid={nx,ny} \| false, gridColor })` — stepped dual-band plinth, top at `z = 0` |
| `scene.castBoxShadow` | `(x, y, z, dx, dy, dz, { dir, pad=0 })` — projects box onto `z = 0` shadow union |
| `scene.castCylinderShadow` | `(cx, cy, z, r, h, { dir })` — projects upright cylinder onto `z = 0` shadow union |
| `scene.addShadowPoly` | `(ptsXY)` — raw `[[x,y], ...]` polygon on `z = 0` |
| `scene.withLayer` | `(st, idx, count, [dx, dy, dz], (factor) => { ... }, { guide=true, guideAlpha=1 })` — applies staggered offset + dashed alignment guide |
| `scene.withOffset` | `(dx, dy, dz, () => { ... })` — relative sub-offset |
| `scene.reserveBounds` | `(x, y, z)` — reserve world point inside `assembledBounds` (prevents camera shift during alive) |
| `scene.box` | `(x, y, z, dx, dy, dz, color, { decals: {top,front,right}, interior, hideFaces, sortBox, layer, bias, lwMul, stroke, alpha })` |
| `scene.wedge` | `(x, y, z, dx, dy, dz, slopeDir='front'\|'back'\|'right'\|'left', color, { lowH=0, decals: {slope}, sortBox, interior, layer, bias })` — when mounting controls on a slope, lower `sortBox` top `z1` to `z + lowH` and add small `bias` on mounted parts |
| `scene.cylinder` | `(cx, cy, cz, r, h, axis='z'\|'y'\|'x', color, { capColor, sideColor, capDecal, wrapDecal, fillAlpha=1, capAlpha, hideCap, innerR, ribs, knurl, capRot, highlight, frontArcOnly, segs=64, interior, layer, bias, stroke })` |
| `scene.frustum` | `(cx, cy, cz, r0, r1, h, color, { capColor, sideColor, fillAlpha=1, capAlpha, hideCap, innerR, ribs, highlight, segs=72, interior, layer, bias, stroke })` — upright tapered cylinder (bottle shoulder, tapered base, tumbler) |
| `scene.cone` | `(cx, cy, cz, r, h, color, { stripe: [t0, t1, col], segs=40, bias })` |
| `scene.sphere` | `(cx, cy, cz, r, color, { interior, layer, bias, lwMul })` |
| `scene.umbrella` | `(cx, cy, cz, r, h, color, { sides=8, rot=0, ribColor, bias })` |
| `scene.rod` | `(pts3, widthPx=2.4, color='ink', { interior, layer, bias, alpha, includeInBounds })` |
| `scene.steam` | `(cx, cy, cz, height=0.65, t, alpha, { count=2, spread=0.14, amp=0.055 })` |
| `scene.soundWaves` | `(cx, cy, cz, rMin, rMax, t, alpha, { count=2, side='front'\|'right', sides=[-1,1], speed=0.95, arcSpan=0.95 })` |
| `scene.lightCone` | `(ptsXY, alpha, { opacity=0.65, color })` — translucent beam on `z = 0` clipped to slab |
| `scene.custom` | `(aabb, (ctx, u, offset) => {}, { layer=5, bias, includeInBounds=false })` |

### Box Decal Local Coordinates
Inside `decals: { front, right, top }`, `ctx` is already clipped and affine-transformed into flat `(u, v)` world units with origin `(0, 0)` at the face's top-left (or back-most corner for `top`):
- `front(ctx, dx, dz, u)` — `+u` goes right along `+X`, `+v` goes down along `-Z`.
- `right(ctx, dy, dz, u)` — `+u` goes right along `-Y` (toward back), `+v` goes down along `-Z`.
- `top(ctx, dx, dy, u)` — `+u` goes down-right along `+X`, `+v` goes down-left along `+Y`.

### `IsoMotion.decals` Helpers
- `decals.text(ctx, str, cx, cy, fontSize, color, { weight, family, align, baseline, letterSpacing })` (auto-scaled ×100 internally for sharp Skia hinting)
- `decals.rect(ctx, x, y, w, h, fill, stroke, lw)`
- `decals.roundRect(ctx, x, y, w, h, r, fill, stroke, lw)`
- `decals.slats(ctx, x, y, w, h, count, fill, stroke, lw)` (rolling shutters!)
- `decals.bulbs(ctx, u0, u1, v, count, r, t, alive, pal, u, 'chase'|'steady')`

## CLI Scripts

### `scripts/render.mjs` (Node 22+, zero npm dependencies, uses local Chrome + `ffmpeg`)
```bash
# Quick keyframe stills before rendering full MP4
node scripts/render.mjs scene.html --stills 0,1.2,1.8,2.2,4.0,6.4 --stills-dir stills/

# Fast preview MP4 (540x540 @ 30fps, ~2s)
node scripts/render.mjs scene.html --out preview.mp4 --preview

# Final crisp 60fps MP4 (2x supersampled -> Lanczos 1080x1080) + 5x4 contact sheet + GIF
node scripts/render.mjs scene.html --out final.mp4 --sheet qa_sheet.png --gif final.gif

# Switch complete visual style preset, mix palette/shadow/sound, or change aspect ratio
node scripts/render.mjs scene.html --out bp.mp4 --style blueprint
node scripts/render.mjs scene.html --out dark.mp4 --style cyber-terminal
node scripts/render.mjs scene.html --out riso.mp4 --style risograph
node scripts/render.mjs scene.html --out clay.mp4 --style clay-minimal
node scripts/render.mjs scene.html --out mac.mp4 --style retro-mac
node scripts/render.mjs scene.html --out xhs.mp4 --width 1080 --height 1440 --style monograph --palette cobalt-butter

# Sound controls (48kHz stereo procedural SFX enabled by default on MP4 export)
node scripts/render.mjs scene.html --out out.mp4 --sound-style cyber --alive-sfx boombox --audio-vol 1.0
node scripts/render.mjs scene.html --out out.mp4 --wav soundtrack.wav   # also export lossless 48kHz WAV
node scripts/render.mjs scene.html --out silent.mp4 --no-audio          # disable audio track
```

### `mount({ sound })` & Procedural SFX API
- `sound: { alive, style, volume }` in `mount(config)`:
  - `alive`: `'auto'` *(infers from title/style)* | `'fizz'` *(cap unseal + sparkling bubbles)* | `'brew'` *(toggle click + pump purr + steam + drips)* | `'boombox'` *(cassette clunk + antenna zip + beat-synced lo-fi pulse)* | `'arcade'` *(coin chime + 8-bit march + laser pews + joystick clicks)* | `'chime'` *(Nordic ceramic triad swell)* | `'mechanical'` *(precision switch + subtle standby pulse)* | `'none'`
  - `style`: `'auto'` *(tracks active visual style)* | `'tactile'` *(monograph)* | `'drafting'` *(blueprint)* | `'cyber'` *(cyber-terminal)* | `'analog'` *(risograph)* | `'ceramic'` *(clay-minimal)* | `'retro-1bit'` *(retro-mac)*
  - `volume`: master gain multiplier (`0.0–1.5`, default `1.0`; soft-limited at `-1.4 dBFS` ceiling).
- Automatically extracts exact layer timings and lateral vectors from `scene.withLayer(...)` and `st.offset(...)`, wrapping tails circularly across `[0, duration)` for click-free looping.
- Interactive preview HUD includes an `SFX` toggle (`M` hotkey) locked directly to `AudioContext.currentTime` with live re-synthesis on style switches.

### `scripts/qa_verify.py` (Automated Video + Audio QA gate)
```bash
python3 scripts/qa_verify.py final.mp4 --out-dir qa/ --prefix myobj
```
Verifies H.264 `yuv420p`, seamless loop `MAE` & `max`, edge clipping margin, camera steadiness during `[2.35s, 5.90s]`, alive-phase pixel delta, and (when audio is present) AAC `48000Hz` stereo codec, A/V duration sync, and peak/RMS levels; exports `myobj_sheet.png` (5×4) and 4 hero stills.

### `scripts/package_standalone.py` (Single-file shareable HTML)
```bash
python3 scripts/package_standalone.py scene.html dist/myobj-standalone.html
```
