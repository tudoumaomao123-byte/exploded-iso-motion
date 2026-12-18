# exploded-iso-motion

An **Agent Skill** and zero-dependency Canvas 2D + 48kHz procedural Web Audio engine for generating crisp, seamlessly looping **60fps isometric 2.5D exploded-view assembly animations with synchronized mechanical sound effects** across **6 original visual styles** and **10 curated palettes**.

> **Pure programmatic rendering** — no AI video diffusion, no WebGL/Blender, no `npm install`. Deterministic HTML5 Canvas 2D + headless Chrome CDP + `ffmpeg` renders `1080×1080 @ 60fps` (2× supersampled) in **~14 seconds**.

| `monograph` — Mineral Water Bottle | `blueprint` — Espresso Machine |
| :---: | :---: |
| ![Mineral Water Bottle — Monograph](./assets/bottle.gif) | ![Espresso Machine — CAD Blueprint](./assets/espresso.gif) |
| **`cyber-terminal` — Retro Boombox** | **`retro-mac` — Retro Arcade** |
| ![Retro Boombox — Cyber Terminal](./assets/boombox.gif) | ![Retro Arcade — Retro Mac 84](./assets/arcade.gif) |

## 6 Visual Style Presets

Switch the entire art direction—backdrop, frame chrome, ink treatment, plinth surface, shadow texture, and palette—with a single `--style <preset>` flag or live inside the interactive preview bar (and mix-and-match any palette, shadow, or frame freely):

<p align="center">
  <img src="./assets/styles-showcase.png" alt="6 Visual Styles Showcase" width="840" />
</p>

| Preset (`--style`) | Visual Direction | Signature Details |
|---|---|---|
| **`monograph`** *(default)* | Swiss Industrial Monograph | Warm drafting paper + micro dots, L-tick `FIG. XX` print frame, dual-weight slate ink, `+` crosshair plinth, halftone dot shadow |
| **`blueprint`** | Architectural CAD Cyanotype | Deep Prussian blue + 18/72 px millimeter grid, double-border CAD title block, white-cyan ink, crosshatch shadow |
| **`cyber-terminal`** | Dark Studio OLED / Instrument | Matte obsidian + subtle radial lift + tactical `+` grid, corner brackets `[ ]`, glowing LED badge, titanium outlines, neon-emerald halftone dots |
| **`risograph`** | Japanese 2-Pass Risograph Zine | Grained cream stock, bold zine stamp frame, **authentic `(+2.4, +1.8)px` 2-pass color misregistration**, coarse cobalt halftone dots |
| **`clay-minimal`** | Soft Nordic Ceramic | Serene bare gallery (`frame: false`), low-contrast `1.15 px` tonal hairlines, soft solid taupe shadow, plain alabaster plinth |
| **`retro-mac`** | Classic 1984 Mac / Playdate | Stippled desktop + hard-shadowed window with 6-line pinstripe title bar & close box, bold pure black ink, **1-bit checkerboard dither shadow** |

### 10 Built-in Palettes (`--palette`)

`sage-vermilion` *(default)* · `cobalt-butter` · `sky-terracotta` · `oat-lavender` · `blueprint-ink` · `blueprint-cyan` · `obsidian-lime` · `riso-coral` · `clay-nordic` · `playdate-ink`

<p align="center">
  <img src="./assets/palette-showcase.png" alt="Palette Showcase" width="640" />
</p>

## Features

- **Rich technical-illustration primitives** — true 30° isometric `slab`, `box`, `wedge`, `cylinder` (`fillAlpha`, `ribs`, `knurl`, `capRot`, `innerR`, `wrapDecal`), `frustum`, `cone`, `sphere`, `umbrella`, `rod`, `steam`, `soundWaves`, and `lightCone`.
- **Clean occlusion & interior anatomy** — 3D AABB topological painter's sort with `{ interior: true }` nesting support so hidden cores (PCB, boiler, speaker drivers, water column) tuck cleanly inside outer shells when assembled and reveal themselves when exploded.
- **Dashed alignment guide axes** — faint dashed assembly lines with anchor dots automatically link separated parts back to their seating seam and vanish smoothly upon landing.
- **7.0 s seamless loop** — exploded hold → bottom-to-top staggered magnetic snap (`easeInCubic` glide + damped `5.2%` spring settle) → dynamic auto-fit camera framing → active micro-story that cleanly powers down → snappy `~2×` faster reverse-stagger re-explosion.
- **Built-in 48kHz stereo procedural SFX** — zero external audio files or licenses required. Synthesizes frame-accurate anticipation air-glides, pentatonic ascending mechanical snap/thock detents, lateral rail slide brushes, spring-settle micro-ticks, scene-specific `alive` foley (`fizz`, `brew`, `boombox` beat-synced to the speaker pulse, `arcade` coin/8-bit blips, `chime`, `mechanical`), and snappy reverse-stagger unlatch pops with circular seamless-loop tail wrapping and `-1.5 dBFS` mastering. Each visual style automatically pairs with a matching acoustic character (`tactile`, `drafting`, `cyber`, `analog`, `ceramic`, `retro-1bit`), playing identically in live browser previews (`SFX` / `M`) and rendered AAC stereo MP4s.
- **Interactive offline preview** — open any `.html` scene directly in a browser (no server required) for Play/Pause (`Space`), synchronized Web Audio SFX (`SFX` / `M`), single-frame stepping (`←`/`→`), scrubber bar, **live `Style` + `Palette` + `Shadow` switchers** (switching style live updates both visuals and acoustics!), `Frame` toggle, and PNG export.
- **Zero-dependency renderer & QA gate** — Node 22+ built-in `WebSocket` talks directly to local Chrome/Chromium/Edge via CDP (macOS, Linux, Windows) and muxes synchronized 48kHz AAC stereo audio via `ffmpeg`; `qa_verify.py` validates video + audio codec, exact A/V duration sync, peak/RMS levels, loop seam (`MAE` & `max`), framing margin, camera steadiness (`0 px` jitter) on both light and dark styles, and exports a 5×4 contact sheet.

