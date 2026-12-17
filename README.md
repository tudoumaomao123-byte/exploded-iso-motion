# exploded-iso-motion

An **Agent Skill** and zero-dependency Canvas 2D engine for generating crisp, seamlessly looping **60fps isometric 2.5D exploded-view assembly animations** in an original **Industrial Monograph / Swiss Drafting** style.

> **Pure programmatic rendering** — no AI video diffusion, no WebGL/Blender, no `npm install`. Deterministic HTML5 Canvas 2D + headless Chrome CDP + `ffmpeg` renders `1080×1080 @ 60fps` (2× supersampled) in **~14 seconds**.

| FIG. 04 / Mineral Water Bottle | FIG. 03 / Espresso Machine |
| :---: | :---: |
| ![Mineral Water Bottle](./assets/bottle.gif) | ![Espresso Machine](./assets/espresso.gif) |
| **FIG. 02 / Retro Boombox** (`cobalt-butter`) | **FIG. 01 / Retro Arcade** (`sky-terracotta`) |
| ![Retro Boombox](./assets/boombox.gif) | ![Retro Arcade](./assets/arcade.gif) |

## Features

- **Original Swiss Drafting aesthetic** — warm drafting paper with faint micro dot grid, optional minimalist print frame with L-shaped corner registration ticks, live status indicator badge (`EXPLODED` → `ASSEMBLING` → `ACTIVE` → `SEPARATING`), and dual-weight tinted ink (`2.15 px` structural / `~1.03 px` detail).
- **Rich technical-illustration primitives** — true 30° isometric `slab` (stepped dual-band plinth with `+` crosshair ticks), `box`, `wedge`, `cylinder` (with `fillAlpha`, `ribs`, `knurl`, `capRot`, `innerR`, `wrapDecal`), `frustum`, `cone`, `sphere`, `umbrella`, `rod`, `steam`, `soundWaves`, and `lightCone`.
- **Clean occlusion & interior anatomy** — 3D AABB topological painter's sort with `{ interior: true }` nesting support so hidden cores (PCB, boiler, speaker drivers, water column) tuck cleanly inside outer shells when assembled and reveal themselves when exploded.
- **Halftone shadows & dashed guide axes** — world-space isometric halftone dot-matrix cast shadows (`dots`, plus `crosshatch` / `solid`) clipped to the shadow union, plus faint dashed alignment guide lines connecting separated layers back to their assembly seam.
- **7.0 s seamless loop** — exploded hold → bottom-to-top staggered magnetic snap (`easeInCubic` glide + damped `5.2%` spring settle) → dynamic auto-fit camera framing → active micro-story that cleanly powers down → snappy `~2×` faster reverse-stagger re-explosion.
- **Interactive offline preview** — open any `.html` scene directly in a browser (no server required) for Play/Pause (`Space`), single-frame stepping (`←`/`→`), scrubber bar, palette switcher, shadow-style switcher, `Frame` toggle, and PNG snapshot export.
- **Zero-dependency renderer & QA gate** — Node 22+ built-in `WebSocket` talks directly to local Chrome/Chromium/Edge via CDP (macOS, Linux, Windows); `qa_verify.py` validates codec, loop seam (`MAE` & `max`), framing margin, camera steadiness (`0 px` jitter), and exports a 5×4 contact sheet.

## Built-in Palettes

All scenes use semantic color tokens (`accent1`, `accent2`, neutrals) and re-theme cleanly across 5 curated palettes (`--palette <name>` or via the interactive preview bar):

- `sage-vermilion` *(default)* — warm paper, deep slate ink, eucalyptus sage + signal vermilion
- `cobalt-butter` — warm paper, navy ink, butter yellow + Swiss cobalt
- `sky-terracotta` — cool chalk, slate ink, Nordic sky + warm terracotta
- `oat-lavender` — warm oat, charcoal ink, dusty lavender + warm ochre
- `blueprint-ink` — drafting cream, deep cobalt ink + cyanotype wash

<p align="center">
  <img src="./assets/palette-showcase.png" alt="Palette Showcase" width="680" />
</p>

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

> **Tip for best results with other agents:** Use a multimodal agent that can execute shell commands and visually inspect rendered PNG stills (Step 3 of `SKILL.md`). This lets it catch and refine minor overlaps or proportion tweaks automatically.

## Usage

### With an AI Agent

Prompt naturally after installing:

- *"Use `exploded-iso-motion` to make an exploded-view assembly animation of a vintage film camera."*
- *"用 `exploded-iso-motion` 做一个机械键盘 / 黑胶唱片机 / 复古掌机的爆炸图组装动画，使用 `cobalt-butter` 配色，导出 3:4 竖版 MP4。"*

### Direct CLI

```bash
# 1. Inspect keyframe stills first (~2s)
node scripts/render.mjs examples/mineral-water-bottle.html \
  --stills 0,1.25,1.80,2.25,4.10,6.45 \
  --stills-dir stills/

# 2. Fast preview MP4 (540x540 @ 30fps, ~2s)
node scripts/render.mjs examples/mineral-water-bottle.html --out preview.mp4 --preview

# 3. Final 1080x1080 @ 60fps MP4 (2x supersampled -> Lanczos, ~14s) + GIF
node scripts/render.mjs examples/mineral-water-bottle.html \
  --out bottle.mp4 \
  --gif bottle.gif \
  --palette sage-vermilion

# 4. Customize style or aspect ratio (e.g. 3:4 portrait, bare backdrop, crosshatch shadow)
node scripts/render.mjs examples/espresso.html \
  --out espresso-3x4.mp4 \
  --width 1080 --height 1440 \
  --palette sky-terracotta \
  --shadow crosshatch \
  --no-frame

# 5. Run automated loop/margin/steadiness QA + 5x4 contact sheet
python3 scripts/qa_verify.py bottle.mp4 --out-dir qa/ --prefix bottle

# 6. Bundle into a single offline shareable HTML (inlines iso-engine.js)
python3 scripts/package_standalone.py examples/mineral-water-bottle.html dist/bottle-standalone.html
```

## Repository Structure

```text
exploded-iso-motion/
├── SKILL.md                           # Agent Skill entry & workflow
├── README.md                          # Documentation & previews
├── LICENSE                            # MIT License
├── assets/                            # Lightweight README preview GIFs & palette grid
├── templates/
│   ├── iso-engine.js                  # Zero-dependency 30° isometric Canvas 2D engine
│   └── starter.html                   # Minimal starter template
├── scripts/
│   ├── render.mjs                     # Zero-dependency Chrome CDP + ffmpeg renderer
│   ├── qa_verify.py                   # Seamless loop, clipping & steadiness QA verifier
│   └── package_standalone.py          # Single-file offline HTML bundler
├── references/
│   ├── style-and-motion-spec.md       # Palettes, line weights, timing & object playbook
│   └── engine-api.md                  # Full primitive & CLI API reference
└── examples/
    ├── arcade.html                    # FIG. 01 — Retro Arcade Cabinet
    ├── boombox.html                   # FIG. 02 — Retro Boombox (PCB + lateral faceplate)
    ├── espresso.html                  # FIG. 03 — Espresso Machine (boiler + pour + gauge)
    └── mineral-water-bottle.html      # FIG. 04 — Mineral Water Bottle (translucent + curved label)
```

## License

MIT
