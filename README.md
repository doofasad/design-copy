# Design Copy

Copy a design from a screenshot: measure it, write a DESIGN.md, rebuild a page in it.

Open `index.html`. Drop in a screenshot. Read the numbers. Copy the file.

- No build step, no backend, no account, no API key. The image never leaves the browser.
- Publishes as static files, so it runs from GitHub Pages.
- `?ref=gate` (or `lab`, `tensites`) runs a bundled reference on load, which is how the page is checked headlessly.

## What it measures

| Thing | How |
| --- | --- |
| Palette and roles | Exact-pixel counting, near-shade merging, then roles by share and saturation. Flat UI colours keep one exact value across their area; photographs spread across near-shades, so a photo cannot win the accent slot. |
| Background | The dominant colour in a frame around the edge of the image. |
| Text colour | The cluster whose pixels sit within a few pixels of the background (a chamfer distance transform). Type is thin; a photograph is a solid mass. |
| Type sizes | Runs of ink rows, split at dips in the ink profile, converted from the image scale. |
| Corner radius | Least-squares fit of the corner curve on the largest block of the primary colour. |
| Contrast | WCAG relative luminance, on every pair that matters. |

## What it does not measure

Font names, weights, letter-spacing, hover and focus states, breakpoints, and the
padding inside components. Those are listed as unmeasured in the generated file
instead of being guessed.

## Files

- `index.html` — the page and its styling
- `extract.js` — measurement (pure, no UI)
- `report.js` — DESIGN.md, tokens CSS, agent brief
- `preview.js` — the rebuilt page (real shop content from `doofasad.github.io/gate-preview`)
- `SKILL.md` — the same workflow as an agent skill, for Claude Code, Codex, Antigravity
- `refs/` — the three reference screenshots, all from niyaz's own sites

## Credit

The DESIGN.md idea and its YAML frontmatter come from Google's
[`google-labs-code/stitch-skills`](https://github.com/google-labs-code/stitch-skills)
(Apache-2.0), which needs a Stitch API key and the Stitch MCP server. This is an
independent implementation of the same measurement, in the same file format, with
no key and no account. No code from that repository is included here.
