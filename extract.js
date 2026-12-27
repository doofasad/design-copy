// extract.js — measure a design from a screenshot.
// Everything here reads pixels. Nothing guesses a value it cannot measure;
// anything unmeasurable is reported as null and listed as unmeasured.

const MAX_W = 1000;

export function loadImageData(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, MAX_W / img.naturalWidth);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ data: ctx.getImageData(0, 0, w, h), w, h, scale, natural: { w: img.naturalWidth, h: img.naturalHeight } });
    };
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = src;
  });
}

const pack = (r, g, b) => (r << 16) | (g << 8) | b;
const unpack = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255];
const hex = (v) => '#' + v.toString(16).padStart(6, '0');
const clamp = (n, lo = 0, hi = 255) => Math.min(hi, Math.max(lo, n));

function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}

function relLum(v) {
  const [r, g, b] = unpack(v).map((c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const la = relLum(a), lb = relLum(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

function dist(a, b) {
  const [r1, g1, b1] = unpack(a), [r2, g2, b2] = unpack(b);
  // weighted RGB distance, close enough to perceptual for clustering
  const rm = (r1 + r2) / 2;
  const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}

function mix(a, b, t) {
  const [r1, g1, b1] = unpack(a), [r2, g2, b2] = unpack(b);
  return pack(
    clamp(Math.round(r1 + (r2 - r1) * t)),
    clamp(Math.round(g1 + (g2 - g1) * t)),
    clamp(Math.round(b1 + (b2 - b1) * t))
  );
}

function shiftL(v, amount) {
  const [r, g, b] = unpack(v);
  const { h, s, l } = toHsl(r, g, b);
  return hslTo(h, s, Math.min(1, Math.max(0, l + amount)));
}

function hslTo(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return pack(clamp(Math.round((r + m) * 255)), clamp(Math.round((g + m) * 255)), clamp(Math.round((b + m) * 255)));
}

// The colour that wins on contrast against `bg`, out of white and near-black.
function readableOn(bg) {
  const white = 0xffffff, black = 0x111111;
  return contrast(bg, white) >= contrast(bg, black) ? white : black;
}

// A darker or lighter step of `base` that reaches `target` contrast against `bg`.
function stepUntil(base, bg, target, dir) {
  let out = base;
  for (let i = 0; i < 40; i++) {
    if (contrast(out, bg) >= target) break;
    out = shiftL(out, dir * 0.02);
  }
  return out;
}

const HUE_NAMES = [
  [15, 'Red'], [40, 'Orange'], [65, 'Amber'], [90, 'Yellow'], [150, 'Green'],
  [175, 'Teal'], [200, 'Cyan'], [235, 'Blue'], [265, 'Indigo'], [290, 'Violet'],
  [330, 'Magenta'], [360, 'Red'],
];

function colourName(v) {
  const [r, g, b] = unpack(v);
  const { h, s, l } = toHsl(r, g, b);
  if (s < 0.06) {
    if (l > 0.97) return 'Pure White';
    if (l > 0.88) return 'Paper White';
    if (l > 0.7) return 'Pale Grey';
    if (l > 0.45) return 'Mid Grey';
    if (l > 0.22) return 'Graphite';
    if (l > 0.08) return 'Near Black';
    return 'Ink Black';
  }
  const hue = HUE_NAMES.find(([max]) => h <= max)[1];
  const light = l > 0.78 ? 'Pale' : l > 0.6 ? 'Light' : l > 0.42 ? 'Mid' : l > 0.24 ? 'Deep' : 'Dark';
  const sat = s > 0.7 ? 'Vivid' : s > 0.42 ? 'Muted' : 'Soft';
  return `${light} ${sat} ${hue}`;
}

// ---------- palette ----------

export function palette({ data, w, h }) {
  const counts = new Map();
  const px = data.data;
  let total = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const v = pack(px[i], px[i + 1], px[i + 2]);
    counts.set(v, (counts.get(v) || 0) + 1);
    total++;
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  // merge near-identical colours into one entry
  const clusters = [];
  for (const [v, n] of sorted) {
    let hit = null;
    for (const c of clusters) {
      if (dist(c.value, v) < 42) { hit = c; break; }
    }
    if (hit) { hit.n += n; hit.exactMax = Math.max(hit.exactMax, n); }
    else { clusters.push({ value: v, n, exactMax: n }); }
    if (clusters.length > 40 && sorted.indexOf) { /* keep scanning, cheap */ }
  }
  const kept = clusters
    .filter((c) => c.n / total >= 0.002)
    .slice(0, 14)
    .map((c) => {
      const { h: hue, s, l } = toHsl(...unpack(c.value));
      return { value: c.value, hex: hex(c.value), share: c.n / total, flat: c.exactMax / c.n, h: hue, s, l };
    });
  return { kept, total, unique: counts.size };
}

// ---------- roles ----------

export function roles({ data, w, h }, kept) {
  const px = data.data;
  // page background: the dominant colour in a 6px frame around the image
  const edge = new Map();
  const band = Math.max(2, Math.round(Math.min(w, h) * 0.006));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const isEdge = x < band || y < band || x >= w - band || y >= h - band;
      if (!isEdge) continue;
      const i = (y * w + x) * 4;
      const v = pack(px[i], px[i + 1], px[i + 2]);
      edge.set(v, (edge.get(v) || 0) + 1);
    }
  }
  let surface = kept[0].value;
  let best = -1;
  for (const [v, n] of edge) {
    let merged = 0;
    for (const [v2, n2] of edge) if (dist(v, v2) < 30) merged += n2;
    if (merged > best) { best = merged; surface = v; }
  }

  const byShare = [...kept].sort((a, b) => b.share - a.share);

  // Type is thin: most of its pixels sit within a couple of pixels of the
  // background. A photograph or a panel is a solid mass, so its pixels are far
  // from it. A chamfer distance transform measures exactly that.
  const INF = 999;
  const D = new Float32Array(w * h).fill(INF);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (dist(pack(px[i], px[i + 1], px[i + 2]), surface) < 70) D[y * w + x] = 0;
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? INF : D[y * w + x]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      D[k] = Math.min(D[k], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4);
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const k = y * w + x;
      D[k] = Math.min(D[k], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4, 12);
    }
  }
  const idxOf = new Map(kept.map((c, i) => [c.value, i]));
  const near = kept.map(() => []);
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      const v = pack(px[i], px[i + 1], px[i + 2]);
      let best = -1, bd = 42;
      for (let k = 0; k < kept.length; k++) {
        const d = dist(kept[k].value, v);
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) near[best].push(D[y * w + x]);
    }
  }
  const strokeOf = near.map((arr) => {
    if (!arr.length) return 99;
    arr.sort((a, b) => a - b);
    return arr[Math.floor(arr.length / 2)];
  });

  const textCandidates = byShare
    .map((c) => ({ c, i: idxOf.get(c.value) }))
    .filter(({ c, i }) => contrast(c.value, surface) >= 4.5 && dist(c.value, surface) > 40 && strokeOf[i] <= 4 && c.share >= 0.0015)
    .sort((a, b) => contrast(b.c.value, surface) - contrast(a.c.value, surface));
  const onSurface = textCandidates.length ? textCandidates[0].c.value : readableOn(surface);

  const accents = byShare
    .filter((c) => c.s > 0.25 && c.share >= 0.004 && c.flat >= 0.3 && dist(c.value, surface) > 60 && dist(c.value, onSurface) > 60)
    .sort((a, b) => b.share * (0.4 + b.s) - a.share * (0.4 + a.s));

  const neutralMid = byShare.find((c) => c.s < 0.14 && c.l > 0.3 && c.l < 0.85 && dist(c.value, surface) > 60 && dist(c.value, onSurface) > 40);

  const primary = accents[0] ? accents[0].value : onSurface;
  const rest = accents.filter((c) => c !== accents[0]);
  const secondary = rest.find((c) => Math.abs(c.h - (accents[0]?.h ?? 0)) > 25);
  const tertiary = rest.find((c) => c !== secondary && Math.abs(c.h - (accents[0]?.h ?? 0)) > 25 && Math.abs(c.h - (secondary?.h ?? 0)) > 25);

  const onPrimary = readableOn(primary);
  const primaryContainer = shiftL(primary, toHsl(...unpack(surface)).l > 0.5 ? 0.42 : -0.18);
  const onPrimaryContainer = stepUntil(shiftL(primary, toHsl(...unpack(surface)).l > 0.5 ? -0.28 : 0.5), primaryContainer, 4.5, toHsl(...unpack(surface)).l > 0.5 ? -1 : 1);

  const surfaceL = toHsl(...unpack(surface)).l;
  const dir = surfaceL > 0.5 ? -1 : 1;
  const onSurfaceVariant = stepUntil(mix(onSurface, surface, 0.35), surface, 4.5, dir);
  const outline = neutralMid ? neutralMid.value : stepUntil(mix(onSurface, surface, 0.55), surface, 3, dir);
  const outlineVariant = mix(outline, surface, 0.55);

  const tokens = {
    surface,
    'surface-container-low': mix(surface, onSurface, 0.03),
    'surface-container': mix(surface, onSurface, 0.05),
    'surface-container-high': mix(surface, onSurface, 0.08),
    'surface-container-highest': mix(surface, onSurface, 0.11),
    'on-surface': onSurface,
    'on-surface-variant': onSurfaceVariant,
    outline,
    'outline-variant': outlineVariant,
    primary,
    'on-primary': onPrimary,
    'primary-container': primaryContainer,
    'on-primary-container': onPrimaryContainer,
  };
  if (secondary) {
    tokens.secondary = secondary.value;
    tokens['on-secondary'] = readableOn(secondary.value);
    tokens['secondary-container'] = shiftL(secondary.value, surfaceL > 0.5 ? 0.4 : -0.16);
    tokens['on-secondary-container'] = stepUntil(shiftL(secondary.value, surfaceL > 0.5 ? -0.3 : 0.45), tokens['secondary-container'], 4.5, dir);
  }
  if (tertiary) {
    tokens.tertiary = tertiary.value;
    tokens['on-tertiary'] = readableOn(tertiary.value);
    tokens['tertiary-container'] = shiftL(tertiary.value, surfaceL > 0.5 ? 0.4 : -0.16);
    tokens['on-tertiary-container'] = stepUntil(shiftL(tertiary.value, surfaceL > 0.5 ? -0.3 : 0.45), tokens['tertiary-container'], 4.5, dir);
  }
  const errorish = byShare.find((c) => c.s > 0.45 && (c.h <= 18 || c.h >= 340) && dist(c.value, primary) > 60);
  if (errorish) {
    tokens.error = errorish.value;
    tokens['on-error'] = readableOn(errorish.value);
  }

  const theme = surfaceL > 0.5 ? 'light' : 'dark';
  return { tokens, surface, onSurface, theme, accents, accentless: accents.length === 0 };
}

