# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The Nasi Forge company one-pager, served at [nasiforge.github.io](https://nasiforge.github.io/).
Hand-written HTML/CSS + one vanilla JS file. **No framework, no bundler, no build step, no npm.**
The only third-party request the live page makes is Google Fonts. The whole site is `index.html`,
`assets/css/styles.css`, and `assets/js/steam.js`.

## Commands

```
ruby -run -e httpd . -p 4567     # serve from project root, then open http://localhost:4567
```

There is nothing to compile or test — edit files and reload. Any static file server works.

## Authoritative docs — read before non-trivial work

- **`docs/website.md`** is the technical bible: deploy, custom-domain migration (`nasiforge.com`),
  where the design came from, and a long "What changed from the original" section documenting every
  load-bearing decision in the CSS and JS. When something looks odd or arbitrary, it is almost
  certainly explained there. Read it before touching layout, steam, the rice band, or the brand block.
- `README.md` is the business-facing copy (services, team, work) and is the source of truth for the
  same content that appears as cards in `index.html` — keep the two in sync.

## Architecture that spans files

**The card lattice is defined in three places at once.** Adding, removing, or moving a card means
editing all three:
1. `index.html` — the `.cell.cell--N` block (each card is `.cell > .cell__float > .card`; two
   wrappers because `.cell` owns the entrance transform and `.cell__float` the idle drift, and they
   must not share an element since both animate `transform`).
2. `styles.css` per-cell metrics block (`.cell--N { --w, --title-size, --in-delay, --float-dur, … }`).
3. `styles.css` desktop grid placement (from the 1100px breakpoint: `.cell--N { grid-column; grid-row }`).

The desktop composition (from 1100px) is a 4-column × 3-row lattice read as three bands: services
across the top, projects through the middle, people along the bottom. Cell numbers are identifiers
tied to grid placement, **not** DOM order — DOM order drives keyboard/tab order and the mobile/tablet
single- and two-column stack, so keep a card's DOM position matching its intended reading order.
Mobile-first: everything outside a media query is the phone layout; two `min-width` breakpoints build
up to the lattice.

**Card body text is disclosed by hover on desktop.** `.card` font-size 0 collapses the description to
zero height; hover/`:focus-within` animates it back. Open is the base state on coarse pointers.

## Load-bearing invariants — do not "fix" these

- **`assets/js/steam.js` is a seeded LCG whose lossy arithmetic is intentional.** `s * 1103515245`
  overflows `MAX_SAFE_INTEGER` on purpose — rewriting with `Math.imul`, `>>> 0`, or BigInt produces a
  different, wrong steam field. The **number and order of `r()` calls** is a contract (each back wisp
  consumes exactly 12 values in a fixed sequence); adding/removing/reordering a call shifts every value
  after it and reshapes the whole column. See the big comment in that file.
- **Text-tone alphas in the `:root` block are computed WCAG-AA floors**, not taste. Each is the lowest
  alpha that still clears 4.5:1 (3:1 for the link underline) against the worst-case composited backdrop.
  Don't round them off. The steam foreground pass has a matching contrast budget (its alpha ceiling and
  its two stylesheet guards keep it off page text).
- **`--ground-h` (`max(20vh, 172px)`) is shared** between the rice band height and the steam column's
  start line so they can't drift apart. Keep the flow bar and desktop lockup both under 172px.
- **`.design-source/` is a verbatim, read-only import** of the original Claude Design artifact. Never
  edit it. Nothing on the live page loads from it.

## Deploy

GitHub Pages via `.github/workflows/static.yml` on every push to `main`. The default workflow uploads
the **entire repository** (no build, no filtering), so `.design-source/` and `docs/` are publicly
fetchable though unused by the page. `docs/website.md` explains how to switch to an allowlisted publish
dir and the full `nasiforge.com` custom-domain procedure — do the `CNAME`-in-artifact step in the order
documented there or the site goes unreachable. Run only one deploy workflow (they race on the `pages`
concurrency group).

## Conventions

- Commit messages carry no Claude/Anthropic branding (workspace-wide rule; see `../CLAUDE.md`).
- All asset paths in the page are relative so it works at both the domain root and a subpath.
