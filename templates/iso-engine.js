/**
 * exploded-iso-motion — True 30° Isometric Exploded-View Assembly Engine
 * Original "Industrial Monograph / Swiss Drafting" visual style:
 *   - Warm drafting paper backdrop with subtle architectural print frame & corner ticks
 *   - Deep tinted ink (dual-weight 2.2px structural / 1.0px technical detail)
 *   - Stepped isometric plinth with '+' registration crosshairs (or classic tile / plain)
 *   - World-space isometric halftone dot-matrix cast shadows (plus 'solid' / 'crosshatch')
 *   - Faint dashed explosion guide lines with seam anchor dots while separated
 *   - 3D AABB topological painter's sort (with interior-nesting support)
 *   - 7.0s (60fps) seamless loop timeline with damped-spring lock-in & auto-fit camera
 *   - Warm-glass interactive preview HUD (auto-hidden when ?render=1 is passed)
 */
(function (global) {
  'use strict';

  const COS30 = Math.sqrt(3) / 2; // 0.8660254037844386
  const SIN30 = 0.5;
  const REF_SIZE = 1080;

  // ---------- Original Curated Palettes ----------
  // Each color token has { top, front (down-left, lit), right (down-right, shaded) }
  const PALETTES = {
    'cobalt-butter': {
      name: 'Cobalt & Butter',
      bg: '#F5F1E8',
      paperDot: 'rgba(27, 36, 56, 0.055)',
      frameLine: 'rgba(27, 36, 56, 0.16)',
      frameTick: 'rgba(27, 36, 56, 0.48)',
      frameText: 'rgba(27, 36, 56, 0.56)',
      ink: '#1B2438',
      grid: 'rgba(27, 36, 56, 0.28)',
      guide: 'rgba(27, 36, 56, 0.40)',
      shadowTint: 'rgba(27, 36, 56, 0.065)',
      shadowDot: 'rgba(27, 36, 56, 0.46)',
      hatch: 'rgba(27, 36, 56, 0.42)',
      slab:     { top: '#ECE6D8', front: '#D7CEBC', right: '#C2B7A2' },
      slabLip:  { front: '#C9BFA9', right: '#B3A790' },
      white:    { top: '#FCFBF7', front: '#F3EFE6', right: '#DDD6C7' },
      light:    { top: '#DFDDD6', front: '#C8C5BC', right: '#A5A298' },
      mid:      { top: '#939BA8', front: '#7C8594', right: '#606978' },
      charcoal: { top: '#435068', front: '#5D6E8B', right: '#354055' },
      dark:     { top: '#2C3649', front: '#3B475E', right: '#222A3A' },
      deep:     { top: '#1E2636', front: '#273144', right: '#161C29' },
      accent1:  { top: '#F5D365', front: '#F2CC55', right: '#CBA332' }, // warm butter yellow
      accent2:  { top: '#3466E8', front: '#2F60DF', right: '#1E43AD' }, // swiss cobalt blue
      glow:     'rgba(255, 250, 224, 0.78)',
    },
    'sage-vermilion': {
      name: 'Sage & Vermilion',
      bg: '#F4F0E7',
      paperDot: 'rgba(30, 38, 42, 0.055)',
      frameLine: 'rgba(30, 38, 42, 0.16)',
      frameTick: 'rgba(30, 38, 42, 0.48)',
      frameText: 'rgba(30, 38, 42, 0.56)',
      ink: '#1E262A',
      grid: 'rgba(30, 38, 42, 0.28)',
      guide: 'rgba(30, 38, 42, 0.40)',
      shadowTint: 'rgba(30, 38, 42, 0.065)',
      shadowDot: 'rgba(30, 38, 42, 0.46)',
      hatch: 'rgba(30, 38, 42, 0.42)',
      slab:     { top: '#EAE5D8', front: '#D4CEC0', right: '#BFB8A8' },
      slabLip:  { front: '#C6BFAF', right: '#B0A897' },
      white:    { top: '#FBF9F4', front: '#F1EDE3', right: '#DAD4C6' },
      light:    { top: '#DCD9D0', front: '#C4C0B5', right: '#A19D91' },
      mid:      { top: '#8E9591', front: '#777F7B', right: '#5C6460' },
      charcoal: { top: '#434E52', front: '#5B6A6F', right: '#353F42' },
      dark:     { top: '#2D363A', front: '#3B464B', right: '#222A2D' },
      deep:     { top: '#1F2629', front: '#273034', right: '#171D1F' },
      accent1:  { top: '#94C9AB', front: '#89C1A1', right: '#61997A' }, // eucalyptus sage
      accent2:  { top: '#E85A3A', front: '#E05232', right: '#B2381D' }, // signal vermilion
      glow:     'rgba(255, 248, 232, 0.78)',
    },
    'sky-terracotta': {
      name: 'Sky & Terracotta',
      bg: '#F2F3F5',
      paperDot: 'rgba(26, 35, 48, 0.055)',
      frameLine: 'rgba(26, 35, 48, 0.15)',
      frameTick: 'rgba(26, 35, 48, 0.46)',
      frameText: 'rgba(26, 35, 48, 0.56)',
      ink: '#1A2330',
      grid: 'rgba(26, 35, 48, 0.26)',
      guide: 'rgba(26, 35, 48, 0.38)',
      shadowTint: 'rgba(26, 35, 48, 0.065)',
      shadowDot: 'rgba(26, 35, 48, 0.44)',
      hatch: 'rgba(26, 35, 48, 0.40)',
      slab:     { top: '#E5E8ED', front: '#CDD2DB', right: '#B6BDC9' },
      slabLip:  { front: '#BEC4CF', right: '#A6AEBC' },
      white:    { top: '#FAFBFD', front: '#EFF2F6', right: '#D4DAE3' },
      light:    { top: '#D8DDE4', front: '#C0C7D1', right: '#9AA3B0' },
      mid:      { top: '#8B95A3', front: '#747F8E', right: '#596372' },
      charcoal: { top: '#414D5E', front: '#5A697E', right: '#333D4B' },
      dark:     { top: '#2B3442', front: '#394557', right: '#202833' },
      deep:     { top: '#1D2430', front: '#252E3D', right: '#151A24' },
      accent1:  { top: '#8FB9F2', front: '#82B0EE', right: '#5987C7' }, // nordic sky
      accent2:  { top: '#DF6B47', front: '#D6613E', right: '#A84325' }, // warm terracotta
      glow:     'rgba(244, 249, 255, 0.78)',
    },
    'oat-lavender': {
      name: 'Oat & Lavender',
      bg: '#F4EFEA',
      paperDot: 'rgba(35, 29, 41, 0.055)',
      frameLine: 'rgba(35, 29, 41, 0.16)',
      frameTick: 'rgba(35, 29, 41, 0.46)',
      frameText: 'rgba(35, 29, 41, 0.56)',
      ink: '#231D29',
      grid: 'rgba(35, 29, 41, 0.26)',
      guide: 'rgba(35, 29, 41, 0.38)',
      shadowTint: 'rgba(35, 29, 41, 0.065)',
      shadowDot: 'rgba(35, 29, 41, 0.44)',
      hatch: 'rgba(35, 29, 41, 0.40)',
      slab:     { top: '#E9E1D9', front: '#D4C9BE', right: '#BFB2A5' },
      slabLip:  { front: '#C6B9AD', right: '#B0A194' },
      white:    { top: '#FCF9F6', front: '#F2ECE6', right: '#DCD3C9' },
      light:    { top: '#DDD6CE', front: '#C5BCB3', right: '#A2988E' },
      mid:      { top: '#948C99', front: '#7D7582', right: '#615A66' },
      charcoal: { top: '#4B4454', front: '#665D72', right: '#3B3542' },
      dark:     { top: '#332E3B', front: '#433C4D', right: '#26222C' },
      deep:     { top: '#221E29', front: '#2B2633', right: '#18151D' },
      accent1:  { top: '#C2B1E8', front: '#B7A4E3', right: '#8E78BD' }, // dusty lavender
      accent2:  { top: '#E59F2C', front: '#DC9623', right: '#AD7010' }, // warm ochre
      glow:     'rgba(255, 250, 236, 0.78)',
    },
    'blueprint-ink': {
      name: 'Blueprint Ink',
      bg: '#F3F5F8',
      paperDot: 'rgba(26, 56, 112, 0.065)',
      frameLine: 'rgba(26, 56, 112, 0.20)',
      frameTick: 'rgba(26, 56, 112, 0.56)',
      frameText: 'rgba(26, 56, 112, 0.64)',
      ink: '#1A3870',
      grid: 'rgba(26, 56, 112, 0.30)',
      guide: 'rgba(26, 56, 112, 0.44)',
      shadowTint: 'rgba(26, 56, 112, 0.08)',
      shadowDot: 'rgba(26, 56, 112, 0.44)',
      hatch: 'rgba(26, 56, 112, 0.42)',
      slab:     { top: '#E6ECF5', front: '#CCD8EB', right: '#B2C3DE' },
      slabLip:  { front: '#BCCBE3', right: '#A1B4D4' },
      white:    { top: '#FCFDFE', front: '#F0F4FA', right: '#D3DFEF' },
      light:    { top: '#D5E0F0', front: '#BACAE2', right: '#92A8CC' },
      mid:      { top: '#7F99C4', front: '#6682B2', right: '#4B6796' },
      charcoal: { top: '#31528F', front: '#476CB0', right: '#254073' },
      dark:     { top: '#213D73', front: '#2E4E8C', right: '#172E59' },
      deep:     { top: '#152B54', front: '#1D3769', right: '#0F2040' },
      accent1:  { top: '#C9DCFA', front: '#BBD2F7', right: '#8EAEE0' }, // cyanotype wash
      accent2:  { top: '#1F4B99', front: '#1A4085', right: '#112C5E' }, // deep drafting ink
      glow:     'rgba(232, 242, 255, 0.80)',
    },
  };
  const DEFAULT_PALETTE = 'sage-vermilion';

  // ---------- Math & Easing ----------
  function clamp(v, a = 0, b = 1) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function invLerp(a, b, v) { return b === a ? 0 : clamp((v - a) / (b - a), 0, 1); }
  function smoothstep(t) { const x = clamp(t); return x * x * (3 - 2 * x); }
  function easeInQuad(t) { const x = clamp(t); return x * x; }
  function easeOutQuad(t) { const x = clamp(t); return 1 - (1 - x) * (1 - x); }
  function easeInOutQuad(t) { const x = clamp(t); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function easeInCubic(t) { const x = clamp(t); return x * x * x; }
  function easeOutCubic(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(t) { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutQuart(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 4); }
  function easeInOutQuart(t) { const x = clamp(t); return x < 0.5 ? 8 * Math.pow(x, 4) : 1 - Math.pow(-2 * x + 2, 4) / 2; }
  function easeOutBack(t, s = 1.45) {
    const x = clamp(t);
    const c3 = s + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
  }

  /**
   * Returns 1.0 when fully exploded, 0.0 when fully assembled.
   * Swift magnetic glide-in (easeInCubic) with a crisp, tight damped-spring settle (~5.2%).
   */
  function dropBounceOffset(localT, fallDur = 0.42, bounceDur = 0.24, bounceAmp = 0.052) {
    if (localT <= 0) return 1;
    if (localT < fallDur) {
      const u = localT / fallDur;
      return 1 - u * u * u;
    }
    const bt = localT - fallDur;
    if (bt < bounceDur) {
      const u = bt / bounceDur;
      return bounceAmp * Math.sin(u * Math.PI) * (1 - u * 0.35);
    }
    return 0;
  }

  function iso(x, y, z) {
    return [(x - y) * COS30, (x + y) * SIN30 - z];
  }

  // ---------- Color helpers ----------
  function parseHex(hex) {
    const h = hex.replace('#', '');
    const n = h.length === 3
      ? parseInt(h[0]+h[0]+h[1]+h[1]+h[2]+h[2], 16)
      : parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shadeHex(hex, factor) {
    const [r, g, b] = parseHex(hex);
    return `rgb(${clamp(Math.round(r * factor), 0, 255)},${clamp(Math.round(g * factor), 0, 255)},${clamp(Math.round(b * factor), 0, 255)})`;
  }
  function mixHex(a, b, t) {
    const [r1, g1, b1] = parseHex(a);
    const [r2, g2, b2] = parseHex(b);
    return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
  }
  function resolveColor(pal, color) {
    if (!color) return pal.charcoal;
    if (typeof color === 'string') {
      if (pal[color] && typeof pal[color] === 'object') return pal[color];
      return { top: color, front: color, right: shadeHex(color, 0.78) };
    }
    return {
      top: color.top || color.front || '#888888',
      front: color.front || color.top || '#888888',
      right: color.right || shadeHex(color.front || color.top || '#888888', 0.78),
    };
  }
  function resolveFlat(pal, color, face = 'top') {
    if (!color) return pal.ink;
    if (typeof color === 'string') {
      if (typeof pal[color] === 'string') return pal[color];
      if (pal[color] && typeof pal[color] === 'object') return pal[color][face] || pal[color].top;
      return color;
    }
    return color[face] || color.top || pal.ink;
  }

  // ---------- 2D Convex Hull (Monotone Chain) ----------
  function convexHull2D(pts) {
    if (pts.length <= 2) return pts.slice();
    const sorted = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    for (const p of sorted) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    }
    const upper = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
      const p = sorted[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  // ---------- Timeline ----------
  function createTimeline(cfg = {}) {
    const duration = cfg.duration ?? 7.0;
    const holdStart = cfg.holdStart ?? 0.55;
    const assembleStart = cfg.assembleStart ?? 0.72;
    const assembleSpan = cfg.assembleSpan ?? 0.68; // spread between layer 0 and last layer start
    const fallDur = cfg.fallDur ?? 0.45;
    const bounceDur = cfg.bounceDur ?? 0.22;
    const bounceAmp = cfg.bounceAmp ?? 0.045;
    const shadowInStart = cfg.shadowInStart ?? 0.58;
    const shadowInEnd = cfg.shadowInEnd ?? 1.00;

    const aliveInStart = cfg.aliveInStart ?? 2.50;
    const aliveInEnd = cfg.aliveInEnd ?? 3.35;
    const aliveOutStart = cfg.aliveOutStart ?? 5.45;
    const aliveOutEnd = cfg.aliveOutEnd ?? 5.98;

    const reExplodeStart = cfg.reExplodeStart ?? 6.12;
    const reExplodeSpan = cfg.reExplodeSpan ?? 0.22; // snappy reverse stagger
    const reExplodeDur = cfg.reExplodeDur ?? 0.46;
    const shadowOutStart = cfg.shadowOutStart ?? 6.32;
    const shadowOutEnd = cfg.shadowOutEnd ?? 6.72;

    const lastLayerHit = assembleStart + assembleSpan + fallDur; // ~1.85s
    const settleStart = cfg.settleStart ?? (lastLayerHit - 0.04);
    const settleEnd = cfg.settleEnd ?? (lastLayerHit + 0.24);
    const unsettleStart = cfg.unsettleStart ?? reExplodeStart;
    const unsettleEnd = cfg.unsettleEnd ?? (reExplodeStart + 0.26);

    function evaluate(rawT, manualMode = null) {
      // Seamless wrap
      const t = ((rawT % duration) + duration) % duration;

      function layerFactor(index, count) {
        const n = Math.max(1, count);
        const frac = n === 1 ? 0 : index / (n - 1);
        const aStart = assembleStart + frac * assembleSpan;
        // Reverse stagger on re-explode: top (highest index) lifts first!
        const rStart = reExplodeStart + (1 - frac) * reExplodeSpan;

        if (t < aStart) return 1;
        if (t < aStart + fallDur + bounceDur) {
          return dropBounceOffset(t - aStart, fallDur, bounceDur, bounceAmp);
        }
        if (t < rStart) return 0;
        if (t < rStart + reExplodeDur) {
          return easeInOutCubic((t - rStart) / reExplodeDur);
        }
        return 1;
      }

      let shadowAlpha = 0;
      if (t >= shadowInStart && t < shadowInEnd) {
        shadowAlpha = easeInOutQuad(invLerp(shadowInStart, shadowInEnd, t));
      } else if (t >= shadowInEnd && t < shadowOutStart) {
        shadowAlpha = 1;
      } else if (t >= shadowOutStart && t < shadowOutEnd) {
        shadowAlpha = 1 - easeInOutQuad(invLerp(shadowOutStart, shadowOutEnd, t));
      }

      let alive = 0;
      if (t >= aliveInStart && t < aliveInEnd) {
        alive = easeOutCubic(invLerp(aliveInStart, aliveInEnd, t));
      } else if (t >= aliveInEnd && t < aliveOutStart) {
        alive = 1;
      } else if (t >= aliveOutStart && t < aliveOutEnd) {
        alive = 1 - easeInOutCubic(invLerp(aliveOutStart, aliveOutEnd, t));
      }

      const aliveLinear = t <= aliveInStart ? 0
        : t < aliveInEnd ? invLerp(aliveInStart, aliveInEnd, t)
        : t < aliveOutStart ? 1
        : t < aliveOutEnd ? 1 - invLerp(aliveOutStart, aliveOutEnd, t)
        : 0;

      // Camera settle blend: 0 = dynamic 800px exploded framing, 1 = centered 700px assembled framing
      let settleBlend = 0;
      if (t >= settleStart && t < settleEnd) {
        settleBlend = easeInOutCubic(invLerp(settleStart, settleEnd, t));
      } else if (t >= settleEnd && t < unsettleStart) {
        settleBlend = 1;
      } else if (t >= unsettleStart && t < unsettleEnd) {
        settleBlend = 1 - easeInOutCubic(invLerp(unsettleStart, unsettleEnd, t));
      }

      let phase = 'Exploded';
      if (t >= shadowInStart && t < settleEnd) phase = 'Assembling';
      else if (t >= settleEnd && t < aliveInStart) phase = 'Assembled';
      else if (t >= aliveInStart && t < aliveInEnd) phase = 'Power On';
      else if (t >= aliveInEnd && t < aliveOutStart) phase = 'Alive';
      else if (t >= aliveOutStart && t < aliveOutEnd) phase = 'Power Down';
      else if (t >= reExplodeStart && t < reExplodeStart + reExplodeSpan + reExplodeDur) phase = 'Exploding';
      else if (t >= holdStart && t < shadowInStart) phase = 'Exploded';

      return {
        t,
        duration,
        layerFactor,
        shadowAlpha,
        alive,
        aliveLinear,
        aliveTime: Math.max(0, t - aliveInStart),
        aliveDur: aliveOutEnd - aliveInStart,
        settleBlend,
        phase,
        offset(layerIdx, layerCount, vec) {
          const f = layerFactor(layerIdx, layerCount);
          return [vec[0] * f, vec[1] * f, vec[2] * f, f];
        },
        // Instant pose factor helper for a specific [start, end] window
        window(a, b, ease = easeInOutCubic) {
          return ease(invLerp(a, b, t));
        },
      };
    }

    return { duration, evaluate, aliveInStart, aliveInEnd, aliveOutStart, aliveOutEnd, settleEnd, reExplodeStart };
  }

  // ---------- Scene Builder ----------
  class IsoScene {
    constructor(palette, strokePx = 2.15, styleOpts = {}) {
      this.pal = palette;
      this.strokePx = strokePx;
      this.shadowStyle = styleOpts.shadowStyle || 'dots'; // 'dots' | 'crosshatch' | 'solid'
      this.slabStyle = styleOpts.slabStyle || 'crosshair'; // 'crosshair' | 'grid' | 'plain'
      this.showGuides = styleOpts.showGuides !== false;
      this.items = [];
      this.slabRect = null; // { x0, y0, x1, y1 } for optional shadow clipping
      this.offsetStack = [[0, 0, 0]];
      this.boundsMinX = Infinity;
      this.boundsMaxX = -Infinity;
      this.boundsMinY = Infinity;
      this.boundsMaxY = -Infinity;
      this.shadowAlpha = 0;
      this.shadowDir = [0.46, 0.16];
      this.shadowPolys = [];
      this.extraBoundsPts = [];
      this._seq = 0;
    }

    get curOffset() {
      return this.offsetStack[this.offsetStack.length - 1];
    }

    pushOffset(dx, dy, dz) {
      const [ox, oy, oz] = this.curOffset;
      this.offsetStack.push([ox + dx, oy + dy, oz + dz]);
    }

    popOffset() {
      if (this.offsetStack.length > 1) this.offsetStack.pop();
    }

    withOffset(dx, dy, dz, fn) {
      this.pushOffset(dx, dy, dz);
      try { fn(); } finally { this.popOffset(); }
    }

    withLayer(tl, idx, count, vec, fn, opts = {}) {
      const f = tl.layerFactor(idx, count);
      const ox = vec[0] * f, oy = vec[1] * f, oz = vec[2] * f;
      const startLen = this.items.length;
      this.withOffset(ox, oy, oz, () => fn(f));
      // Automatically draw subtle dashed industrial-drafting guide axis while layer is separated!
      if (this.showGuides && opts.guide !== false && f > 0.08 && Math.hypot(vec[0], vec[1], vec[2]) > 0.35) {
        let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let i = startLen; i < this.items.length; i++) {
          const it = this.items[i];
          if (it.layer < 0 || it.layer >= 4) continue;
          const a = it.aabb;
          if (a[0] < x0) x0 = a[0]; if (a[3] > x1) x1 = a[3];
          if (a[1] < y0) y0 = a[1]; if (a[4] > y1) y1 = a[4];
          if (a[2] < z0) z0 = a[2];
        }
        if (Number.isFinite(x0)) {
          const mx = (x0 + x1) * 0.5;
          const my = (y0 + y1) * 0.5;
          // Anchor at assembled seam (subtract current offset)
          const ax = mx - ox, ay = my - oy, az = Math.max(0, z0 - oz);
          const alpha = clamp((f - 0.08) / 0.35) * (opts.guideAlpha ?? 1);
          const pFrom = iso(ax, ay, az);
          const pTo = iso(mx, my, z0);
          this._addItem({
            layer: -3, // crisp behind all 3D parts, above slab & shadow
            aabb: [Math.min(ax, mx), Math.min(ay, my), Math.min(az, z0), Math.max(ax, mx), Math.max(ay, my), Math.max(az, z0)],
            includeInBounds: false,
            draw: (ctx, u) => {
              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.strokeStyle = this.pal.guide;
              ctx.lineWidth = u.detail * 1.1;
              ctx.setLineDash([u.px * 4.5, u.px * 4.5]);
              ctx.beginPath();
              ctx.moveTo(pFrom[0], pFrom[1]);
              ctx.lineTo(pTo[0], pTo[1]);
              ctx.stroke();
              ctx.setLineDash([]);
              // Tiny registration anchor dot at the seated target
              ctx.fillStyle = this.pal.guide;
              ctx.beginPath();
              ctx.arc(pFrom[0], pFrom[1], u.px * 2.1, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            },
          });
        }
      }
    }

    _shift(x, y, z) {
      const [ox, oy, oz] = this.curOffset;
      return [x + ox, y + oy, z + oz];
    }

    _expandBounds3(x, y, z) {
      const [sx, sy] = iso(x, y, z);
      if (sx < this.boundsMinX) this.boundsMinX = sx;
      if (sx > this.boundsMaxX) this.boundsMaxX = sx;
      if (sy < this.boundsMinY) this.boundsMinY = sy;
      if (sy > this.boundsMaxY) this.boundsMaxY = sy;
    }

    /** Reserve world-space point(s) in camera bounding box (e.g., extended antenna tip). */
    reserveBounds(x, y, z) {
      const [sx, sy] = iso(x, y, z);
      this.extraBoundsPts.push([sx, sy]);
    }

    _screenBBox(x0, y0, z0, x1, y1, z1) {
      // Exact 2D screen AABB of a 3D axis-aligned box in isometric projection
      return [
        (x0 - y1) * COS30,
        (x0 + y0) * SIN30 - z1,
        (x1 - y0) * COS30,
        (x1 + y1) * SIN30 - z0,
      ];
    }

    _addItem(spec) {
      const [sx0, sy0, sx1, sy1] = spec.sbox || this._screenBBox(...spec.aabb);
      if (spec.includeInBounds !== false) {
        if (sx0 < this.boundsMinX) this.boundsMinX = sx0;
        if (sx1 > this.boundsMaxX) this.boundsMaxX = sx1;
        if (sy0 < this.boundsMinY) this.boundsMinY = sy0;
        if (sy1 > this.boundsMaxY) this.boundsMaxY = sy1;
      }
      this.items.push({
        seq: this._seq++,
        layer: spec.layer ?? 0,
        aabb: spec.aabb,
        sbox: [sx0, sy0, sx1, sy1],
        interior: !!spec.interior,
        bias: spec.bias ?? 0,
        draw: spec.draw,
      });
    }

    /** Stepped isometric architectural plinth sitting with top surface at z = 0 (extends down to z = -h). */
    slab(w, d, h = 0.24, opts = {}) {
      const x0 = opts.x0 ?? 0;
      const y0 = opts.y0 ?? 0;
      const x1 = x0 + w;
      const y1 = y0 + d;
      const z0 = -h;
      const z1 = 0;
      const stepH = h * 0.36;
      const zMid = z0 + stepH;
      this.slabRect = { x0, y0, x1, y1 };
      const col = resolveColor(this.pal, opts.color || 'slab');
      const lip = this.pal.slabLip || { front: col.front, right: col.right };
      const grid = opts.grid === false ? null : (opts.grid ?? { nx: Math.round(w), ny: Math.round(d) });
      const gridColor = opts.gridColor || this.pal.grid;
      const style = opts.slabStyle || this.slabStyle;

      this._addItem({
        layer: -10,
        aabb: [x0, y0, z0, x1, y1, z1],
        draw: (ctx, u) => {
          const p = (x, y, z) => iso(x, y, z);
          const poly = (pts, fill, stroke = true, lw = u.ink) => {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.closePath();
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            if (stroke) { ctx.strokeStyle = this.pal.ink; ctx.lineWidth = lw; ctx.stroke(); }
          };

          // Subtle recessed shadow skirt beneath plinth for grounded editorial lift
          const lift = u.px * 5.5;
          ctx.save();
          ctx.beginPath();
          const sp = [p(x0,y1,z0), p(x1,y1,z0), p(x1,y0,z0)];
          ctx.moveTo(sp[0][0] + lift * 0.45, sp[0][1] + lift);
          ctx.lineTo(sp[1][0] + lift * 0.45, sp[1][1] + lift);
          ctx.lineTo(sp[2][0] + lift * 0.45, sp[2][1] + lift);
          ctx.lineTo(sp[2][0], sp[2][1]);
          ctx.lineTo(sp[1][0], sp[1][1]);
          ctx.lineTo(sp[0][0], sp[0][1]);
          ctx.closePath();
          ctx.fillStyle = this.pal.shadowTint || 'rgba(0,0,0,0.06)';
          ctx.fill();
          ctx.restore();

          // Top face
          poly([p(x0,y0,z1), p(x1,y0,z1), p(x1,y1,z1), p(x0,y1,z1)], col.top, false);

          // Optional delicate inset framing line inside plinth edge
          const inset = Math.min(w, d) * 0.045;
          if (style === 'crosshair') {
            ctx.save();
            ctx.strokeStyle = gridColor;
            ctx.globalAlpha = 0.52;
            ctx.lineWidth = u.grid * 0.85;
            const ip = [p(x0+inset,y0+inset,z1), p(x1-inset,y0+inset,z1), p(x1-inset,y1-inset,z1), p(x0+inset,y1-inset,z1)];
            ctx.beginPath();
            ctx.moveTo(ip[0][0], ip[0][1]);
            for (let i = 1; i < 4; i++) ctx.lineTo(ip[i][0], ip[i][1]);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
          }

          // Surface grid: '+' registration crosshairs (default original) vs classic full grid lines
          if (grid && (grid.nx > 1 || grid.ny > 1) && style !== 'plain') {
            ctx.save();
            ctx.strokeStyle = gridColor;
            ctx.lineWidth = u.grid;
            ctx.beginPath();
            if (style === 'crosshair') {
              const arm = Math.min(w / grid.nx, d / grid.ny) * 0.11;
              for (let i = 1; i < grid.nx; i++) {
                const gx = x0 + (w * i) / grid.nx;
                for (let j = 1; j < grid.ny; j++) {
                  const gy = y0 + (d * j) / grid.ny;
                  const a1 = p(gx - arm, gy, z1), a2 = p(gx + arm, gy, z1);
                  const b1 = p(gx, gy - arm, z1), b2 = p(gx, gy + arm, z1);
                  ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
                  ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]);
                }
              }
            } else {
              for (let i = 1; i < grid.nx; i++) {
                const gx = x0 + (w * i) / grid.nx;
                const a = p(gx, y0, z1), b = p(gx, y1, z1);
                ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
              }
              for (let j = 1; j < grid.ny; j++) {
                const gy = y0 + (d * j) / grid.ny;
                const a = p(x0, gy, z1), b = p(x1, gy, z1);
                ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
              }
            }
            ctx.stroke();
            ctx.restore();
          }

          // Top border + subtle dual-band stepped architectural bevels
          poly([p(x0,y0,z1), p(x1,y0,z1), p(x1,y1,z1), p(x0,y1,z1)], null, true);
          // Upper bevel band
          poly([p(x0,y1,z1), p(x1,y1,z1), p(x1,y1,zMid), p(x0,y1,zMid)], col.front, false);
          poly([p(x1,y1,z1), p(x1,y0,z1), p(x1,y0,zMid), p(x1,y1,zMid)], col.right, false);
          // Lower darker architectural base lip band
          poly([p(x0,y1,zMid), p(x1,y1,zMid), p(x1,y1,z0), p(x0,y1,z0)], lip.front, false);
          poly([p(x1,y1,zMid), p(x1,y0,zMid), p(x1,y0,z0), p(x1,y1,z0)], lip.right, false);
          // Thin groove separating upper bevel & lower lip
          ctx.save();
          ctx.strokeStyle = this.pal.ink;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = u.detail * 0.85;
          ctx.beginPath();
          const m0 = p(x0,y1,zMid), m1 = p(x1,y1,zMid), m2 = p(x1,y0,zMid);
          ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]);
          ctx.stroke();
          ctx.restore();
          // Crisp outer ink outlines of front & right bevel walls
          poly([p(x0,y1,z1), p(x1,y1,z1), p(x1,y1,z0), p(x0,y1,z0)], null, true);
          poly([p(x1,y1,z1), p(x1,y0,z1), p(x1,y0,z0), p(x1,y1,z0)], null, true);
        },
      });
    }

    /** Add a world-space 2D polygon [[x,y], ...] to the hatched cast shadow on z = 0. */
    addShadowPoly(ptsXY, opts = {}) {
      this.shadowPolys.push({ pts: ptsXY, alphaMul: opts.alphaMul ?? 1 });
    }

    /** Project an axis-aligned box's ground shadow onto z = 0 using light dir. */
    castBoxShadow(x, y, z, dx, dy, dz, opts = {}) {
      const [sxOff, syOff] = opts.dir || this.shadowDir;
      const zBase = Math.max(0, z);
      const zTop = Math.max(zBase, z + dz);
      const corners = [
        [x + zBase * sxOff, y + zBase * syOff],
        [x + dx + zBase * sxOff, y + zBase * syOff],
        [x + dx + zBase * sxOff, y + dy + zBase * syOff],
        [x + zBase * sxOff, y + dy + zBase * syOff],
        [x + zTop * sxOff, y + zTop * syOff],
        [x + dx + zTop * sxOff, y + zTop * syOff],
        [x + dx + zTop * sxOff, y + dy + zTop * syOff],
        [x + zTop * sxOff, y + dy + zTop * syOff],
      ];
      // Optional slight contact expansion toward front-left matching original look
      const pad = opts.pad ?? 0;
      if (pad > 0) {
        corners.push([x + pad * 0.2, y + dy + pad]);
        corners.push([x + dx, y + dy + pad]);
      }
      this.addShadowPoly(convexHull2D(corners), opts);
    }

    /** Project a vertical cylinder's shadow onto z = 0. */
    castCylinderShadow(cx, cy, z, r, h, opts = {}) {
      const [sxOff, syOff] = opts.dir || this.shadowDir;
      const pts = [];
      const N = 16;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        pts.push([px + z * sxOff, py + z * syOff]);
        pts.push([px + (z + h) * sxOff, py + (z + h) * syOff]);
      }
      this.addShadowPoly(convexHull2D(pts), opts);
    }

    /** Helper: set affine transform matching a box face so author draws in flat (u, v) world units. */
    static applyFaceTransform(ctx, face, x, y, z, dx, dy, dz) {
      if (face === 'front') {
        const [px, py] = iso(x, y + dy, z + dz);
        ctx.transform(COS30, SIN30, 0, 1, px, py);
      } else if (face === 'right') {
        const [px, py] = iso(x + dx, y + dy, z + dz);
        ctx.transform(COS30, -SIN30, 0, 1, px, py);
      } else if (face === 'top') {
        const [px, py] = iso(x, y, z + dz);
        ctx.transform(COS30, SIN30, -COS30, SIN30, px, py);
      }
    }

    /** Axis-aligned isometric box with optional decals on top / front (+Y) / right (+X). */
    box(x, y, z, dx, dy, dz, color = 'charcoal', opts = {}) {
      const [bx, by, bz] = this._shift(x, y, z);
      const x0 = bx, y0 = by, z0 = bz;
      const x1 = bx + dx, y1 = by + dy, z1 = bz + dz;
      const col = resolveColor(this.pal, color);
      const stroke = opts.stroke !== false;
      const strokeColor = opts.strokeColor || this.pal.ink;
      const lwMul = opts.lwMul ?? 1;
      const decals = opts.decals || null;
      const hideFaces = opts.hideFaces || {};
      const alpha = opts.alpha ?? 1;

      this._addItem({
        layer: opts.layer ?? 0,
        aabb: opts.sortBox ? [
          opts.sortBox[0] + this.curOffset[0], opts.sortBox[1] + this.curOffset[1], opts.sortBox[2] + this.curOffset[2],
          opts.sortBox[3] + this.curOffset[0], opts.sortBox[4] + this.curOffset[1], opts.sortBox[5] + this.curOffset[2],
        ] : [x0, y0, z0, x1, y1, z1],
        interior: opts.interior,
        bias: opts.bias,
        includeInBounds: opts.includeInBounds,
        draw: (ctx, u) => {
          if (alpha <= 0.001) return;
          ctx.save();
          if (alpha < 1) ctx.globalAlpha *= alpha;
          const p = (px, py, pz) => iso(px, py, pz);
          const drawFace = (pts, fill, faceName) => {
            if (hideFaces[faceName]) return;
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
            if (decals && decals[faceName]) {
              ctx.save();
              ctx.clip();
              IsoScene.applyFaceTransform(ctx, faceName, x0, y0, z0, dx, dy, dz);
              decals[faceName](ctx, faceName === 'top' ? dx : faceName === 'front' ? dx : dy,
                faceName === 'top' ? dy : dz, u);
              ctx.restore();
            }
            if (stroke) {
              ctx.beginPath();
              ctx.moveTo(pts[0][0], pts[0][1]);
              for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
              ctx.closePath();
              ctx.strokeStyle = strokeColor;
              ctx.lineWidth = u.ink * lwMul;
              ctx.stroke();
            }
          };

          if (dz > 0 && dx > 0) drawFace([p(x0,y1,z1), p(x1,y1,z1), p(x1,y1,z0), p(x0,y1,z0)], col.front, 'front');
          if (dz > 0 && dy > 0) drawFace([p(x1,y1,z1), p(x1,y0,z1), p(x1,y0,z0), p(x1,y1,z0)], col.right, 'right');
          if (dx > 0 && dy > 0) drawFace([p(x0,y0,z1), p(x1,y0,z1), p(x1,y1,z1), p(x0,y1,z1)], col.top, 'top');
          ctx.restore();
        },
      });
    }

    /**
     * Sloped prism / wedge inside [x, x+dx] x [y, y+dy] x [z, z+dz].
     * slopeDir:
     *   'front' (+Y low, -Y high — e.g. sloped arcade control deck or front awning)
     *   'back'  (-Y low, +Y high)
     *   'right' (+X low, -X high)
     *   'left'  (-X low, +X high)
     * frontH / backH optional (defaults to 0 / dz) for truncated ramps/decks.
     */
    wedge(x, y, z, dx, dy, dz, slopeDir = 'front', color = 'charcoal', opts = {}) {
      const [bx, by, bz] = this._shift(x, y, z);
      const x0 = bx, y0 = by, z0 = bz;
      const x1 = bx + dx, y1 = by + dy, z1 = bz + dz;
      const col = resolveColor(this.pal, color);
      const lowH = opts.lowH ?? 0;
      const decals = opts.decals || null;
      const lwMul = opts.lwMul ?? 1;

      this._addItem({
        layer: opts.layer ?? 0,
        aabb: opts.sortBox ? [
          opts.sortBox[0] + this.curOffset[0], opts.sortBox[1] + this.curOffset[1], opts.sortBox[2] + this.curOffset[2],
          opts.sortBox[3] + this.curOffset[0], opts.sortBox[4] + this.curOffset[1], opts.sortBox[5] + this.curOffset[2],
        ] : [x0, y0, z0, x1, y1, z1],
        sbox: this._screenBBox(x0, y0, z0, x1, y1, z1),
        interior: opts.interior,
        bias: opts.bias,
        draw: (ctx, u) => {
          const p = (px, py, pz) => iso(px, py, pz);
          const poly = (pts, fill) => {
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle = opts.strokeColor || this.pal.ink;
            ctx.lineWidth = u.ink * lwMul;
            ctx.stroke();
          };
          if (slopeDir === 'front') {
            const zf = z0 + lowH;
            if (lowH > 0) poly([p(x0,y1,zf), p(x1,y1,zf), p(x1,y1,z0), p(x0,y1,z0)], col.front);
            poly([p(x1,y0,z1), p(x1,y0,z0), p(x1,y1,z0), p(x1,y1,zf)], col.right);
            const slopePts = [p(x0,y0,z1), p(x1,y0,z1), p(x1,y1,zf), p(x0,y1,zf)];
            poly(slopePts, col.top);
            if (decals && decals.slope) {
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(slopePts[0][0], slopePts[0][1]);
              for (let i = 1; i < 4; i++) ctx.lineTo(slopePts[i][0], slopePts[i][1]);
              ctx.closePath();
              ctx.clip();
              // affine map (u, v) in [0,dx] x [0,dy] onto slope quad
              const o = slopePts[0];
              const eu = [(slopePts[1][0] - o[0]) / dx, (slopePts[1][1] - o[1]) / dx];
              const ev = [(slopePts[3][0] - o[0]) / dy, (slopePts[3][1] - o[1]) / dy];
              ctx.transform(eu[0], eu[1], ev[0], ev[1], o[0], o[1]);
              decals.slope(ctx, dx, dy, u);
              ctx.restore();
              // re-stroke slope outline cleanly
              ctx.beginPath();
              ctx.moveTo(slopePts[0][0], slopePts[0][1]);
              for (let i = 1; i < 4; i++) ctx.lineTo(slopePts[i][0], slopePts[i][1]);
              ctx.closePath();
              ctx.strokeStyle = opts.strokeColor || this.pal.ink;
              ctx.lineWidth = u.ink * lwMul;
              ctx.stroke();
            }
          } else if (slopeDir === 'right') {
            const zr = z0 + lowH;
            if (lowH > 0) poly([p(x1,y1,zr), p(x1,y0,zr), p(x1,y0,z0), p(x1,y1,z0)], col.right);
            poly([p(x0,y1,z1), p(x1,y1,zr), p(x1,y1,z0), p(x0,y1,z0)], col.front);
            poly([p(x0,y0,z1), p(x1,y0,zr), p(x1,y1,zr), p(x0,y1,z1)], col.top);
          } else if (slopeDir === 'back') {
            const zb = z0 + lowH;
            poly([p(x0,y1,z1), p(x1,y1,z1), p(x1,y1,z0), p(x0,y1,z0)], col.front);
            poly([p(x1,y1,z1), p(x1,y0,zb), p(x1,y0,z0), p(x1,y1,z0)], col.right);
            poly([p(x0,y0,zb), p(x1,y0,zb), p(x1,y1,z1), p(x0,y1,z1)], col.top);
          } else if (slopeDir === 'left') {
            const zl = z0 + lowH;
            poly([p(x0,y1,zl), p(x1,y1,z1), p(x1,y1,z0), p(x0,y1,z0)], col.front);
            poly([p(x1,y1,z1), p(x1,y0,z1), p(x1,y0,z0), p(x1,y1,z0)], col.right);
            poly([p(x0,y0,zl), p(x1,y0,z1), p(x1,y1,z1), p(x0,y1,zl)], col.top);
          }
        },
      });
    }

    /**
     * Exact smooth isometric cylinder along 'z' (upright), 'y' (front-facing), or 'x' (right-facing).
     * (cx, cy, cz) is the center of the BACK/BOTTOM cap; h extends toward +axis (visible cap!).
     */
    cylinder(cx, cy, cz, r, h, axis = 'z', color = 'charcoal', opts = {}) {
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      const col = resolveColor(this.pal, color);
      const capColor = opts.capColor ? resolveFlat(this.pal, opts.capColor) : (axis === 'z' ? col.top : axis === 'y' ? col.front : col.right);
      const sideColor = opts.sideColor ? resolveFlat(this.pal, opts.sideColor, 'right') : col.right;
      const segs = opts.segs ?? 64;
      const lwMul = opts.lwMul ?? 1;
      const capDecal = opts.capDecal || null;
      const fillAlpha = opts.fillAlpha ?? 1;
      const capAlpha = opts.capAlpha ?? fillAlpha;
      const hideCap = !!opts.hideCap;
      const innerR = opts.innerR ?? 0;
      const innerColor = opts.innerColor ? resolveFlat(this.pal, opts.innerColor, 'top') : this.pal.bg;
      const ribs = opts.ribs || null; // array of fractional heights [0..1]
      const knurl = opts.knurl ?? 0;  // vertical ridge count around full circumference (axis='z')
      const capRot = opts.capRot ?? 0;
      const highlight = opts.highlight || null; // { s0, s1, v0, v1, color, alpha } along visible front arc
      const wrapDecal = opts.wrapDecal || null; // (ctx, projWrap(s,v), u) along visible front arc
      const frontArcOnly = !!opts.frontArcOnly;

      let e1, e2, dVec, aabb;
      if (axis === 'z') {
        e1 = [1, 0, 0]; e2 = [0, 1, 0]; dVec = [0, 0, h];
        aabb = [ox - r, oy - r, oz, ox + r, oy + r, oz + h];
      } else if (axis === 'y') {
        e1 = [1, 0, 0]; e2 = [0, 0, -1]; dVec = [0, h, 0];
        aabb = [ox - r, oy, oz - r, ox + r, oy + h, oz + r];
      } else {
        e1 = [0, -1, 0]; e2 = [0, 0, -1]; dVec = [h, 0, 0];
        aabb = [ox, oy - r, oz - r, ox + h, oy + r, oz + r];
      }

      const c0 = iso(ox, oy, oz);
      const c1 = iso(ox + dVec[0], oy + dVec[1], oz + dVec[2]);
      const p0 = [], p1 = [];
      let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a) * r, sa = Math.sin(a) * r;
        const dx = ca * e1[0] + sa * e2[0];
        const dy = ca * e1[1] + sa * e2[1];
        const dz = ca * e1[2] + sa * e2[2];
        const q0 = iso(ox + dx, oy + dy, oz + dz);
        const q1 = iso(ox + dVec[0] + dx, oy + dVec[1] + dy, oz + dVec[2] + dz);
        p0.push(q0); p1.push(q1);
        for (const q of [q0, q1]) {
          if (q[0] < sx0) sx0 = q[0]; if (q[0] > sx1) sx1 = q[0];
          if (q[1] < sy0) sy0 = q[1]; if (q[1] > sy1) sy1 = q[1];
        }
      }

      this._addItem({
        layer: opts.layer ?? 0,
        aabb: opts.sortBox ? [
          opts.sortBox[0] + this.curOffset[0], opts.sortBox[1] + this.curOffset[1], opts.sortBox[2] + this.curOffset[2],
          opts.sortBox[3] + this.curOffset[0], opts.sortBox[4] + this.curOffset[1], opts.sortBox[5] + this.curOffset[2],
        ] : aabb,
        sbox: [sx0, sy0, sx1, sy1],
        interior: opts.interior,
        bias: opts.bias,
        draw: (ctx, u) => {
          // Exact tangent axis perpendicular to projected cylinder axis (c1 - c0)
          let ax = c1[0] - c0[0], ay = c1[1] - c0[1];
          const alen = Math.hypot(ax, ay);
          if (h > 1e-5 && alen > 1e-5) {
            ax /= alen; ay /= alen;
            const nx = -ay, ny = ax;
            let iMin = 0, iMax = 0, vMin = Infinity, vMax = -Infinity;
            for (let i = 0; i < segs; i++) {
              const v = (p0[i][0] - c0[0]) * nx + (p0[i][1] - c0[1]) * ny;
              if (v < vMin) { vMin = v; iMin = i; }
              if (v > vMax) { vMax = v; iMax = i; }
            }
            // Choose the arc of p0 on the BACK side (opposite to axis direction a)
            const walk = (start, end, step) => {
              const arr = [];
              let i = start;
              for (let k = 0; k <= segs; k++) {
                arr.push(i);
                if (i === end) break;
                i = (i + step + segs) % segs;
              }
              return arr;
            };
            const arcA = walk(iMin, iMax, 1);
            const arcB = walk(iMin, iMax, -1);
            const midA = p0[arcA[Math.floor(arcA.length / 2)]];
            const midB = p0[arcB[Math.floor(arcB.length / 2)]];
            const dotA = (midA[0] - c0[0]) * ax + (midA[1] - c0[1]) * ay;
            const dotB = (midB[0] - c0[0]) * ax + (midB[1] - c0[1]) * ay;
            const backArc = dotA < dotB ? arcA : arcB;

            ctx.beginPath();
            ctx.moveTo(p1[backArc[0]][0], p1[backArc[0]][1]);
            for (const idx of backArc) ctx.lineTo(p0[idx][0], p0[idx][1]);
            for (let k = backArc.length - 1; k >= 0; k--) ctx.lineTo(p1[backArc[k]][0], p1[backArc[k]][1]);
            ctx.closePath();
            if (fillAlpha > 0) {
              ctx.save();
              ctx.globalAlpha *= fillAlpha;
              ctx.fillStyle = sideColor;
              ctx.fill();
              ctx.restore();
            }

            // Order backArc left-to-right for wrap helpers (s in [0, 1])
            const lrArc = p0[backArc[0]][0] <= p0[backArc[backArc.length - 1]][0] ? backArc : backArc.slice().reverse();
            const sampleArc = (arr, s) => {
              const f = clamp(s) * (arr.length - 1);
              const i0 = Math.floor(f), i1 = Math.min(arr.length - 1, i0 + 1);
              const t = f - i0;
              return [lerp(arr[i0][0], arr[i1][0], t), lerp(arr[i0][1], arr[i1][1], t)];
            };
            const lrTop = lrArc.map(idx => p1[idx]);
            const lrBot = lrArc.map(idx => p0[idx]);
            const projWrap = (s, v) => {
              const topP = sampleArc(lrTop, s);
              const botP = sampleArc(lrBot, s);
              return [lerp(topP[0], botP[0], v), lerp(topP[1], botP[1], v)];
            };

            if (highlight || wrapDecal || ribs || knurl > 0) {
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(lrTop[0][0], lrTop[0][1]);
              for (const q of lrBot) ctx.lineTo(q[0], q[1]);
              for (let k = lrTop.length - 1; k >= 0; k--) ctx.lineTo(lrTop[k][0], lrTop[k][1]);
              ctx.closePath();
              ctx.clip();

              if (highlight) {
                const hs0 = highlight.s0 ?? 0.14, hs1 = highlight.s1 ?? 0.25;
                const hv0 = highlight.v0 ?? 0.02, hv1 = highlight.v1 ?? 0.98;
                ctx.save();
                ctx.globalAlpha *= (highlight.alpha ?? 0.78);
                ctx.fillStyle = highlight.color || '#FFFFFF';
                ctx.beginPath();
                const steps = 10;
                for (let k = 0; k <= steps; k++) {
                  const q = projWrap(lerp(hs0, hs1, k / steps), hv0);
                  if (k === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
                }
                for (let k = steps; k >= 0; k--) {
                  const q = projWrap(lerp(hs0, hs1, k / steps), hv1);
                  ctx.lineTo(q[0], q[1]);
                }
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }

              if (wrapDecal) wrapDecal(ctx, projWrap, u);

              if (ribs && ribs.length) {
                ctx.strokeStyle = opts.ribColor || this.pal.ink;
                ctx.lineWidth = u.detail * (opts.ribLwMul ?? 0.85);
                for (const rf of ribs) {
                  ctx.beginPath();
                  for (let k = 0; k < lrTop.length; k++) {
                    const qx = lerp(lrTop[k][0], lrBot[k][0], rf);
                    const qy = lerp(lrTop[k][1], lrBot[k][1], rf);
                    if (k === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
                  }
                  ctx.stroke();
                }
              }

              if (knurl > 0 && axis === 'z') {
                ctx.strokeStyle = opts.knurlColor || this.pal.ink;
                ctx.lineWidth = u.detail * (opts.knurlLwMul ?? 0.78);
                for (let k = 0; k < knurl; k++) {
                  const a = (k / knurl) * Math.PI * 2 + capRot;
                  // Visible front-facing hemisphere for camera at (+inf, +inf, +inf) is cos(a) + sin(a) > 0
                  if (Math.cos(a) + Math.sin(a) <= 0.08) continue;
                  const kx = ox + Math.cos(a) * r, ky = oy + Math.sin(a) * r;
                  const qt = iso(kx, ky, oz + h), qb = iso(kx, ky, oz);
                  ctx.beginPath(); ctx.moveTo(qt[0], qt[1]); ctx.lineTo(qb[0], qb[1]); ctx.stroke();
                }
              }
              ctx.restore();
            }

            if (opts.stroke !== false) {
              // Stroke outer silhouette (left tangent + front/bottom arc + right tangent + optional top rim if frontArcOnly)
              ctx.beginPath();
              ctx.moveTo(lrTop[0][0], lrTop[0][1]);
              for (const q of lrBot) ctx.lineTo(q[0], q[1]);
              ctx.lineTo(lrTop[lrTop.length - 1][0], lrTop[lrTop.length - 1][1]);
              if (frontArcOnly || hideCap) {
                for (let k = lrTop.length - 2; k >= 0; k--) ctx.lineTo(lrTop[k][0], lrTop[k][1]);
              }
              ctx.strokeStyle = opts.strokeColor || this.pal.ink;
              ctx.lineWidth = u.ink * lwMul;
              ctx.stroke();
            }
          }

          if (!hideCap && !frontArcOnly) {
            // Visible cap (supports hollow ring via innerR!)
            ctx.beginPath();
            ctx.moveTo(p1[0][0], p1[0][1]);
            for (let i = 1; i < segs; i++) ctx.lineTo(p1[i][0], p1[i][1]);
            ctx.closePath();
            let pin = null;
            if (innerR > 0 && innerR < r) {
              pin = [];
              for (let i = segs - 1; i >= 0; i--) {
                const a = (i / segs) * Math.PI * 2;
                const ca = Math.cos(a) * innerR, sa = Math.sin(a) * innerR;
                pin.push(iso(ox + dVec[0] + ca * e1[0] + sa * e2[0], oy + dVec[1] + ca * e1[1] + sa * e2[1], oz + dVec[2] + ca * e1[2] + sa * e2[2]));
              }
              ctx.moveTo(pin[0][0], pin[0][1]);
              for (let i = 1; i < segs; i++) ctx.lineTo(pin[i][0], pin[i][1]);
              ctx.closePath();
            }
            if (capAlpha > 0) {
              ctx.save();
              ctx.globalAlpha *= capAlpha;
              ctx.fillStyle = capColor;
              ctx.fill(pin ? 'evenodd' : 'nonzero');
              ctx.restore();
            }

            if (capDecal) {
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(p1[0][0], p1[0][1]);
              for (let i = 1; i < segs; i++) ctx.lineTo(p1[i][0], p1[i][1]);
              ctx.closePath();
              ctx.clip();
              const pe1 = iso(e1[0], e1[1], e1[2]);
              const pe2 = iso(e2[0], e2[1], e2[2]);
              ctx.transform(pe1[0], pe1[1], pe2[0], pe2[1], c1[0], c1[1]);
              capDecal(ctx, r, u);
              ctx.restore();
            }

            if (opts.stroke !== false) {
              ctx.beginPath();
              ctx.moveTo(p1[0][0], p1[0][1]);
              for (let i = 1; i < segs; i++) ctx.lineTo(p1[i][0], p1[i][1]);
              ctx.closePath();
              ctx.strokeStyle = opts.strokeColor || this.pal.ink;
              ctx.lineWidth = u.ink * lwMul;
              ctx.stroke();
              if (pin) {
                ctx.beginPath();
                ctx.moveTo(pin[0][0], pin[0][1]);
                for (let i = 1; i < segs; i++) ctx.lineTo(pin[i][0], pin[i][1]);
                ctx.closePath();
                ctx.stroke();
              }
            }
          }
        },
      });
    }

    /**
     * Upright smooth truncated cone / frustum (bottle shoulder, tapered base, paper cup, tumbler).
     * Bottom at z = cz with radius r0; top at z = cz + h with radius r1.
     */
    frustum(cx, cy, cz, r0, r1, h, color = 'white', opts = {}) {
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      const col = resolveColor(this.pal, color);
      const capColor = opts.capColor ? resolveFlat(this.pal, opts.capColor) : col.top;
      const sideColor = opts.sideColor ? resolveFlat(this.pal, opts.sideColor, 'right') : col.front;
      const segs = opts.segs ?? 72;
      const lwMul = opts.lwMul ?? 1;
      const fillAlpha = opts.fillAlpha ?? 1;
      const capAlpha = opts.capAlpha ?? fillAlpha;
      const hideCap = !!opts.hideCap;
      const innerR = opts.innerR ?? 0;
      const ribs = opts.ribs || null;
      const highlight = opts.highlight || null;
      const rMax = Math.max(r0, r1);

      const p0 = [], p1 = [];
      let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const q0 = iso(ox + ca * r0, oy + sa * r0, oz);
        const q1 = iso(ox + ca * r1, oy + sa * r1, oz + h);
        p0.push(q0); p1.push(q1);
        for (const q of [q0, q1]) {
          if (q[0] < sx0) sx0 = q[0]; if (q[0] > sx1) sx1 = q[0];
          if (q[1] < sy0) sy0 = q[1]; if (q[1] > sy1) sy1 = q[1];
        }
      }

      // Compute exact convex hull tagged with ring (0=bot, 1=top) & index to find exact outer tangent bridges
      const tagged = [];
      for (let i = 0; i < segs; i++) tagged.push([p0[i][0], p0[i][1], 0, i]);
      for (let i = 0; i < segs; i++) tagged.push([p1[i][0], p1[i][1], 1, i]);
      const hull = convexHull2D(tagged);

      this._addItem({
        layer: opts.layer ?? 0,
        aabb: [ox - rMax, oy - rMax, oz, ox + rMax, oy + rMax, oz + h],
        sbox: [sx0, sy0, sx1, sy1],
        interior: opts.interior,
        bias: opts.bias,
        draw: (ctx, u) => {
          // Fill outer silhouette (excluding top cap if hollow/translucent via evenodd or simple fill)
          ctx.beginPath();
          ctx.moveTo(hull[0][0], hull[0][1]);
          for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1]);
          ctx.closePath();
          if (fillAlpha > 0) {
            ctx.save();
            ctx.globalAlpha *= fillAlpha;
            ctx.fillStyle = sideColor;
            ctx.fill();
            ctx.restore();
          }

          // Optional vertical highlight band on front-left of frustum (theta from 0.72*PI to 0.58*PI)
          if (highlight || (ribs && ribs.length)) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(hull[0][0], hull[0][1]);
            for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1]);
            ctx.closePath();
            ctx.clip();
            if (highlight) {
              // Front-left to front-right sweeps theta in [0.75*PI, -0.25*PI] (center 0.25*PI faces camera)
              const a0 = lerp(Math.PI * 0.75, -Math.PI * 0.25, highlight.s0 ?? 0.14);
              const a1 = lerp(Math.PI * 0.75, -Math.PI * 0.25, highlight.s1 ?? 0.25);
              ctx.save();
              ctx.globalAlpha *= (highlight.alpha ?? 0.78);
              ctx.fillStyle = highlight.color || '#FFFFFF';
              ctx.beginPath();
              for (let k = 0; k <= 10; k++) {
                const a = lerp(a0, a1, k / 10);
                const q = iso(ox + Math.cos(a) * r1, oy + Math.sin(a) * r1, oz + h);
                if (k === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
              }
              for (let k = 10; k >= 0; k--) {
                const a = lerp(a0, a1, k / 10);
                const q = iso(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0, oz);
                ctx.lineTo(q[0], q[1]);
              }
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
            if (ribs && ribs.length) {
              ctx.strokeStyle = opts.ribColor || this.pal.ink;
              ctx.lineWidth = u.detail * (opts.ribLwMul ?? 0.8);
              for (const rf of ribs) {
                const rr = lerp(r1, r0, rf), rz = lerp(oz + h, oz, rf);
                ctx.beginPath();
                for (let k = 0; k <= 36; k++) {
                  const a = lerp(Math.PI * 0.75, -Math.PI * 0.25, k / 36);
                  const q = iso(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr, rz);
                  if (k === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
                }
                ctx.stroke();
              }
            }
            ctx.restore();
          }

          // Stroke ONLY the outer silhouette (and optionally top rim)
          if (opts.stroke !== false) {
            ctx.beginPath();
            ctx.moveTo(hull[0][0], hull[0][1]);
            for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1]);
            ctx.closePath();
            ctx.strokeStyle = opts.strokeColor || this.pal.ink;
            ctx.lineWidth = u.ink * lwMul;
            ctx.stroke();
          }

          if (!hideCap && r1 > 1e-4) {
            ctx.beginPath();
            ctx.moveTo(p1[0][0], p1[0][1]);
            for (let i = 1; i < segs; i++) ctx.lineTo(p1[i][0], p1[i][1]);
            ctx.closePath();
            let pin = null;
            if (innerR > 0 && innerR < r1) {
              pin = [];
              for (let i = segs - 1; i >= 0; i--) {
                const a = (i / segs) * Math.PI * 2;
                pin.push(iso(ox + Math.cos(a) * innerR, oy + Math.sin(a) * innerR, oz + h));
              }
              ctx.moveTo(pin[0][0], pin[0][1]);
              for (let i = 1; i < segs; i++) ctx.lineTo(pin[i][0], pin[i][1]);
              ctx.closePath();
            }
            if (capAlpha > 0) {
              ctx.save();
              ctx.globalAlpha *= capAlpha;
              ctx.fillStyle = capColor;
              ctx.fill(pin ? 'evenodd' : 'nonzero');
              ctx.restore();
            }
            if (opts.stroke !== false) {
              ctx.beginPath();
              ctx.moveTo(p1[0][0], p1[0][1]);
              for (let i = 1; i < segs; i++) ctx.lineTo(p1[i][0], p1[i][1]);
              ctx.closePath();
              ctx.strokeStyle = opts.strokeColor || this.pal.ink;
              ctx.lineWidth = u.ink * lwMul;
              ctx.stroke();
              if (pin) {
                ctx.beginPath();
                ctx.moveTo(pin[0][0], pin[0][1]);
                for (let i = 1; i < segs; i++) ctx.lineTo(pin[i][0], pin[i][1]);
                ctx.closePath();
                ctx.stroke();
              }
            }
          }
        },
      });
    }

    /** Upright cone (traffic cone, parasol tip, lampshade). */
    cone(cx, cy, cz, r, h, color = 'accent2', opts = {}) {
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      const col = resolveColor(this.pal, color);
      const segs = opts.segs ?? 40;
      const apex = iso(ox, oy, oz + h);
      const base = [];
      let sx0 = apex[0], sx1 = apex[0], sy0 = apex[1], sy1 = apex[1];
      let iL = 0, iR = 0;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const q = iso(ox + Math.cos(a) * r, oy + Math.sin(a) * r, oz);
        base.push(q);
        if (q[0] < base[iL][0]) iL = i;
        if (q[0] > base[iR][0]) iR = i;
        if (q[0] < sx0) sx0 = q[0]; if (q[0] > sx1) sx1 = q[0];
        if (q[1] < sy0) sy0 = q[1]; if (q[1] > sy1) sy1 = q[1];
      }
      this._addItem({
        layer: opts.layer ?? 0,
        aabb: [ox - r, oy - r, oz, ox + r, oy + r, oz + h],
        sbox: [sx0, sy0, sx1, sy1],
        bias: opts.bias,
        draw: (ctx, u) => {
          const walk = (s, e, st) => {
            const arr = []; let i = s;
            for (let k = 0; k <= segs; k++) { arr.push(i); if (i === e) break; i = (i + st + segs) % segs; }
            return arr;
          };
          const a1 = walk(iL, iR, 1), a2 = walk(iL, iR, -1);
          const frontArc = base[a1[Math.floor(a1.length/2)]][1] > base[a2[Math.floor(a2.length/2)]][1] ? a1 : a2;
          ctx.beginPath();
          ctx.moveTo(apex[0], apex[1]);
          for (const idx of frontArc) ctx.lineTo(base[idx][0], base[idx][1]);
          ctx.closePath();
          ctx.fillStyle = col.front;
          ctx.fill();
          if (opts.stripe) {
            // Optional white horizontal band (like traffic cone)
            const [t0, t1, sCol] = opts.stripe;
            ctx.save();
            ctx.clip();
            const bandPts = [];
            for (const idx of frontArc) bandPts.push([lerp(base[idx][0], apex[0], t0), lerp(base[idx][1], apex[1], t0)]);
            for (let k = frontArc.length - 1; k >= 0; k--) {
              const idx = frontArc[k];
              bandPts.push([lerp(base[idx][0], apex[0], t1), lerp(base[idx][1], apex[1], t1)]);
            }
            ctx.beginPath();
            ctx.moveTo(bandPts[0][0], bandPts[0][1]);
            for (let i = 1; i < bandPts.length; i++) ctx.lineTo(bandPts[i][0], bandPts[i][1]);
            ctx.closePath();
            ctx.fillStyle = resolveFlat(this.pal, sCol || 'white');
            ctx.fill();
            ctx.restore();
          }
          ctx.strokeStyle = this.pal.ink;
          ctx.lineWidth = u.ink * (opts.lwMul ?? 1);
          ctx.stroke();
        },
      });
    }

    /** Flat-shaded crisp circle/sphere (joystick ball, antenna tip, berry, bush). */
    sphere(cx, cy, cz, r, color = 'accent2', opts = {}) {
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      const c = iso(ox, oy, oz);
      // Isometric sphere radius in screen units equals world radius r
      const col = resolveColor(this.pal, color);
      this._addItem({
        layer: opts.layer ?? 0,
        aabb: [ox - r, oy - r, oz - r, ox + r, oy + r, oz + r],
        sbox: [c[0] - r, c[1] - r, c[0] + r, c[1] + r],
        interior: opts.interior,
        bias: opts.bias,
        draw: (ctx, u) => {
          ctx.beginPath();
          ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
          ctx.fillStyle = col.top;
          ctx.fill();
          ctx.strokeStyle = opts.strokeColor || this.pal.ink;
          ctx.lineWidth = u.ink * (opts.lwMul ?? 1);
          ctx.stroke();
        },
      });
    }

    /** Faceted isometric umbrella / parasol canopy. */
    umbrella(cx, cy, cz, r, h, color = 'accent1', opts = {}) {
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      const col = resolveColor(this.pal, color);
      const n = opts.sides ?? 8;
      const apex = iso(ox, oy, oz + h);
      const rim = [];
      let sx0 = apex[0], sx1 = apex[0], sy0 = apex[1], sy1 = apex[1];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (opts.rot ?? 0);
        const q = iso(ox + Math.cos(a) * r, oy + Math.sin(a) * r, oz);
        rim.push(q);
        if (q[0] < sx0) sx0 = q[0]; if (q[0] > sx1) sx1 = q[0];
        if (q[1] < sy0) sy0 = q[1]; if (q[1] > sy1) sy1 = q[1];
      }
      this._addItem({
        layer: opts.layer ?? 0,
        aabb: [ox - r, oy - r, oz, ox + r, oy + r, oz + h],
        sbox: [sx0, sy0, sx1, sy1],
        bias: opts.bias,
        draw: (ctx, u) => {
          // Fill silhouette
          const hull = convexHull2D(rim.concat([apex]));
          ctx.beginPath();
          ctx.moveTo(hull[0][0], hull[0][1]);
          for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1]);
          ctx.closePath();
          ctx.fillStyle = col.top;
          ctx.fill();
          // Subtle rib lines
          ctx.strokeStyle = opts.ribColor || col.right;
          ctx.lineWidth = u.detail * 0.9;
          for (let i = 0; i < n; i++) {
            ctx.beginPath();
            ctx.moveTo(apex[0], apex[1]);
            ctx.lineTo(rim[i][0], rim[i][1]);
            ctx.stroke();
          }
          // Outer ink rim
          ctx.beginPath();
          ctx.moveTo(hull[0][0], hull[0][1]);
          for (let i = 1; i < hull.length; i++) ctx.lineTo(hull[i][0], hull[i][1]);
          ctx.closePath();
          ctx.strokeStyle = this.pal.ink;
          ctx.lineWidth = u.ink * (opts.lwMul ?? 1);
          ctx.stroke();
        },
      });
    }

    /** Thin 3D polyline / rod (antenna, joystick shaft, mirror stalk, mug handle, wire). */
    rod(pts3, widthPx = 2.4, color = 'ink', opts = {}) {
      const shifted = pts3.map(([x, y, z]) => this._shift(x, y, z));
      const pts2 = shifted.map(([x, y, z]) => iso(x, y, z));
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
      for (const [x, y, z] of shifted) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      for (const [sx, sy] of pts2) {
        if (sx < sx0) sx0 = sx; if (sx > sx1) sx1 = sx;
        if (sy < sy0) sy0 = sy; if (sy > sy1) sy1 = sy;
      }
      const strokeCol = resolveFlat(this.pal, color);
      this._addItem({
        layer: opts.layer ?? 0,
        aabb: [x0, y0, z0, x1, y1, z1],
        sbox: [sx0, sy0, sx1, sy1],
        interior: opts.interior,
        bias: opts.bias,
        includeInBounds: opts.includeInBounds,
        draw: (ctx, u) => {
          ctx.save();
          if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
          ctx.beginPath();
          ctx.moveTo(pts2[0][0], pts2[0][1]);
          for (let i = 1; i < pts2.length; i++) ctx.lineTo(pts2[i][0], pts2[i][1]);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = u.px * widthPx;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        },
      });
    }

    /** Custom flat/curved 3D draw item (e.g. soundwaves, steam, light cones, custom decals). */
    custom(aabb, drawFn, opts = {}) {
      const [ox, oy, oz] = this.curOffset;
      const shifted = [aabb[0]+ox, aabb[1]+oy, aabb[2]+oz, aabb[3]+ox, aabb[4]+oy, aabb[5]+oz];
      this._addItem({
        layer: opts.layer ?? 5,
        aabb: shifted,
        sbox: opts.sbox,
        bias: opts.bias,
        includeInBounds: opts.includeInBounds ?? false,
        draw: (ctx, u) => drawFn(ctx, u, [ox, oy, oz]),
      });
    }

    /** Rising gentle wavy steam wisps (like boombox mug or espresso cup). */
    steam(cx, cy, cz, height = 0.65, t = 0, alpha = 1, opts = {}) {
      if (alpha <= 0.01) return;
      const count = opts.count ?? 2;
      const spread = opts.spread ?? 0.14;
      const amp = opts.amp ?? 0.055;
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      this._addItem({
        layer: opts.layer ?? 4,
        aabb: [ox - spread, oy - spread, oz, ox + spread, oy + spread, oz + height],
        includeInBounds: false,
        draw: (ctx, u) => {
          ctx.save();
          ctx.strokeStyle = this.pal.ink;
          ctx.lineWidth = u.detail * 0.95;
          ctx.lineCap = 'round';
          for (let i = 0; i < count; i++) {
            const phase = (t * 0.9 + i / count) % 1;
            const env = Math.sin(phase * Math.PI);
            ctx.globalAlpha = alpha * env * 0.72;
            const bx = ox + (i - (count - 1) / 2) * spread;
            const by = oy + (i - (count - 1) / 2) * spread * 0.3;
            const zStart = oz + phase * height * 0.25;
            const zSpan = height * (0.55 + phase * 0.35);
            ctx.beginPath();
            const steps = 16;
            for (let s = 0; s <= steps; s++) {
              const v = s / steps;
              const sway = Math.sin(v * Math.PI * 2.2 - t * 3.8 + i * 2.1) * amp * (0.4 + v * 0.8);
              const [px, py] = iso(bx + sway, by - sway * 0.4, zStart + v * zSpan);
              if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          ctx.restore();
        },
      });
    }

    /** Concentric pulsing curved soundwave arcs emitted from a vertical plane ('front' or 'right'). */
    soundWaves(cx, cy, cz, rMin, rMax, t, alpha, opts = {}) {
      if (alpha <= 0.01) return;
      const count = opts.count ?? 2;
      const side = opts.side ?? 'front'; // 'front' (+Y face, arcs bow left & right)
      const [ox, oy, oz] = this._shift(cx, cy, cz);
      const speed = opts.speed ?? 0.95;
      const arcSpan = opts.arcSpan ?? 0.95;
      this._addItem({
        layer: opts.layer ?? 6,
        aabb: [ox - rMax, oy, oz - rMax, ox + rMax, oy + 0.1, oz + rMax],
        includeInBounds: false,
        draw: (ctx, u) => {
          ctx.save();
          ctx.strokeStyle = this.pal.ink;
          ctx.lineWidth = u.detail * 0.9;
          ctx.lineCap = 'round';
          const e1 = side === 'front' ? [1, 0, 0] : [0, -1, 0];
          const e2 = [0, 0, 1];
          for (let k = 0; k < count; k++) {
            const p = (t * speed + k / count) % 1;
            const r = lerp(rMin, rMax, easeOutQuad(p));
            const env = Math.sin(p * Math.PI) * (1 - p * 0.25);
            ctx.globalAlpha = alpha * env * (opts.opacity ?? 0.78);
            const sides = opts.sides ?? [-1, 1];
            for (const dir of sides) {
              const centerA = dir > 0 ? 0 : Math.PI;
              ctx.beginPath();
              const steps = 20;
              for (let s = 0; s <= steps; s++) {
                const a = centerA + lerp(-arcSpan * 0.5, arcSpan * 0.5, s / steps);
                const ca = Math.cos(a) * r, sa = Math.sin(a) * r;
                const [px, py] = iso(ox + ca * e1[0], oy + ca * e1[1], oz + sa * e2[2]);
                if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.stroke();
            }
          }
          ctx.restore();
        },
      });
    }

    /** Translucent trapezoidal light cone projected onto z = 0 (headlight / lamp). */
    lightCone(ptsXY, alpha = 1, opts = {}) {
      if (alpha <= 0.01) return;
      this._addItem({
        layer: -4, // just above hatched shadow
        aabb: [0, 0, 0, 0, 0, 0],
        includeInBounds: false,
        draw: (ctx) => {
          ctx.save();
          if (this.slabRect) {
            const { x0, y0, x1, y1 } = this.slabRect;
            const c = [iso(x0,y0,0), iso(x1,y0,0), iso(x1,y1,0), iso(x0,y1,0)];
            ctx.beginPath();
            ctx.moveTo(c[0][0], c[0][1]);
            for (let i = 1; i < 4; i++) ctx.lineTo(c[i][0], c[i][1]);
            ctx.closePath();
            ctx.clip();
          }
          ctx.globalAlpha = alpha * (opts.opacity ?? 0.65);
          ctx.beginPath();
          const q0 = iso(ptsXY[0][0], ptsXY[0][1], 0);
          ctx.moveTo(q0[0], q0[1]);
          for (let i = 1; i < ptsXY.length; i++) {
            const q = iso(ptsXY[i][0], ptsXY[i][1], 0);
            ctx.lineTo(q[0], q[1]);
          }
          ctx.closePath();
          ctx.fillStyle = opts.color || this.pal.glow;
          ctx.fill();
          ctx.restore();
        },
      });
    }

    /** Flush collected shadowPolys into a single layer -5 hatched shadow item. */
    _finalizeShadows() {
      if (this.shadowPolys.length === 0 || this.shadowAlpha <= 0.002) return;
      const polys = this.shadowPolys;
      const masterAlpha = this.shadowAlpha;
      const slab = this.slabRect;
      this._addItem({
        layer: -5,
        aabb: [0, 0, 0, 0, 0, 0],
        includeInBounds: false,
        draw: (ctx, u) => {
          ctx.save();
          // Clip to slab top if present
          if (slab) {
            const c = [iso(slab.x0,slab.y0,0), iso(slab.x1,slab.y0,0), iso(slab.x1,slab.y1,0), iso(slab.x0,slab.y1,0)];
            ctx.beginPath();
            ctx.moveTo(c[0][0], c[0][1]);
            for (let i = 1; i < 4; i++) ctx.lineTo(c[i][0], c[i][1]);
            ctx.closePath();
            ctx.clip();
          }
          // Clip to union of shadow polygons (nonzero rule avoids double-darkening overlaps!)
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          ctx.beginPath();
          for (const sp of polys) {
            if (!sp.pts || sp.pts.length < 3 || sp.alphaMul <= 0) continue;
            for (let i = 0; i < sp.pts.length; i++) {
              const [wx, wy] = sp.pts[i];
              if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
              if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
              const [px, py] = iso(wx, wy, 0);
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
          }
          ctx.clip();

          // Fill shadow polygon union according to shadowStyle ('dots' default risograph halftone!)
          ctx.globalAlpha = masterAlpha;
          if (this.shadowStyle === 'solid') {
            ctx.fillStyle = this.pal.shadowTint || 'rgba(0,0,0,0.08)';
            ctx.globalAlpha = masterAlpha * 1.9;
            ctx.fillRect(-1e4, -1e4, 2e4, 2e4);
          } else if (this.shadowStyle === 'crosshatch') {
            const step = u.hatchStep * 1.15;
            const xStart = Math.floor(minX / step) * step;
            const yStart = Math.floor(minY / step) * step;
            ctx.fillStyle = this.pal.shadowTint || 'rgba(0,0,0,0.05)';
            ctx.fillRect(-1e4, -1e4, 2e4, 2e4);
            ctx.strokeStyle = this.pal.hatch;
            ctx.lineWidth = u.hatch * 0.85;
            ctx.beginPath();
            for (let wx = xStart; wx <= maxX + step; wx += step) {
              const a = iso(wx, minY - 0.5, 0), b = iso(wx, maxY + 0.5, 0);
              ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            }
            for (let wy = yStart; wy <= maxY + step; wy += step) {
              const a = iso(minX - 0.5, wy, 0), b = iso(maxX + 0.5, wy, 0);
              ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            }
            ctx.stroke();
          } else {
            // Default: crisp world-space isometric halftone dot matrix over a faint tinted wash
            ctx.fillStyle = this.pal.shadowTint || 'rgba(27,36,56,0.065)';
            ctx.fillRect(-1e4, -1e4, 2e4, 2e4);
            const dStep = u.dotStep;
            const dotR = u.px * 1.35;
            const xStart = Math.floor(minX / dStep) * dStep;
            const yStart = Math.floor(minY / dStep) * dStep;
            ctx.fillStyle = this.pal.shadowDot || 'rgba(27,36,56,0.45)';
            ctx.beginPath();
            for (let wx = xStart; wx <= maxX + dStep; wx += dStep) {
              for (let wy = yStart; wy <= maxY + dStep; wy += dStep) {
                const [px, py] = iso(wx, wy, 0);
                ctx.moveTo(px + dotR, py);
                ctx.arc(px, py, dotR, 0, Math.PI * 2);
              }
            }
            ctx.fill();
          }
          ctx.restore();
        },
      });
    }

    /** Exact 3D AABB topological sort per integer layer (back-to-front). */
    _sortItems() {
      const buckets = new Map();
      for (const it of this.items) {
        if (!buckets.has(it.layer)) buckets.set(it.layer, []);
        buckets.get(it.layer).push(it);
      }
      const layerKeys = Array.from(buckets.keys()).sort((a, b) => a - b);
      const out = [];
      const eps = 1e-4;

      for (const lk of layerKeys) {
        const arr = buckets.get(lk);
        const n = arr.length;
        if (n <= 1) { if (n === 1) out.push(arr[0]); continue; }

        // Only run full topological sort for 3D scene layers (layer >= 0); fixed bg layers stay in insertion order
        if (lk < 0) {
          out.push(...arr);
          continue;
        }

        const adj = Array.from({ length: n }, () => []);
        const indeg = new Int32Array(n);
        const score = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const a = arr[i].aabb;
          score[i] = (a[0] + a[3] + a[1] + a[4] + a[2] + a[5]) * 0.5 + arr[i].bias * 100 - (arr[i].interior ? 500 : 0);
        }

        for (let i = 0; i < n; i++) {
          const A = arr[i];
          const sa = A.sbox, aa = A.aabb;
          for (let j = i + 1; j < n; j++) {
            const B = arr[j];
            const sb = B.sbox;
            // Fast 2D screen overlap reject
            if (sa[2] <= sb[0] + eps || sb[2] <= sa[0] + eps || sa[3] <= sb[1] + eps || sb[3] <= sa[1] + eps) continue;
            const ab = B.aabb;
            const aBehind = (aa[3] <= ab[0] + eps) || (aa[4] <= ab[1] + eps) || (aa[5] <= ab[2] + eps);
            const bBehind = (ab[3] <= aa[0] + eps) || (ab[4] <= aa[1] + eps) || (ab[5] <= aa[2] + eps);
            if (aBehind && !bBehind) {
              adj[i].push(j); indeg[j]++;
            } else if (bBehind && !aBehind) {
              adj[j].push(i); indeg[i]++;
            } else if (A.interior !== B.interior) {
              // Strictly overlapping (nested) interior piece goes behind outer shell
              if (A.interior) { adj[i].push(j); indeg[j]++; }
              else { adj[j].push(i); indeg[i]++; }
            }
          }
        }

        const done = new Uint8Array(n);
        let remaining = n;
        while (remaining > 0) {
          // Pick ready node (indeg === 0) with smallest tie-break score
          let best = -1;
          for (let i = 0; i < n; i++) {
            if (!done[i] && indeg[i] === 0) {
              if (best === -1 || score[i] < score[best] || (score[i] === score[best] && arr[i].seq < arr[best].seq)) {
                best = i;
              }
            }
          }
          // Cycle fallback: pick lowest score (and lowest indeg)
          if (best === -1) {
            for (let i = 0; i < n; i++) {
              if (!done[i]) {
                if (best === -1 || indeg[i] < indeg[best] || (indeg[i] === indeg[best] && score[i] < score[best])) {
                  best = i;
                }
              }
            }
          }
          done[best] = 1;
          remaining--;
          out.push(arr[best]);
          for (const nxt of adj[best]) indeg[nxt]--;
        }
      }
      return out;
    }

    getBounds(includeExtra = false) {
      let minX = this.boundsMinX, maxX = this.boundsMaxX;
      let minY = this.boundsMinY, maxY = this.boundsMaxY;
      if (includeExtra) {
        for (const [sx, sy] of this.extraBoundsPts) {
          if (sx < minX) minX = sx; if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy; if (sy > maxY) maxY = sy;
        }
      }
      return { minX, maxX, minY, maxY, w: Math.max(1e-4, maxX - minX), h: Math.max(1e-4, maxY - minY) };
    }
  }

  // ---------- Camera Fit Helper ----------
  function fitRect(bounds, rect) {
    const scale = Math.min(rect.maxW / bounds.w, rect.maxH / bounds.h);
    const bcx = (bounds.minX + bounds.maxX) * 0.5;
    const bcy = (bounds.minY + bounds.maxY) * 0.5;
    return { scale, tx: rect.cx - bcx * scale, ty: rect.cy - bcy * scale };
  }

  function mergeBounds(a, b) {
    return {
      minX: Math.min(a.minX, b.minX),
      maxX: Math.max(a.maxX, b.maxX),
      minY: Math.min(a.minY, b.minY),
      maxY: Math.max(a.maxY, b.maxY),
      w: Math.max(1e-4, Math.max(a.maxX, b.maxX) - Math.min(a.minX, b.minX)),
      h: Math.max(1e-4, Math.max(a.maxY, b.maxY) - Math.min(a.minY, b.minY)),
    };
  }

  // ---------- Editorial Drafting Backdrop & Poster Frame ----------
  function drawDraftingBackdrop(ctx, viewW, viewH, outScale, pal, opts) {
    // 1. Warm drafting paper fill
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, viewW, viewH);

    // 2. Ultra-subtle isometric/orthogonal micro dot grid across paper
    if (opts.paperDots !== false) {
      const step = 36 * outScale;
      if (step >= 10) {
        const r = Math.max(0.75, 1.05 * outScale);
        const startX = ((viewW % step) * 0.5);
        const startY = ((viewH % step) * 0.5);
        ctx.fillStyle = pal.paperDot || 'rgba(0,0,0,0.05)';
        ctx.beginPath();
        for (let y = startY; y <= viewH; y += step) {
          for (let x = startX; x <= viewW; x += step) {
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2);
          }
        }
        ctx.fill();
      }
    }
  }

  function drawEditorialFrame(ctx, viewW, viewH, outScale, pal, state, opts) {
    const pad = Math.round(40 * outScale);
    const x0 = pad, y0 = pad, x1 = viewW - pad, y1 = viewH - pad;
    const tick = 12 * outScale;
    const fontSize = Math.max(9, Math.round(12.5 * outScale));
    const mono = '"SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';

    ctx.save();
    // Hairline perimeter drafting rule
    ctx.strokeStyle = pal.frameLine || 'rgba(0,0,0,0.16)';
    ctx.lineWidth = Math.max(0.8, 1.1 * outScale);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);

    // Crisp L-shaped registration ticks on all 4 corners
    ctx.strokeStyle = pal.frameTick || 'rgba(0,0,0,0.48)';
    ctx.lineWidth = Math.max(1.1, 1.8 * outScale);
    ctx.lineCap = 'square';
    ctx.beginPath();
    // TL
    ctx.moveTo(x0, y0 + tick); ctx.lineTo(x0, y0); ctx.lineTo(x0 + tick, y0);
    // TR
    ctx.moveTo(x1 - tick, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + tick);
    // BL
    ctx.moveTo(x0, y1 - tick); ctx.lineTo(x0, y1); ctx.lineTo(x0 + tick, y1);
    // BR
    ctx.moveTo(x1 - tick, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - tick);
    ctx.stroke();

    // Subtle mid-edge tiny center ticks
    const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5, mt = 5 * outScale;
    ctx.lineWidth = Math.max(0.8, 1.1 * outScale);
    ctx.beginPath();
    ctx.moveTo(mx, y0); ctx.lineTo(mx, y0 + mt);
    ctx.moveTo(mx, y1); ctx.lineTo(mx, y1 - mt);
    ctx.moveTo(x0, my); ctx.lineTo(x0 + mt, my);
    ctx.moveTo(x1, my); ctx.lineTo(x1 - mt, my);
    ctx.stroke();

    // Micro monospace typography inside top & bottom quiet strips
    const txPad = 18 * outScale;
    const topY = y0 + 22 * outScale;
    const botY = y1 - 20 * outScale;
    ctx.font = `600 ${fontSize}px ${mono}`;
    ctx.textBaseline = 'middle';

    // Top-left: FIG. 01 — TITLE
    const figLabel = (opts.fig || 'FIG. 01').toUpperCase();
    const titleLabel = (opts.title || 'EXPLODED VIEW').toUpperCase();
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.frameTick;
    ctx.fillText(figLabel, x0 + txPad, topY);
    const figW = ctx.measureText(figLabel + '  ').width;
    ctx.fillStyle = pal.frameText;
    ctx.font = `500 ${fontSize}px ${mono}`;
    ctx.fillText(`/  ${titleLabel}`, x0 + txPad + figW, topY);

    // Top-right: live phase indicator dot + crisp phase label (seamless: EXPLODED at both t=0 and t=duration)
    const phaseMap = {
      'Exploded': 'EXPLODED',
      'Assembling': 'ASSEMBLING',
      'Assembled': 'ASSEMBLED',
      'Power On': 'ACTIVE',
      'Alive': 'ACTIVE',
      'Power Down': 'STANDBY',
      'Exploding': 'SEPARATING',
    };
    const pText = phaseMap[state.phase] || state.phase.toUpperCase();
    ctx.textAlign = 'right';
    ctx.font = `600 ${fontSize}px ${mono}`;
    ctx.fillStyle = pal.frameText;
    ctx.fillText(pText, x1 - txPad, topY);
    const pW = ctx.measureText(pText).width;
    const dotR = Math.max(2.6, 3.8 * outScale);
    const dotX = x1 - txPad - pW - 11 * outScale;
    const isActive = state.alive > 0.15;
    const isMoving = state.phase === 'Assembling' || state.phase === 'Exploding';
    ctx.beginPath();
    ctx.arc(dotX, topY - 0.5 * outScale, dotR, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? pal.accent2.top : isMoving ? pal.accent1.right : pal.frameTick;
    ctx.fill();

    // Bottom-left: projection spec
    ctx.textAlign = 'left';
    ctx.font = `500 ${Math.max(8.5, fontSize * 0.92)}px ${mono}`;
    ctx.fillStyle = pal.frameText;
    ctx.fillText(opts.specLeft || 'ISO 30°  ·  ORTHOGRAPHIC', x0 + txPad, botY);

    // Bottom-right: quiet spec (no jumping millisecond clock so the loop seam is invisible!)
    ctx.textAlign = 'right';
    ctx.fillText(opts.specRight || `${opts.fps} FPS  ·  ${opts.duration.toFixed(1)}S LOOP`, x1 - txPad, botY);

    ctx.restore();
  }

  // ---------- Mount & Interactive Preview ----------
  function mount(config) {
    const params = new URLSearchParams(global.location.search);
    const renderMode = params.get('render') === '1';
    const initialPalette = params.get('palette') || config.palette || DEFAULT_PALETTE;
    const duration = parseFloat(params.get('duration')) || config.duration || 7.0;
    const fps = parseInt(params.get('fps'), 10) || config.fps || 60;
    const strokePx = config.strokePx ?? 2.15;
    const hatchStepPx = config.hatchStepPx ?? 9.6;
    const dotStepPx = config.dotStepPx ?? 8.4;
    const title = config.title || 'Exploded View';
    const fig = config.fig || 'FIG. 01';

    let paletteKey = PALETTES[initialPalette] ? initialPalette : DEFAULT_PALETTE;
    let shadowStyle = params.get('shadow') || config.shadowStyle || 'dots'; // dots | crosshatch | solid
    let slabStyle = params.get('slab') || config.slabStyle || 'crosshair';   // crosshair | grid | plain
    let showGuides = params.has('guides') ? params.get('guides') !== '0' : (config.showGuides !== false);
    let showFrame = params.has('frame') ? params.get('frame') !== '0' : (config.frame !== false);

    const customPalette = config.customPalette || null;
    const getPal = () => customPalette || PALETTES[paletteKey] || PALETTES[DEFAULT_PALETTE];

    const tl = createTimeline(Object.assign({}, config.timeline, { duration }));

    // Framing rectangles in 1080x1080 reference space (airy margin inside the editorial drafting frame)
    const assembledRect = Object.assign({ maxW: 650, maxH: 650, cx: 540, cy: 544 }, config.assembledRect);
    const explodedRect = Object.assign({ maxW: 760, maxH: 740, cx: 540, cy: 526 }, config.explodedRect);
    const maxPunchRatio = config.maxPunchRatio ?? 1.11;

    // Build & calibrate reference assembled + exploded bounds once
    function buildAt(t) {
      const state = tl.evaluate(t);
      const scene = new IsoScene(getPal(), strokePx, { shadowStyle, slabStyle, showGuides });
      scene.shadowAlpha = state.shadowAlpha;
      config.build(scene, state);
      scene._finalizeShadows();
      return { scene, state };
    }

    const refAsmA = buildAt(Math.min(duration - 0.1, tl.settleEnd + 0.08)).scene.getBounds(true);
    const refAsmB = buildAt((tl.aliveInEnd + tl.aliveOutStart) * 0.5).scene.getBounds(true);
    const refAsmC = buildAt(tl.aliveOutEnd - 0.01).scene.getBounds(true);
    const assembledBounds = mergeBounds(mergeBounds(refAsmA, refAsmB), refAsmC);
    const refExp0 = buildAt(0).scene.getBounds(false);

    const assembledCam = fitRect(assembledBounds, assembledRect);
    const assembledScale = assembledCam.scale;

    // Setup DOM
    document.documentElement.style.height = '100%';
    document.body.style.margin = '0';
    document.body.style.height = '100%';
    document.body.style.overflow = 'hidden';
    document.body.style.background = getPal().bg;
    document.body.style.display = 'flex';
    document.body.style.alignItems = 'center';
    document.body.style.justifyContent = 'center';
    document.body.style.fontFamily = '"SF Mono", "JetBrains Mono", ui-monospace, Menlo, monospace';

    const canvas = document.createElement('canvas');
    canvas.id = 'iso-canvas';
    canvas.style.display = 'block';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d', { alpha: false });

    let viewW = renderMode ? (parseInt(params.get('w'), 10) || REF_SIZE) : REF_SIZE;
    let viewH = renderMode ? (parseInt(params.get('h'), 10) || REF_SIZE) : REF_SIZE;
    let dpr = renderMode ? (parseFloat(params.get('ss')) || 1) : Math.min(global.devicePixelRatio || 1, 2);

    function resize() {
      if (renderMode) {
        canvas.width = Math.round(viewW * dpr);
        canvas.height = Math.round(viewH * dpr);
        canvas.style.width = `${viewW}px`;
        canvas.style.height = `${viewH}px`;
      } else {
        const pad = 20;
        const size = Math.max(320, Math.min(global.innerWidth - pad, global.innerHeight - pad - 62));
        viewW = size;
        viewH = size;
        dpr = Math.min(global.devicePixelRatio || 1, 2);
        canvas.width = Math.round(viewW * dpr);
        canvas.height = Math.round(viewH * dpr);
        canvas.style.width = `${viewW}px`;
        canvas.style.height = `${viewH}px`;
        canvas.style.marginBottom = '42px';
      }
    }
    resize();

    function renderFrame(rawT) {
      const pal = getPal();
      document.body.style.background = pal.bg;
      const { scene, state } = buildAt(rawT);

      const liveB = scene.getBounds(false);
      const expCamRaw = fitRect(liveB, explodedRect);
      const maxS = assembledScale * maxPunchRatio;
      let expCam = expCamRaw;
      if (expCamRaw.scale > maxS) {
        const bcx = (liveB.minX + liveB.maxX) * 0.5;
        const bcy = (liveB.minY + liveB.maxY) * 0.5;
        expCam = { scale: maxS, tx: explodedRect.cx - bcx * maxS, ty: explodedRect.cy - bcy * maxS };
      }

      const b = state.settleBlend;
      const refCam = {
        scale: lerp(expCam.scale, assembledCam.scale, b),
        tx: lerp(expCam.tx, assembledCam.tx, b),
        ty: lerp(expCam.ty, assembledCam.ty, b),
      };

      const outScale = Math.min(viewW / REF_SIZE, viewH / REF_SIZE);
      const outOffX = (viewW - REF_SIZE * outScale) * 0.5;
      const outOffY = (viewH - REF_SIZE * outScale) * 0.5;

      const worldScale = refCam.scale * outScale;
      const worldTx = outOffX + refCam.tx * outScale;
      const worldTy = outOffY + refCam.ty * outScale;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawDraftingBackdrop(ctx, viewW, viewH, outScale, pal, { paperDots: showFrame && config.paperDots !== false });

      ctx.save();
      ctx.translate(worldTx, worldTy);
      ctx.scale(worldScale, worldScale);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Dual-weight calibrated world-space strokes anchored to assembledScale
      const px = 1 / assembledScale;
      const units = {
        px,
        ink: strokePx * px,
        detail: Math.max(0.85, strokePx * 0.48) * px,
        grid: Math.max(0.85, strokePx * 0.50) * px,
        hatch: Math.max(0.80, strokePx * 0.46) * px,
        hatchStep: (hatchStepPx * 0.5) / (assembledScale * COS30),
        dotStep: dotStepPx / assembledScale,
        assembledScale,
        pal,
      };

      const sorted = scene._sortItems();
      for (const item of sorted) item.draw(ctx, units);
      ctx.restore();

      if (showFrame) {
        drawEditorialFrame(ctx, viewW, viewH, outScale, pal, state, {
          fig, title, fps, duration, specLeft: config.specLeft, specRight: config.specRight,
        });
      }

      return state;
    }

    // Expose deterministic render API
    global.__ISO_RENDER__ = {
      ready: true,
      setTime(t) { return renderFrame(t); },
      setPalette(key) { if (PALETTES[key]) paletteKey = key; },
      setStyle(opts = {}) {
        if (opts.shadow) shadowStyle = opts.shadow;
        if (opts.slab) slabStyle = opts.slab;
        if (opts.guides != null) showGuides = !!opts.guides;
        if (opts.frame != null) showFrame = !!opts.frame;
      },
      getMeta() {
        return {
          title, fig, duration, fps, width: viewW, height: viewH, supersample: dpr,
          palette: paletteKey, palettes: Object.keys(PALETTES),
          shadowStyle, slabStyle, showGuides, showFrame,
          refExpBounds: refExp0, assembledBounds,
        };
      },
    };

    if (renderMode) {
      renderFrame(parseFloat(params.get('t')) || 0);
      return;
    }

    // ---------- Original Drafting-Bar Interactive Preview HUD ----------
    const hud = document.createElement('div');
    Object.assign(hud.style, {
      position: 'fixed',
      bottom: '14px',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '7px 12px',
      borderRadius: '8px',
      backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 28px rgba(20, 26, 38, 0.09)',
      fontSize: '11px',
      letterSpacing: '0.03em',
      zIndex: '10',
      userSelect: 'none',
      flexWrap: 'nowrap',
      maxWidth: 'calc(100vw - 24px)',
    });

    const mkCtrl = (tag) => {
      const el = document.createElement(tag);
      Object.assign(el.style, {
        borderRadius: '5px',
        padding: '4px 9px',
        fontSize: '11px',
        fontFamily: 'inherit',
        letterSpacing: '0.04em',
        cursor: 'pointer',
        fontWeight: '600',
        textTransform: 'uppercase',
      });
      return el;
    };

    const btnPlay = mkCtrl('button');
    btnPlay.style.minWidth = '64px';

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = String(duration);
    slider.step = String(1 / fps);
    slider.value = '0';
    slider.style.width = '160px';
    slider.style.cursor = 'pointer';

    const readout = document.createElement('span');
    readout.style.fontVariantNumeric = 'tabular-nums';
    readout.style.minWidth = '110px';
    readout.style.fontSize = '11px';

    const selPal = mkCtrl('select');
    for (const [k, v] of Object.entries(PALETTES)) {
      const o = document.createElement('option');
      o.value = k; o.textContent = v.name;
      if (k === paletteKey) o.selected = true;
      selPal.appendChild(o);
    }

    const selShadow = mkCtrl('select');
    for (const [k, label] of [['dots', 'Halftone'], ['crosshatch', 'Crosshatch'], ['solid', 'Solid']]) {
      const o = document.createElement('option');
      o.value = k; o.textContent = label;
      if (k === shadowStyle) o.selected = true;
      selShadow.appendChild(o);
    }

    const btnFrame = mkCtrl('button');
    btnFrame.textContent = 'Frame';

    const btnPng = mkCtrl('button');
    btnPng.textContent = 'PNG';
    btnPng.title = 'Save current frame as PNG';

    hud.append(btnPlay, slider, readout, selPal, selShadow, btnFrame, btnPng);
    document.body.appendChild(hud);

    let playing = true;
    let curT = 0;
    let lastTs = performance.now();

    function themeHud() {
      const pal = getPal();
      hud.style.background = `${pal.white.top}E8`;
      hud.style.border = `1.5px solid ${pal.frameTick}`;
      hud.style.color = pal.ink;
      slider.style.accentColor = pal.accent2.top;
      readout.style.color = pal.frameText;
      for (const el of [selPal, selShadow, btnPng]) {
        el.style.border = `1px solid ${pal.frameLine}`;
        el.style.background = pal.bg;
        el.style.color = pal.ink;
      }
      btnPlay.style.border = `1px solid ${pal.ink}`;
      btnPlay.style.background = playing ? pal.ink : pal.accent2.top;
      btnPlay.style.color = pal.white.top;
      btnFrame.style.border = `1px solid ${showFrame ? pal.ink : pal.frameLine}`;
      btnFrame.style.background = showFrame ? pal.accent1.top : pal.bg;
      btnFrame.style.color = pal.ink;
    }

    function syncUI(state) {
      slider.value = state.t.toFixed(3);
      readout.textContent = `${state.t.toFixed(2)}s · ${state.phase.toUpperCase()}`;
      btnPlay.textContent = playing ? 'Pause' : 'Play';
      themeHud();
    }

    btnPlay.addEventListener('click', () => {
      playing = !playing;
      lastTs = performance.now();
      syncUI(renderFrame(curT));
    });
    slider.addEventListener('input', () => {
      playing = false;
      curT = parseFloat(slider.value);
      syncUI(renderFrame(curT));
    });
    selPal.addEventListener('change', () => {
      paletteKey = selPal.value;
      syncUI(renderFrame(curT));
    });
    selShadow.addEventListener('change', () => {
      shadowStyle = selShadow.value;
      syncUI(renderFrame(curT));
    });
    btnFrame.addEventListener('click', () => {
      showFrame = !showFrame;
      syncUI(renderFrame(curT));
    });
    btnPng.addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${curT.toFixed(2)}s.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    });
    global.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { e.preventDefault(); btnPlay.click(); }
      else if (e.code === 'ArrowRight') { playing = false; curT = (curT + 1 / fps) % duration; syncUI(renderFrame(curT)); }
      else if (e.code === 'ArrowLeft') { playing = false; curT = (curT - 1 / fps + duration) % duration; syncUI(renderFrame(curT)); }
    });
    global.addEventListener('resize', () => { resize(); syncUI(renderFrame(curT)); });

    function tick(now) {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      if (playing) curT = (curT + dt) % duration;
      syncUI(renderFrame(curT));
      global.requestAnimationFrame(tick);
    }
    global.requestAnimationFrame(tick);
  }

  // ---------- Convenience Face-Decal Helpers ----------
  const decals = {
    /** Draw crisp centered text inside a face rectangle (u, v). Scales x100 internally to avoid tiny-font Skia clamping. */
    text(ctx, str, cx, cy, fontSize, color = '#141414', opts = {}) {
      const S = 100;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1 / S, 1 / S);
      ctx.fillStyle = color;
      ctx.font = `${opts.weight ?? 700} ${fontSize * S}px ${opts.family || '"Helvetica Neue", Arial, sans-serif'}`;
      ctx.textAlign = opts.align || 'center';
      ctx.textBaseline = opts.baseline || 'middle';
      if (opts.letterSpacing && 'letterSpacing' in ctx) ctx.letterSpacing = opts.letterSpacing;
      ctx.fillText(str, 0, 0);
      ctx.restore();
    },
    /** Draw a horizontal row of marquee bulbs (u0..u1 at height v). */
    bulbs(ctx, u0, u1, v, count, r, t, alive, pal, u, mode = 'chase') {
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const cx = lerp(u0, u1, frac);
        let lit = 0.25;
        if (alive > 0.01) {
          if (mode === 'chase') {
            const wave = Math.sin(t * 7.5 - i * 1.15) * 0.5 + 0.5;
            lit = lerp(0.35, 1.0, wave * alive);
          } else {
            lit = lerp(0.25, 1.0, alive);
          }
        }
        ctx.beginPath();
        ctx.arc(cx, v, r, 0, Math.PI * 2);
        ctx.fillStyle = lit > 0.65 ? '#FFFFFF' : mixHex('#6A6A6A', '#FFFFFF', lit);
        ctx.fill();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = u.detail * 0.7;
        ctx.stroke();
      }
    },
    /** Draw crisp filled + stroked rectangle in face coordinates. */
    rect(ctx, x, y, w, h, fill, stroke, lw) {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    },
    /** Draw rounded rectangle in face coordinates. */
    roundRect(ctx, x, y, w, h, r, fill, stroke, lw) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    },
    /** Draw horizontal rolling-shutter slats. */
    slats(ctx, x, y, w, h, count, fill, stroke, lw) {
      decals.rect(ctx, x, y, w, h, fill, stroke, lw);
      if (h <= 0.005 || count <= 1) return;
      ctx.beginPath();
      for (let i = 1; i < count; i++) {
        const sy = y + (h * i) / count;
        ctx.moveTo(x, sy); ctx.lineTo(x + w, sy);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw * 0.65;
      ctx.stroke();
    },
  };

  global.IsoMotion = {
    COS30, SIN30, PALETTES,
    iso, clamp, lerp, invLerp, smoothstep,
    easeInQuad, easeOutQuad, easeInOutQuad,
    easeInCubic, easeOutCubic, easeInOutCubic,
    easeOutQuart, easeInOutQuart, easeOutBack,
    dropBounceOffset, mixHex, shadeHex, resolveColor, resolveFlat,
    createTimeline, IsoScene, mount, decals,
  };
})(window);