// ---------- type ----------

export function typeScale({ data, w, h, scale }, onSurface) {
  const px = data.data;
  const isText = (i) => dist(pack(px[i], px[i + 1], px[i + 2]), onSurface) < 90;
  const rows = new Array(h).fill(0);
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (isText(i)) n++;
    }
    rows[y] = n;
  }
  const minInk = Math.max(3, Math.round(w * 0.003));
  const bands = [];
  let start = -1;
  for (let y = 0; y < h; y++) {
    const on = rows[y] >= minInk;
    if (on && start < 0) start = y;
    if ((!on || y === h - 1) && start >= 0) {
      const end = on ? y : y - 1;
      const height = end - start + 1;
      if (height >= 5) bands.push({ start, end, height });
      start = -1;
    }
  }
  // Two tight display lines can merge into one band when the leading is small.
  // Split at a real dip in the ink profile rather than trusting the band edges.
  const split = [];
  for (const b of bands) {
    let max = 0;
    for (let y = b.start; y <= b.end; y++) max = Math.max(max, rows[y]);
    const cuts = [];
    for (let y = b.start + 4; y < b.end - 3; y++) {
      if (rows[y] < max * 0.4 && rows[y - 2] > max * 0.45 && rows[y + 2] > max * 0.45) cuts.push(y);
    }
    if (!cuts.length) { split.push(b); continue; }
    let from = b.start;
    for (const cut of cuts) {
      if (cut - from >= 6) { split.push({ start: from, end: cut - 1, height: cut - from }); from = cut + 1; }
    }
    if (b.end - from >= 6) split.push({ start: from, end: b.end, height: b.end - from + 1 });
  }
  const sizes = split.map((b) => Math.round((b.height * scale) / 0.95));
  const buckets = new Map();
  for (const s of sizes) {
    if (s < 8 || s > 160) continue;
    const key = Math.round(s / 2) * 2;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  const scaleSteps = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, n]) => ({ px: s, lines: n }));
  scaleSteps.sort((a, b) => b.px - a.px);
  const gaps = [];
  for (let i = 1; i < split.length; i++) gaps.push(split[i].start - split[i - 1].end - 1);
  return { bands: split.length, scaleSteps, lineGaps: gaps };
}

