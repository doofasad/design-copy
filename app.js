import { loadImageData, measure } from './extract.js';
import { designMd, agentBrief, tokensCss } from './report.js';
import { specimenCss, specimenHtml, standalone } from './preview.js';

const REFS = [
  { id: 'gate', name: 'Gate preview', note: 'shop page, dark', src: 'refs/gate.png' },
  { id: 'lab', name: 'MFT Practice Lab', note: 'course page, light', src: 'refs/lab.png' },
  { id: 'tensites', name: 'Ten sites index', note: 'editorial, cream', src: 'refs/tensites.png' },
];

const $ = (id) => document.getElementById(id);
const state = { m: null, source: null, width: 1440 };

function setStatus(msg, err) {
  const el = $('status');
  el.textContent = msg;
  el.className = 'status' + (err ? ' err' : '');
}

function drawRefs() {
  $('refs').innerHTML = REFS.map((r) => `
    <button class="ref" data-src="${r.src}" data-name="${r.name}">
      <img src="${r.src}" alt="${r.name}">
      <span class="cap"><b>${r.name}</b>${r.note}</span>
    </button>`).join('');
  $('refs').querySelectorAll('.ref').forEach((b) => {
    b.addEventListener('click', () => run(b.dataset.src, b.dataset.name));
  });
}

async function run(src, name) {
  setStatus('Measuring…');
  try {
    const img = await loadImageData(src);
    const m = measure(img);
    state.m = m;
    state.source = name;
    render(m, name);
    setStatus(`Measured ${name}: ${m.kept.length} colours kept out of ${m.paletteUnique ?? ''} distinct values.`);
  } catch (e) {
    setStatus(e.message || 'That image could not be read.', true);
  }
}

function render(m, name) {
  ['design', 'rebuild', 'limits'].forEach((id) => $(id).classList.remove('hidden'));
  $('srcname').textContent = name;

  const roleOf = (v) => {
    const map = m.tokens;
    const hit = Object.entries(map).find(([, val]) => val === v);
    return hit ? hit[0] : '';
  };
  $('palette').innerHTML = m.kept.slice(0, 12).map((c) => {
    const role = roleOf(c.value);
    return `<div class="sw"><i style="background:${c.hex}"></i><div class="m">
      <span class="role">${role || 'in frame'}</span>
      <code>${c.hex.toUpperCase()}</code>
      <em>${(c.share * 100).toFixed(c.share < 0.01 ? 2 : 1)}% of pixels</em>
    </div></div>`;
  }).join('');

  const sizes = m.type.scaleSteps.map((s) => `${s.px}px`).join(', ') || 'none found';
  const contrast = (a, b) => {
    const lum = (v) => {
      const c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => {
        x /= 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const la = lum(a), lb = lum(b);
    return (((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05))).toFixed(2) + ':1';
  };
  const rows = [
    ['theme', m.theme],
    ['background holds', (m.bgShare * 100).toFixed(1) + '% of the frame'],
    ['text sizes', sizes],
    ['corner radius', m.radius === null ? 'not found' : m.radius + 'px'],
    ['body text contrast', contrast(m.tokens['on-surface'], m.tokens.surface) + ' against surface'],
    ['button text contrast', contrast(m.tokens['on-primary'], m.tokens.primary) + ' against primary'],
    ['distinct colours', String(m.kept.length) + ' above 0.2% coverage'],
  ];
  $('facts').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');

  const md = designMd(m, name, m.natural);
  $('md').textContent = md;
  $('brief').textContent = agentBrief(name);

  const frame = $('frame');
  frame.innerHTML = `<style>${specimenCss(m.tokens, m.radius ?? 0)}</style>${specimenHtml(m.tokens)}`;
  frame.style.maxWidth = state.width + 'px';

  $('limits-list').innerHTML = [
    ['Font family.', ' A screenshot carries shapes, not font names. Sizes are measured from ink height; the family is a guess, so it is left out rather than named wrongly.'],
    ['Weights and letter-spacing.', ' Not recoverable from pixels.'],
    ['Hover, focus, error states.', ' One still frame shows one state.'],
    ['Mobile layout.', ' A screenshot is one viewport. Drop a phone-width screenshot to get that layout.'],
    ['Component padding.', ' Only the gaps between text lines are measured, not the padding inside cards.'],
  ].map(([b, rest]) => `<li><b>${b}</b>${rest}</li>`).join('');
}

function download(name, text, type = 'text/plain') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function copy(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const was = btn.textContent;
    btn.textContent = 'Copied';
    setTimeout(() => (btn.textContent = was), 1200);
  }).catch(() => setStatus('Clipboard blocked by the browser. Select the text and copy it by hand.', true));
}

drawRefs();

$('drop').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (f) run(URL.createObjectURL(f), f.name.replace(/\.[a-z]+$/i, ''));
});
['dragenter', 'dragover'].forEach((t) => $('drop').addEventListener(t, (e) => {
  e.preventDefault(); $('drop').classList.add('hot');
}));
['dragleave', 'drop'].forEach((t) => $('drop').addEventListener(t, (e) => {
  e.preventDefault(); $('drop').classList.remove('hot');
}));
$('drop').addEventListener('drop', (e) => {
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) run(URL.createObjectURL(f), f.name.replace(/\.[a-z]+$/i, ''));
});
window.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) run(URL.createObjectURL(item.getAsFile()), 'pasted screenshot');
});

$('copymd').addEventListener('click', (e) => copy($('md').textContent, e.target));
$('copybrief').addEventListener('click', (e) => copy($('brief').textContent, e.target));
$('copycss').addEventListener('click', (e) => copy(tokensCss(state.m.tokens), e.target));
$('dlmd').addEventListener('click', () => download('DESIGN.md', $('md').textContent, 'text/markdown'));
$('export').addEventListener('click', () => {
  download('design-copy-preview.html', standalone(state.m.tokens, state.m.radius ?? 0, 'Design Copy preview'), 'text/html');
});

$('devices').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.width = Number(b.dataset.w);
  $('devices').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  $('frame').style.maxWidth = state.width + 'px';
});

// ?ref=gate|labs|tensites runs a reference on load, so the page can be checked headlessly.
const q = new URLSearchParams(location.search).get('ref');
if (q) {
  const r = REFS.find((x) => x.id === q) || REFS[0];
  run(r.src, r.name);
}
