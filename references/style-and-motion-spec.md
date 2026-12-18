# Exploded Iso Motion — Style & Motion Specification

Design & engineering specification for the **Industrial Monograph / Swiss Drafting** isometric exploded-view animation system.

## 1. Delivery Format

| Property | Default | Alternatives |
|---|---|---|
| Resolution | `1080 × 1080` (1:1) | `1080 × 1440` (3:4 portrait), `1920 × 1080` (16:9) |
| Frame rate | `60 fps` | `30 fps` for GIF / `--preview` |
| Duration | `7.0 s` (`420` frames) | `5–9 s` (scale timeline timestamps proportionally) |
| Loop | Seamless (`frame 0 == frame N`) | `MAE < 1.5` and `max < 25` |
| Codec | H.264 (`libx264`, `yuv420p`, `crf 15`) | Optional palette-optimized looping GIF |
| Audio | Silent by default | Optional subtle mechanical click/hum in post |

## 2. Projection & Coordinate System

True **30° isometric** orthographic projection (not 26.565° pixel-art dimetric):

```js
COS30 = Math.sqrt(3) / 2; // 0.8660254
SIN30 = 0.5;
iso(x, y, z) = [(x - y) * COS30, (x + y) * SIN30 - z]
```

- **`+X`**: down-right (`+30°`) — `right` face (`x = x1`) is **shaded**.
- **`+Y`**: down-left (`+150°`) — `front` face (`y = y1`) faces the viewer & upper-left light (**lit**).
- **`+Z`**: straight up — `top` face (`z = z1`) is **bright**.
- Base plinth top surface always sits at **`z = 0`** (dual-band bevel extends down to `z = -h`, typically `h = 0.22–0.24`).

## 3. Color Palette & Shading Discipline

**Strict rule:** zero gradients, zero blurry drop shadows, zero glossy 3D highlights, zero 3+ competing accent hues. Every object uses **warm/cool neutrals + tinted dark ink + at most 2 curated accents**. Always reference semantic palette tokens (`accent1`, `accent2`, `charcoal`, `white`, `light`, `mid`, `dark`, `deep`) so every scene switches cleanly across all 5 palettes.

### 6 Complete Visual Style Presets (`--style`)

| Style | Frame Chrome | Backdrop | Shadow | Plinth | Ink & Special |
|---|---|---|---|---|---|
| `monograph` *(default)* | Hairline L-tick `FIG. XX` + status dot | Warm cream + `36 px` micro dots | `dots` (halftone) | `crosshair` | `2.15 px` deep slate (`sage-vermilion`) |
| `blueprint` | Double-border CAD + bottom-right title block | Prussian blue + 18/72 px mm grid | `crosshatch` | `grid` | `1.9 px` white-cyan technical ink (`blueprint-cyan`) |
| `cyber-terminal` | Corner brackets `[ ]` + glowing LED telemetry | Obsidian + soft radial glow + `+` grid | `dots` (emerald) | `crosshair` | `1.85 px` titanium silver (`obsidian-lime`) |
| `risograph` | Double-line zine frame + solid corner stamps | Warm cream + deterministic paper grain | `dots` (coarse cobalt) | `grid` | `2.35 px` indigo + **`(+2.4, +1.8)px` 2-pass color offset** (`riso-coral`) |
| `clay-minimal` | None (`frame: false`) | Clean warm alabaster gallery | `solid` (soft taupe) | `plain` | `1.15 px` soft tonal hairlines (`clay-nordic`) |
| `retro-mac` | 1984 pinstripe window bar + close box + hard shadow | 1-bit stippled desktop border | `dither` (1-bit checker) | `grid` | `2.3 px` pure black ink (`playdate-ink`) |

### 10 Built-in Original Palettes (`--palette`)

| Palette ID | Backdrop (`bg`) | Tinted Ink | `accent1` (broad hero plane) | `accent2` (tactile focal punch) |
|---|---|---|---|---|
| `sage-vermilion` *(default)* | `#F4F0E7` | `#1E262A` | `#94C9AB` / `#61997A` (Eucalyptus Sage) | `#E85A3A` / `#B2381D` (Signal Vermilion) |
| `cobalt-butter` | `#F5F1E8` | `#1B2438` | `#F5D365` / `#CBA332` (Butter Yellow) | `#3466E8` / `#1E43AD` (Swiss Cobalt) |
| `sky-terracotta` | `#F2F3F5` | `#1A2330` | `#8FB9F2` / `#5987C7` (Nordic Sky) | `#DF6B47` / `#A84325` (Warm Terracotta) |
| `oat-lavender` | `#F4EFEA` | `#231D29` | `#C2B1E8` / `#8E78BD` (Dusty Lavender) | `#E59F2C` / `#AD7010` (Warm Ochre) |
| `blueprint-ink` | `#F3F5F8` | `#1A3870` | `#C9DCFA` / `#8EAEE0` (Cyanotype Wash) | `#1F4B99` / `#112C5E` (Deep Drafting Ink) |
| `blueprint-cyan` *(dark)* | `#0E325E` | `#EDF6FF` | `#2E8BC0` / `#1B5B85` (Drafting Cyan) | `#E8A838` / `#A87118` (Technical Amber) |
| `obsidian-lime` *(dark)* | `#11141B` | `#E4ECF7` | `#28B87E` / `#167B52` (Cyber Emerald) | `#FF5E36` / `#BD3717` (Laser Orange) |
| `riso-coral` | `#FBF3E2` | `#1B2852` | `#69C9BC` / `#3A998C` (Riso Mint-Teal) | `#FF5B52` / `#C4322B` (Fluo Coral) |
| `clay-nordic` | `#F5F2EC` | `#746C63` | `#A3BDD4` / `#7290AC` (Glacier Ceramic) | `#E39370` / `#B36646` (Soft Clay) |
| `playdate-ink` | `#E8E5DA` | `#111111` | `#FFC933` / `#C9960E` (Playdate Yellow) | `#FF5429` / `#BD2E0C` (Retro Vermilion) |