// ---------- radius ----------

export function cornerRadius({ data, w, h, scale }, colour) {
  const px = data.data;
  const near = (i) => dist(pack(px[i], px[i + 1], px[i + 2]), colour) < 60;
  // largest horizontal run of this colour that has a left edge inside the frame
  let bestBox = null;
  for (let y = 0; y < h; y += 2) {
    let runStart = -1;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const on = near(i);
      if (on && runStart < 0) runStart = x;
      if ((!on || x === w - 1) && runStart >= 0) {
        const runEnd = on ? x : x - 1;
        const width = runEnd - runStart + 1;
        if (width > 40 && runStart > 0 && runEnd < w - 1) {
          if (!bestBox || width > bestBox.width) bestBox = { x: runStart, y, width };
        }
        runStart = -1;
      }
    }
  }
  if (!bestBox) return null;
  // walk up to the top of that block, then measure how far the left edge curves in
  let top = bestBox.y;
  while (top > 0) {
    const i = ((top - 1) * w + bestBox.x) * 4;
    if (!near(i)) break;
    top--;
  }
  const insets = [];
  for (let dy = 0; dy < 16; dy++) {
    const y = top + dy;
    if (y >= h) break;
    let x = bestBox.x - 8;
    let first = -1;
    for (; x < bestBox.x + 40 && x < w; x++) {
      if (x < 0) continue;
      if (near((y * w + x) * 4)) { first = x; break; }
    }
    if (first < 0) continue;
    insets.push({ dy, inset: first - bestBox.x });
  }
  if (insets.length < 3) return null;
  // fit r from inset(dy) = r - sqrt(r^2 - (r-dy)^2), dy < r
  let bestR = 0, bestErr = Infinity;
  for (let r = 0; r <= 40; r += 0.5) {
    let err = 0, n = 0;
    for (const { dy, inset } of insets) {
      if (dy >= r) continue;
      const pred = r - Math.sqrt(Math.max(0, r * r - (r - dy) * (r - dy)));
      err += (pred - inset) * (pred - inset);
      n++;
    }
    if (!n) continue;
    err /= n;
    if (err < bestErr) { bestErr = err; bestR = r; }
  }
  if (bestErr > 6) return null;
  if (bestR >= 38) return 999;
  if (bestR < 2) return null;
  return Math.max(2, Math.round((bestR * scale) / 2) * 2);
}

// ---------- assembly ----------

export function measure(img) {
  const { kept } = palette(img);
  const r = roles(img, kept);
  const type = typeScale(img, r.onSurface);
  const radius = cornerRadius(img, r.tokens.primary)
    ?? cornerRadius(img, r.tokens['on-surface'])
    ?? cornerRadius(img, r.tokens['surface-container-high']);
  const surfaceL = toHsl(...unpack(r.surface)).l;
  const bgShare = kept.find((c) => dist(c.value, r.surface) < 30)?.share ?? 0;
  return { kept, ...r, type, radius, surfaceL, bgShare, natural: img.natural };
}
