// preview.js — a real page rebuilt from the measured tokens.
// The words are the shop's own, taken from doofasad.github.io/gate-preview.
// Nothing here is invented copy or invented numbers.

const h = (v) => '#' + v.toString(16).padStart(6, '0');

export function specimenCss(t, radius) {
  const v = (k) => `var(--${k})`;
  return `
:root {
${Object.entries(t).map(([k, val]) => `  --${k}: ${h(val)};`).join('\n')}
  --radius: ${radius}px;
  --sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}
* { box-sizing: border-box; }
body { margin: 0; }
.spec {
  background: ${v('surface')};
  color: ${v('on-surface')};
  font-family: var(--sans);
  line-height: 1.5;
  container-type: inline-size;
  -webkit-font-smoothing: antialiased;
}
.spec a { color: inherit; }
.spec .bar {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 16px 24px; border-bottom: 1px solid ${v('outline-variant')};
  flex-wrap: wrap;
}
.spec .brand { font-weight: 600; font-size: 15px; letter-spacing: -0.01em; }
.spec .nav { display: flex; gap: 20px; font-size: 13px; color: ${v('on-surface-variant')}; }
.spec .nav a { text-decoration: none; }
.spec .nav a:hover { color: ${v('primary')}; }
.spec main { padding: 56px 24px 64px; max-width: 1080px; margin: 0 auto; }
.spec .eyebrow {
  font-family: var(--mono); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase;
  color: ${v('primary')}; margin: 0 0 18px;
}
.spec h1 { font-size: clamp(30px, 6.2cqw, 56px); line-height: 1.04; letter-spacing: -0.03em; margin: 0 0 20px; max-width: 15ch; }
.spec .lede { font-size: 17px; color: ${v('on-surface-variant')}; max-width: 52ch; margin: 0 0 28px; }
.spec .actions { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 12px; }
.spec .btn {
  display: inline-flex; align-items: center; gap: 8px; padding: 13px 20px;
  border-radius: 999px; background: ${v('primary')}; color: ${v('on-primary')};
  font-size: 14px; font-weight: 600; text-decoration: none; border: 1px solid ${v('primary')};
}
.spec .btn.ghost { background: transparent; color: ${v('on-surface')}; border-color: ${v('outline')}; }
.spec .fine { font-size: 12.5px; color: ${v('on-surface-variant')}; max-width: 48ch; margin: 18px 0 0; }
.spec .rule { height: 1px; background: ${v('outline-variant')}; margin: 40px 0 32px; border: 0; }
.spec .grid { display: grid; gap: 16px; grid-template-columns: repeat(3, 1fr); }
@container (max-width: 720px) { .spec .grid { grid-template-columns: 1fr; } }
.spec .card {
  background: ${v('surface-container-low')}; border: 1px solid ${v('outline-variant')};
  border-radius: var(--radius); padding: 20px;
}
.spec .card .k { font-family: var(--mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: ${v('primary')}; margin: 0 0 10px; }
.spec .card h2 { font-size: 17px; margin: 0 0 8px; letter-spacing: -0.01em; }
.spec .card p { margin: 0; font-size: 14px; color: ${v('on-surface-variant')}; }
.spec .chips { display: flex; gap: 10px; flex-wrap: wrap; margin: 0 0 8px; }
.spec .chip { display: flex; flex-direction: column; gap: 6px; align-items: center; font-family: var(--mono); font-size: 9px; line-height: 1.25; text-align: center; color: ${v('on-surface-variant')}; width: 66px; word-break: break-word; }
.spec .chip i { display: block; width: 34px; height: 34px; border-radius: 50%; border: 1px solid ${v('outline-variant')}; }
.spec table { width: 100%; border-collapse: collapse; font-size: 14px; }
.spec th, .spec td { text-align: left; padding: 12px 0; border-bottom: 1px solid ${v('outline-variant')}; }
.spec th { font-family: var(--mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: ${v('on-surface-variant')}; font-weight: 500; }
.spec td:last-child { text-align: right; color: ${v('on-surface-variant')}; }
.spec footer { border-top: 1px solid ${v('outline-variant')}; padding: 22px 24px; font-size: 12.5px; color: ${v('on-surface-variant')}; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.spec footer b { color: ${v('on-surface')}; font-weight: 600; }
`;
}

export function specimenHtml(t) {
  const chip = (k) => `<span class="chip"><i style="background:${h(t[k])}"></i>${k}</span>`;
  return `
<div class="spec">
  <div class="bar">
    <span class="brand">Darbhanga Jindal Steel Works</span>
    <nav class="nav"><a href="#">Gates</a><a href="#">Grills</a><a href="#">Railings</a><a href="tel:07783012635">Call</a></nav>
  </div>
  <main>
    <p class="eyebrow">Powder-coat finish</p>
    <h1>Pick the colour. We build the gate.</h1>
    <p class="lede">This is one of our gates. Choose a powder coat and the same gate changes. The stainless panels stay steel.</p>
    <div class="actions">
      <a class="btn" href="#">Ask on WhatsApp</a>
      <a class="btn ghost" href="tel:07783012635">Call 07783 012635</a>
    </div>
    <p class="fine">Standard RAL powder-coat range. The shop confirms the shade card, the size and the price for your gate on WhatsApp.</p>
    <hr class="rule">
    <div class="grid">
      <div class="card"><p class="k">Specimen 01</p><h2>Card</h2><p>surface-container-low, one outline-variant border, the measured radius.</p></div>
      <div class="card"><p class="k">Specimen 02</p><h2>Filled button</h2><p>primary on on-primary, pill radius, 14px at 600.</p></div>
      <div class="card"><p class="k">Specimen 03</p><h2>Mono label</h2><p>11px mono, 0.12em tracking, set in primary. Used for eyebrows and table heads.</p></div>
    </div>
    <hr class="rule">
    <div class="chips">${Object.keys(t).slice(0, 8).map(chip).join('')}</div>
    <hr class="rule">
    <table>
      <thead><tr><th>What</th><th>Where it comes from</th></tr></thead>
      <tbody>
        <tr><td>Shade card</td><td>Confirmed on WhatsApp</td></tr>
        <tr><td>Size</td><td>Measured at the shop</td></tr>
        <tr><td>Price</td><td>Quoted on WhatsApp</td></tr>
      </tbody>
    </table>
  </main>
  <footer><span><b>Darbhanga Jindal Steel Works</b> · gate-preview</span><span>Call 07783 012635</span></footer>
</div>`;
}

export function standalone(t, radius, title) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>${specimenCss(t, radius)}</style></head>
<body>${specimenHtml(t)}</body></html>`;
}