## 4. Graphic Language: Ink, Plinth, Shadows & Drafting Frame

Calibrated automatically to the **assembled** `1080 × 1080` scale so line weights gently scale with zoom and stay consistent regardless of world unit size:

- **Dual-weight ink**: primary structural outline `u.ink = 2.15 px` (`lineJoin/lineCap: 'round'`); interior detail lines `u.detail ≈ 1.03 px` (decals, vents, ticks, arcs, ribs, steam).
- **Stepped dual-band plinth (`slabStyle`)**:
  - `crosshair` *(default)*: faint inset perimeter border + crisp `+` registration ticks at tile intersections + dual-band beveled edge with darker lower lip + subtle recessed shadow skirt.
  - `grid`: classic continuous tile lines.
  - `plain`: flat uncluttered plinth top.
- **Cast shadow (`shadowStyle`)**: upper-back-left light projects `(x, y, z)` → `(x + 0.45z, y + 0.16z, 0)`, clipped to the **union** of shadow polygons (never double-darkening overlaps) and clipped to the plinth top.
  - `dots` *(default)*: world-space isometric **halftone dot matrix** (`dotStepPx = 8.4`, `r = 1.35 px`) over a soft tinted wash (`6.5%` ink).
  - `crosshatch`: dual-axis architectural cross-hatching (`x = const` and `y = const`).
  - `solid`: clean hard-edged flat tinted shadow.
- **Dashed alignment guide axes (`showGuides = true`)**: automatically connects each separated layer's center back to its assembled seam anchor (`1.1 × detail`, `4.5 px` dash/gap, tiny anchor dot), drawn on layer `-3` behind all 3D parts and fading out smoothly as the layer lands.
- **Editorial print frame (`frame = true`)**: `40 px` inset hairline rule, L-shaped corner ticks, mid-edge ticks, `36 px` ultra-subtle paper dot matrix, top-left `FIG. XX / TITLE`, top-right live status dot + phase label, bottom-left `ISO 30° · ORTHOGRAPHIC`, bottom-right `60 FPS · 7.0S LOOP` (intentionally free of ticking digits so `frame 0` and `frame N` match identically).

## 5. Exact 7.0-Second Seamless Loop Timeline

```text
0.00s   0.55s        0.72s       1.85s 2.10s  2.50s     3.35s          5.45s     5.98s  6.12s     6.80s 7.00s
|-------|------------|-----------|-----|------|---------|--------------|---------|------|---------|-----|
 Exploded   Shadow     Staggered  Punch  Hold   Power-On  Active Loop   Power-Down Gap   Re-Explode Hold
  Hold      Fade-In    Snap+Settl Settle        (0 -> 1)   (steady)      (1 -> 0)       (2x faster!) (=0s)
```

| Phase | Time (s) | Easing & Physics |
|---|---|---|
| Exploded Hold | `0.00 – 0.55` | Still drafting framing (`760 × 740` box inside print frame); dashed guides visible |
| Shadow Fade-In | `0.58 – 1.00` | `easeInOutQuad` (`0 → 1`) as assembly starts |
| Staggered Assembly | `0.72 – 2.05` | 3–6 layers, bottom-to-top stagger (`~0.16–0.26 s`). Each layer: **`0.42 s` `easeInCubic` magnetic glide** + **`0.24 s` damped `5.2%` spring settle** |
| Camera Auto-Fit | `1.30 – 2.10` | Live bounding box tracks inside `760 × 740` (`cy=526`), capped at `1.11×` assembled scale, then `easeInOutCubic` settles into centered **`650 × 650` (`cy=544`)** |
| Micro-Hold | `2.10 – 2.50` | Pause to appreciate the assembled silhouette |
| Power-On | `2.50 – 3.35` | `easeOutCubic` (`0 → 1`) — cap unscrews, gauge rises, antenna extends, shutters lift, screen boots |
| Active Loop | `3.35 – 5.45` | Rock-steady camera (`0 px` jitter); cyclic micro-motion (bubbles, steam, game play, soundwaves, pour) |
| Power-Down | `5.45 – 5.98` | `easeInOutCubic` (`1 → 0`) — cleanly reverts every state change (including liquid levels & indicator colors!) |
| Re-Explode | `6.12 – 6.80` | **Reverse top-to-bottom stagger** (`~0.05–0.08 s` per layer), `0.46 s` `easeInOutCubic` — roughly 2× snappier; guides re-appear, shadow fades out |
| End Hold | `6.80 – 7.00` | Exact exploded state identical to `t = 0.00 s` |