## Installation

Install the entire folder into your agent's skills directory (do **not** copy `SKILL.md` alone—the skill requires `templates/`, `scripts/`, `references/`, and `examples/`):

```bash
# Antigravity (global)
git clone https://github.com/tudoumaomao123-byte/exploded-iso-motion.git ~/.gemini/config/skills/exploded-iso-motion

# Cross-agent standard (.agents/skills) / Claude Code / Codex
git clone https://github.com/tudoumaomao123-byte/exploded-iso-motion.git ~/.agents/skills/exploded-iso-motion
# or via skills CLI:
npx skills add tudoumaomao123-byte/exploded-iso-motion
```

### Requirements

- **Interactive preview**: any modern browser (zero dependencies).
- **MP4 / GIF / still rendering** (`scripts/render.mjs`): **Node.js ≥ 22**, **Chrome / Chromium / Edge**, and **`ffmpeg`** (zero `npm install`).
- **Automated QA script** (`scripts/qa_verify.py`, optional): **Python 3** + `numpy` + `ffprobe`/`ffmpeg`.
- **Single-file HTML bundler** (`scripts/package_standalone.py`, optional): **Python 3** standard library only.

## Usage

### With an AI Agent

Prompt naturally after installing:

- *"Use `exploded-iso-motion` to make an exploded-view assembly animation of a vintage film camera in `blueprint` style."*
- *"用 `exploded-iso-motion` 做一个机械键盘的爆炸图组装动画，使用 `cyber-terminal` 暗黑风格，导出 3:4 竖版 MP4。"*
- *"用 `exploded-iso-motion` 做一个复古拉面摊，使用 `risograph` 孔版印刷风格。"*

### Direct CLI

```bash
# 1. Inspect keyframe stills first (~2s)
node scripts/render.mjs examples/mineral-water-bottle.html \
  --stills 0,1.25,1.80,2.25,4.10,6.45 \
  --stills-dir stills/ \
  --style risograph

# 2. Fast preview MP4 (540x540 @ 30fps, ~2s)
node scripts/render.mjs examples/mineral-water-bottle.html --out preview.mp4 --preview

# 3. Render in any of the 6 styles (1080x1080 @ 60fps, 2x supersampled -> Lanczos, ~14s)
node scripts/render.mjs examples/mineral-water-bottle.html --out bottle-monograph.mp4 --style monograph
node scripts/render.mjs examples/espresso.html             --out espresso-blueprint.mp4 --style blueprint
node scripts/render.mjs examples/boombox.html              --out boombox-cyber.mp4 --style cyber-terminal
node scripts/render.mjs examples/arcade.html               --out arcade-mac.mp4 --style retro-mac
node scripts/render.mjs examples/mineral-water-bottle.html --out bottle-riso.mp4 --style risograph
node scripts/render.mjs examples/mineral-water-bottle.html --out bottle-clay.mp4 --style clay-minimal

# 4. Remix style + palette + shadow + sound + aspect ratio (e.g. 3:4 portrait)
node scripts/render.mjs examples/espresso.html \
  --out espresso-3x4.mp4 \
  --width 1080 --height 1440 \
  --style monograph --palette cobalt-butter --shadow crosshatch \
  --sound-style tactile --alive-sfx brew --wav espresso-sfx.wav

# Render silent MP4 (disable procedural SFX)
node scripts/render.mjs examples/arcade.html --out arcade-silent.mp4 --style retro-mac --no-audio

# 5. Automated QA gate + 5x4 contact sheet
python3 scripts/qa_verify.py espresso-blueprint.mp4 --out-dir qa/ --prefix espresso

# 6. Bundle into a single offline shareable HTML (with live 6-style switcher!)
python3 scripts/package_standalone.py examples/mineral-water-bottle.html dist/bottle-standalone.html
```

## Repository Structure

```text
exploded-iso-motion/
├── SKILL.md                           # Agent Skill entry & workflow
├── README.md                          # Documentation & multi-style previews
├── LICENSE                            # MIT License
├── assets/                            # Lightweight README preview GIFs & style/palette grids
├── templates/
│   ├── iso-engine.js                  # Zero-dependency 30° isometric Canvas 2D engine (6 styles, 10 palettes)
│   └── starter.html                   # Minimal starter template
├── scripts/
│   ├── render.mjs                     # Zero-dependency Chrome CDP + ffmpeg renderer
│   ├── qa_verify.py                   # Seamless loop, clipping & steadiness QA verifier
│   └── package_standalone.py          # Single-file offline HTML bundler
├── references/
│   ├── style-and-motion-spec.md       # 6 styles, 10 palettes, timing & object playbook
│   └── engine-api.md                  # Full primitive & CLI API reference
└── examples/
    ├── arcade.html                    # FIG. 01 — Retro Arcade Cabinet
    ├── boombox.html                   # FIG. 02 — Retro Boombox (PCB + lateral faceplate)
    ├── espresso.html                  # FIG. 03 — Espresso Machine (boiler + pour + gauge)
    └── mineral-water-bottle.html      # FIG. 04 — Mineral Water Bottle (translucent + curved label)
```

## License

MIT
