// report.js — turn measurements into a DESIGN.md, tokens CSS, and an agent brief.

const h = (v) => '#' + v.toString(16).padStart(6, '0');

function fmtPct(n) { return (n * 100).toFixed(n < 0.01 ? 2 : 1) + '%'; }

export function tokensCss(t) {
  return `:root {\n${Object.entries(t).map(([k, v]) => `  --${k}: ${h(v)};`).join('\n')}\n}`;
}

export function designMd(m, sourceName, natural) {
  const t = m.tokens;
  const sizes = m.type.scaleSteps;
  const body = sizes.find((s) => s.px <= 18 && s.px >= 13) || sizes[sizes.length - 1];
  const label = sizes[sizes.length - 1] || { px: 12 };
  const display = sizes[0] || { px: 32 };
  const radius = m.radius ?? 0;
  const gapUnit = (() => {
    const gaps = m.type.lineGaps.filter((g) => g > 2 && g < 120);
    if (!gaps.length) return null;
    const counts = new Map();
    for (const g of gaps) { const k = Math.round(g / 2) * 2; counts.set(k, (counts.get(k) || 0) + 1); }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return top[0];
  })();

  const colourRows = Object.entries(t).map(([k, v]) => `${k}: '${h(v)}'`).join('\n');
  const accents = m.accents.slice(0, 4).map((a) => `${h(a.value)} (${fmtPct(a.share)})`).join(', ');

  const unmeasured = [
    'Font family: a screenshot carries shapes, not font names. Type sizes below are measured from ink height; the family is not identified.',
    'Font weights and letter-spacing: not measurable from pixels.',
    'Hover, focus, active and error states: not present in one static frame, so not written here.',
    'Breakpoints and mobile layout: not present in a single viewport screenshot.',
    'Padding and margins: only the gaps between text lines were measured, not component padding.',
  ];

  return `---
name: ${sourceName}
colors:
${colourRows.split('\n').map((l) => '  ' + l).join('\n')}
typography:
  display:
    fontFamily: not measured
    fontSize: ${display.px}px
    fontWeight: 'not measured'
    lineHeight: not measured
    letterSpacing: not measured
  body:
    fontFamily: not measured
    fontSize: ${body.px}px
    fontWeight: 'not measured'
    lineHeight: not measured
    letterSpacing: not measured
  label:
    fontFamily: not measured
    fontSize: ${label.px}px
    fontWeight: 'not measured'
    lineHeight: not measured
    letterSpacing: not measured
rounded:
  DEFAULT: ${radius}px
spacing:
  measured-line-gap: ${gapUnit === null ? 'not measured' : gapUnit + 'px'}
---

# Design System: ${sourceName}

Measured from a screenshot, ${natural.w} by ${natural.h} pixels. Every colour and
size below was read off that image. Anything a still frame cannot show is listed
under **Not measured** at the end instead of being filled in.

## Atmosphere

${m.theme === 'dark' ? 'Dark theme' : 'Light theme'}. The background holds ${fmtPct(m.bgShare)} of the
frame, so the layout leans on ${m.theme === 'dark' ? 'depth and a few bright accents' : 'open space and thin rules'} rather than
dense panels. ${m.accents.length ? `Accent colour is used sparingly: ${accents} of all pixels.` : 'No flat accent colour clears the bar for a brand colour, so the palette stays neutral and the ink colour does the work.'}

## Colors

- **${'Surface'}** \`${h(t.surface)}\` — the page background, ${fmtPct(m.bgShare)} of the frame.
- **On surface** \`${h(t['on-surface'])}\` — body and heading text, ${contrastText(m)} against the surface.
- **Primary** \`${h(t.primary)}\` — ${m.accentless ? 'no flat accent colour clears 0.4% of the frame, so the ink colour stands in as primary. Do not invent a brand colour for this design.' : `the most-used flat accent, ${fmtPct(m.accents[0].share)} of pixels. Buttons, links, active states.`}
- **On primary** \`${h(t['on-primary'])}\` — text placed on the primary colour.
- **Outline** \`${h(t.outline)}\` — borders and dividers.
${m.accents.length > 1 ? `- Secondary and tertiary are the next distinct hues in the frame: \`${h(t.secondary ?? t.primary)}\`, \`${h(t.tertiary ?? t.primary)}\`.` : ''}

Contrast, measured: body text on surface ${contrastText(m)}; on-primary on primary ${ratio(t['on-primary'], t.primary)}; outline on surface ${ratio(t.outline, t.surface)}.

## Typography

${sizes.length} distinct text heights were measured: ${sizes.map((s) => s.px + 'px').join(', ')}. Two lines of display type set on tight leading read as one block, so the largest figure can span more than one line.
The largest (${display.px}px) carries headings, ${body.px}px carries body copy, and
${label.px}px appears on labels and captions. Sizes come from ink height in the
image, so expect a pixel or two of slack at each step.

## Layout & Spacing

${gapUnit === null ? 'No repeatable vertical gap between text lines was found.' : `Text lines sit ${gapUnit}px apart at the measured scale, which suggests a ${gapUnit}px base rhythm.`}
Corner radius measures ${radius}px on the primary-coloured blocks.

## Components

- Buttons and cards use a ${radius}px radius.
- Text is set in a single column at the widths in the reference; nothing suggests a multi-column grid inside cards.

## Not measured

${unmeasured.map((u) => '- ' + u).join('\n')}
`;
}

function ratio(a, b) {
  const lum = (v) => {
    const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const la = lum(a), lb = lum(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 + ':1';
}

function contrastText(m) {
  return ratio(m.tokens['on-surface'], m.tokens.surface);
}

export function agentBrief(sourceName) {
  return `Take .design/DESIGN.md as the single source of truth.

1. Read the frontmatter first. The colours and type sizes in it are measured from a
   screenshot; do not replace them with your own taste.
2. Use the tokens by name (surface, on-surface, primary, outline). Do not add a
   colour that is not in the file.
3. Anything listed under "Not measured" is open: choose it deliberately and write
   down what you chose, so it can be reviewed.
4. Build the page, then check it at 390px and 1440px wide. Text on every surface
   must clear 4.5:1 against its background.
5. Do not invent content. If you need copy, ask for it or use what the project
   already has.

Reference: ${sourceName}.`;
}