### Procedural Foley & Acoustic Pairing
Every timeline event maps directly to deterministic 48kHz stereo synthesis (identical in browser Web Audio and exported MP4 AAC audio):
- **Assembly (`aStart .. hitT + bounceDur`)**: swept pink-noise air-glide → optional lateral rail-slide brush → ascending pentatonic physical body thock + bandpass detent click → delicate spring-settle micro-tick → subtle fifth-interval confirmation latch after the last layer seats.
- **Active (`aliveInStart .. aliveOutEnd`)**: scene-specific procedural soundscape (`fizz`, `brew`, `boombox`, `arcade`, `chime`, `mechanical`) that resolves cleanly before re-explosion.
- **Re-Explode (`rStart .. rStart + reExplodeDur`)**: top-to-bottom descending suction/magnetic pop-unlatch + upward lift whoosh with circular buffer wrap so `t = 7.00 s → 0.00 s` loops without clicks.
- **6 Style Acoustic Profiles**: `monograph→tactile`, `blueprint→drafting`, `cyber-terminal→cyber`, `risograph→analog`, `clay-minimal→ceramic`, `retro-mac→retro-1bit`.

## 6. Object Design Playbook (Anatomy + Active Action)

| Subject | Hidden Interior / Core | Explode Axes | Active Action (Power-On → Loop → Down) | Floor Props |
|---|---|---|---|---|
| **Espresso machine** | Boiler + pump + pipe | `+Z` shell/lid, `+Y` group head/portafilter | Gauge sweeps up, LEDs blink, espresso pours & cup fills/resets, steam rises | Tamper, bean canister |
| **Mineral water bottle** | Sparkling water column | `+Z` base/PET/shoulder/ring/cap, `+Y` curved `PURE` label | Cap twists & lifts, bubbles rise & escape, droplets & `+` sparkles twinkle | Tumbler w/ ice cube on coaster, droplets |
| **Retro boombox** | PCB + capacitors + IC + drivers | `+Z` shell/handle/antenna, `+Y` faceplate/buttons | Antenna extends, speaker pulses + soundwaves, tuning needle glides, mug steams | Coffee mug, cassette stack |
| **Retro arcade** | CRT screen module | `+Z` deck/torso/marquee | `INSERT COIN` → pixel shooter mini-game, joystick & buttons animate, marquee chases | Pedestal stool, 4 tokens |
| **Retro camera** | Sensor chip + prism + shutter | `+Z` top dial plate/flash, `+Y` lens barrel/cap | Lens extends, flash pops up & pulses, viewfinder LED blinks | 2 film canisters |
| **Vinyl turntable** | Motor coil + belt + preamp PCB | `+Z` platter/record/dust cover/tonearm | Tonearm swings onto vinyl, record spins, soundwaves pulse | Record sleeve stack, puck |
| **Gaming handheld** | PCB + battery + speaker | `+Z` rear shell, `+Y` front bezel + buttons | Screen boots & plays pixel game, D-pad/buttons press | 2 game cartridges |
| **Mechanical keyboard** | PCB + foam + switch plate | `+Z` plate/keycaps/knob | Keys ripple-type in wave, rotary knob twists, LED bar pulses | Keycap puller, coiled cable |
| **Vending machine** | Spiral racks + compressor | `+Z` top sign, `+Y` glass door + dispenser | Interior lights on, spiral turns, can drops into tray | Trash bin, coin stack |
| **Pop-up toaster** | Nichrome heating coils | `+Z` outer shell/toast slices, `+Y` lever | Lever drops, coils glow, toast pops up with steam | Butter dish, tiny plate |

## 7. Anti-Patterns to Avoid

- **No floating gaps when assembled** — every stacked layer's `z` must equal the sum of heights beneath it.
- **No camera jump during `alive`** — always call `scene.reserveBounds(x, y, z)` for any extending part (antenna, lifted cap, umbrella, flash).
- **No un-reverted stateful visuals** — filled cups, lit LEDs, open lids, or moved needles must return smoothly to their dormant `t = 0` value before `t = 6.0 s` (`qa_verify.py` enforces `seam_max < 25`).
- **No hardcoded palette hexes for hero accents** — use `pal.accent1`, `pal.accent2`, and neutral tokens so palette switching works seamlessly.
- **No overcrowded plinth** — leave generous margin around the hero so the `+` crosshairs and halftone dot shadow breathe.
