---
name: design-copy
description: >-
  Copy a design from a screenshot into a project. Measures the colours, type
  sizes, radius and contrast from an image, writes .design/DESIGN.md in the
  Stitch-compatible format (YAML colour and type frontmatter plus markdown
  sections), then builds or restyles a page from that file. Use when the user
  shares a screenshot or a site and says "copy this", "make ours look like
  this", "extract the design system", or wants a page rebuilt in a reference
  design language.
---

# Design Copy

A screenshot is evidence. This skill turns it into a design system file and then
into a page. The rule that makes it trustworthy: **measure, never invent**. A
still image cannot show a font name, a hover state or a breakpoint, so those go
in the file as unmeasured instead of being filled in with taste.

## When to use

- The user sends a screenshot of a page they like and wants theirs to look like it.
- A project needs a design system document before it has one.
- An existing page should be re-skinned in another design language.

## Steps

### 1. Get the image

Ask for a screenshot at the width that matters (1440 desktop, 390 phone), or
take one yourself with a headless browser at that width. One viewport per
screenshot. A full-page capture of a long page measures better than a crop of
the hero, because the palette and type scale need the whole page's spread.

### 2. Measure

Open `index.html` from this repo (or the published copy) in a browser, drop the
screenshot in, and read the numbers it reports: surface, on-surface, primary,
outline, the type sizes, the corner radius and the contrast ratios. The page
runs entirely in the browser, so nothing is uploaded.

If you are working without a browser, the measurement is still the same job:
dominant colours by pixel share (flat UI colours keep one exact value, photos
spread across near-shades), the text colour as the cluster whose pixels sit
within a few pixels of the background, type sizes from ink height, radius from
the corner curve.

### 3. Write the file

Write `.design/DESIGN.md` in the project, in this shape:

```markdown
---
name: <project or reference name>
colors:
  surface: '#fcf8fa'
  on-surface: '#1b1b1d'
  primary: '#000000'
  ...
typography:
  display: { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing }
  body: { ... }
rounded:
  DEFAULT: 12px
spacing:
  unit: 4px
---
# Design System: <name>
## Atmosphere
## Colors
## Typography
## Layout & Spacing
## Components
## Not measured
```

The YAML block is what other tools parse; keep `colors` and `typography` in it.
Omit a token rather than guessing it. Functional colours (error, warning) only
go in when the screenshot actually shows one.

### 4. Build from the file

- Use tokens by name. No colour outside the file.
- Choose what is unmeasured deliberately, and write down what you chose.
- Check every text-on-surface pair at 4.5:1 or better.
- Check the page at 390px and 1440px before calling it done.

### 5. Say what was copied and what was not

Copy the *system*: spacing, type scale, colour relationships, the way hierarchy
is built. Do not copy a logo, a wordmark, an illustration, a photograph, or the
copy of the page you measured. Those belong to whoever made them. If the user
wants their page to look like a competitor's, the honest deliverable is the same
design language with their own content and their own marks.

## What this cannot do

A screenshot does not carry font names, weights, letter-spacing, hover or focus
states, breakpoints, or the padding inside components. It is also one state of
one page. Say so in the file rather than inventing the missing half.
