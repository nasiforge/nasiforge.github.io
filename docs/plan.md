# Nasi Forge website — implementation plan

Port `Nasi Forge.dc.html` (Claude Design "DC" artifact) to a **plain, dependency-free static
site** in `/Users/deepsight/code/nasi-forge-website`, and add proper CSS hover treatment to
the cards.

Design source of truth (fetched verbatim, do not edit):
- `.design-source/Nasi Forge.dc.html`
- `.design-source/support.js`  (the DC runtime — being removed, kept only as reference)
- `.design-source/uploads/nasi-forge.png`

---

## 0. What the DC runtime did (so we can drop it)

| DC construct | Real-web equivalent |
|---|---|
| `<x-dc>` wrapper | plain `<body>` content; runtime mounted `#dc-root > .sc-host` with `height:100%` — preserve a full-height chain |
| `<helmet>` | its `<link>`/`<style>` children were hoisted into `<head>` — put them there directly |
| `{{ expr }}` | resolved from `{...props, ...renderVals()}` — precompute, no templating |
| `style-hover="…"` | generated `.scpN:hover { …!important }` merged onto the element — becomes real `:hover` CSS |
| `data-props` defaults | `steamIntensity: 1.8`, `steamDensity: 20`, `logoWidth: 120` |
| React + ReactDOM + Babel | loaded from unpkg by `support.js` — **all three disappear** |

Net: the shipped site loads **zero JS frameworks** and makes exactly one third-party
request (Google Fonts).

## Resolved `renderVals()` constants (logoWidth = 120, PNG = 677×369)

```
art  = 120        imgW = 325        boxW = 132   boxH = 101
offL = -97        offT = -35        img rendered height = 177.1
```
Visible window in source pixels: **x 202→477, y 73→283 (275 × 210)**.
Ink bounding box in the source PNG: x 221→456, y 95→267.

---

## Deliverables / file layout

```
nasi-forge-website/
├── index.html            # the page
├── assets/
│   ├── css/styles.css    # all styling, tokens-first
│   ├── js/steam.js       # vanilla steam generator (no framework)
│   └── img/
│       ├── nasi-forge-logo.png   # cropped 275×210, transparent
│       └── og-card.png           # 1200×630 social card
├── docs/
│   ├── plan.md
│   └── website.md      # technical notes
├── README.md
└── .design-source/       # untouched import, reference only
```

Serve with `ruby -run -e httpd . -p 4567` from the project root.

---

## Task 1 — Scaffold, assets, design tokens

1. Create the folder layout above.
2. The untouched original stays at `.design-source/uploads/nasi-forge.png` (tracked, never published).
3. Produce `assets/img/nasi-forge-logo.png` by cropping the original to
   **x=202, y=73, w=275, h=210**, preserving the alpha channel. Verify the output is
   275×210 RGBA and that black ink survives with a transparent background.
   (`sips` flattens alpha — use Python/zlib, `ffmpeg`, or ImageMagick if present, then
   re-verify with a PNG chunk read that colortype is still 6 and corner alpha is 0.)
4. `index.html` head: charset, viewport, `<title>Nasi Forge — We forge digital solutions for
   growth-ready organizations</title>`, meta description, `theme-color: #e4e0d7`,
   canonical-free but include OG/Twitter tags pointing at the logo, favicon link.
5. Google Fonts exactly as the source: preconnect ×2 + the `Space+Grotesk:wght@400;500;600`
   + `JetBrains+Mono:wght@400;500` stylesheet with `display=swap`.
6. `assets/css/styles.css` opens with a `:root` token block lifted from the design — do not
   invent new values:

```
--ink: #17150f;          --ink-58: rgba(23,21,15,0.58);
--ink-45: rgba(23,21,15,0.45);   --ink-38: rgba(23,21,15,0.38);
--ink-30: rgba(23,21,15,0.30);   --ink-13: rgba(23,21,15,0.13);
--accent: #6b5f3f;       --paper: #e4e0d7;
--card: rgba(255,254,251,0.74);  --card-quiet: rgba(255,254,251,0.70);
--card-hover: rgba(255,254,251,0.96);
--page-bg: radial-gradient(120% 90% at 50% 100%, #f2efe9 0%, #e6e2d9 45%, #d9d4c9 100%);
--font-sans: 'Space Grotesk', Helvetica, sans-serif;
--font-mono: 'JetBrains Mono', ui-monospace, monospace;
--ease: cubic-bezier(0.2, 0.8, 0.2, 1);
--logo-w: 120px;
```

7. Port the five keyframes verbatim: `nf-rise`, `nf-sway`, `nf-float`, `nf-in`, `nf-logo-in`.
8. `README.md`: business-facing front page (what Nasi Forge does, services, team, contact).
   `docs/website.md`: stack, how to run, deploy, design provenance, what changed from the
   DC original.

**Done when:** the folder exists, both images verify, `index.html` is a valid empty shell
that loads the CSS and fonts.

## Task 2 — Layout + card markup (desktop-faithful port)

Convert every inline `style` into semantic classes. The rendered desktop result at
1440×900 must be visually indistinguishable from the DC original.

Structure:
- `.stage` — `position:relative; width:100%; height:100vh; overflow:hidden;` +
  `--page-bg`, `--font-sans`, `--ink`.
- `.steam` — absolutely-positioned full-bleed layer, `pointer-events:none`, containing
  `.steam__field` (`left:0; right:0; bottom:13vh; height:87vh`) with the mask
  `linear-gradient(to top, transparent 0%, #000 9%, #000 72%, transparent 100%)`
  (`-webkit-mask-image` too).
- `.grid` — `position:absolute; top:0; left:0; right:0;
  height:max(240px, calc(96vh - 230px)); display:grid;
  grid-template-columns:repeat(4, minmax(0,1fr)); grid-template-rows:repeat(2, minmax(0,1fr));
  gap:42px 18px; padding:22px 26px 0;`
- Each cell: `.cell` sets `grid-column`/`grid-row`/`align-self`/`justify-self` +
  `animation: nf-in 1s var(--ease) <delay> both`.
  Inside it, `.cell__float` runs `nf-float <dur> ease-in-out <negative-delay> infinite
  alternate`. Inside that, `<article class="card">`.
- `.card` base: `width:100%; font-size:0; padding:15px 17px 16px; border-radius:3px;
  border:1px solid var(--ink-13); background:var(--card);
  backdrop-filter:blur(7px) saturate(1.06);` (+ `-webkit-` prefix)
  `box-shadow:0 16px 34px -22px rgba(23,21,15,0.5);`
  Per-card `max-width` via a `--w` custom property on the cell.
  > `font-size: 0` is load-bearing: `.card__body` uses `font-size: inherit`, so the
  > description is collapsed to zero height at rest and only exists on hover. Keep it.
- `.card__label` — mono, 10px, `letter-spacing:.16em`, uppercase, `--ink-45`,
  `margin-bottom:9px` (8px on the four "Service"/row-2 cards).
- `.card__title` — sans, 500, `letter-spacing:-0.01em`. Size varies: 21px / 19px / 17px.
- `.card__body` — mono, `font-size:inherit`, `line-height:1.55` (1.6 on the contact card),
  `color:var(--ink-58)`, `margin-top:1.4em`.
- `a` — `color:var(--ink); text-decoration:none; border-bottom:1px solid var(--ink-30);`
  hover → `color:var(--accent); border-bottom-color:var(--accent)`.

### Card data (exact copy — do not paraphrase)

> **Historical.** This table records the eight cards *as the Claude Design artifact drew
> them*, which is what the port had to reproduce. The live site has since reordered them
> (services → project → people → contact) and rewritten two bios. `index.html` is the
> source of truth for content; this table is the source of truth for what was ported.

| # | col/row | align / justify | extra | max-w | delay | float | label | title (size) | body |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 / 1 | start / start | — | 244 | .35s | 11s -1.4s | Project | `sama2.my` → https://sama2.my (21px, link, `target=_blank rel=noopener`) | A link-in-bio platform, built and run in-house. |
| 2 | 2 / 1 | start / center | — | 232 | .75s | 13s -5s | Supreme Ruler | Jeannette Goon (19px) | Partner since 2022. Strategy and product. |
| 3 | 3 / 1 | start / end | — | 218 | 1.15s | 10s -3.2s | CTO | Faris Roslan (19px) | Full-stack developer. Builds the things. |
| 4 | 4 / 1 | start / end | — | 238 | .95s | 12s -7s | Project Manager | Rudzainy Rahman (19px) | UI/UX and Rails. Keeps the work shipping. |
| 5 | 1 / 2 | end / start | `margin-left:14px` | 226 | 1.9s | 9.5s -6.3s | Service | Web &amp; mobile development (17px) | Standalone apps, add-ons and plugins. |
| 6 | 2 / 2 | end / center | `margin-bottom:12px` | 222 | 2.2s | 11.5s -4.4s | Service | Digital project consultation (17px) | A strategy set by your goals and resources. |
| 7 | 3 / 2 | end / start | — | 226 | 2.5s | 12.5s -8.1s | Service | Digital communication consultation (17px) | Kept running to plan. |
| 8 | 4 / 2 | end / end | — | 250 | 1.5s | 14s -2.1s | Contact | `hello@nasiforge.com` → mailto (17px, link) | Nasi Forge PLT`<br>`Reg. No. 202204001348`<br>`(LLP0031626-LGN) |

Cards 1–4 and 8 use `background: var(--card)` and `padding:15px 17px 16px` with a 9px label
gap; cards 5–7 use `var(--card-quiet)`, `padding:14px 17px 15px`, 8px label gap.

Logo block:
- `.brand` — `position:absolute; left:50%; bottom:4vh; transform:translateX(-50%);
  display:flex; flex-direction:column; align-items:center; gap:18px;
  animation: nf-logo-in 1.4s var(--ease) 0.05s both;`
  (`nf-logo-in` already carries the `translate(-50%, …)`, so the keyframes own the
  transform — don't double-apply it.)
- `.brand__mark` — `width:var(--logo-w)+12px` i.e. `calc(var(--logo-w) + 12px)` = 132px,
  `height:101px`, `max-width:86vw`. The cropped PNG fills it directly:
  `img { width:100%; height:100%; display:block; object-fit:contain; }` — no negative
  offsets needed, the crop already did that work. `alt="Nasi Forge"`.
- `.brand__tagline` — mono 11px, `letter-spacing:.05em`, `color:rgba(23,21,15,0.6)`,
  centred, `max-width:420px`, `text-wrap:pretty`.
  Copy: `We forge digital solutions for growth-ready organizations.`
- `.corner` labels: mono 10px, `.14em`, uppercase, `--ink-38`, `bottom:22px`,
  left `26px` = `Kuala Lumpur, MY`, right `26px` = `Est. 2022`.

Semantics: use one `<h1 class="sr-only">Nasi Forge</h1>` for the document heading, wrap the
cards in `<main>`, cards are `<article>`, labels are `<p class="card__label">`. Add an
`.sr-only` utility. No `<div>`-only soup where an element has meaning.

**Done when:** desktop screenshot matches the original; no inline `style` attributes remain
except the per-cell `--w` / delay custom properties.

## Task 3 — Steam, in vanilla JS

Port `buildSteam()` from the DC `<script type="text/x-dc">` block to `assets/js/steam.js`.
It must stay **bit-identical in output** to the React version:

- seed `s = 20260815`; `r() { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }`
  — JS `%` on a value that can exceed 2^53 is what the original does; keep the exact same
  expression so the sequence matches. Do not "improve" it into a proper LCG.
- `count = 20` (`steamDensity` default), `intensity = 1.8` (`steamIntensity` default).
- Per wisp, in this draw order: `w = 90 + r()*230`, `h = 280 + r()*430`,
  `x = (r()-0.5)*460`, `dur = 13 + r()*15`, `delay = -r()*dur`, `blur = 12 + r()*28`,
  `alpha = min(0.95, (0.3 + r()*0.5) * intensity)`, `sway = 26 + r()*78`,
  `swayDur = 4.5 + r()*5.5`, and then one more `r()` for the sway animation delay
  (`-r()*swayDur`) — **the order of `r()` calls is the whole contract.**
- Outer div: `position:absolute; left:50%; bottom:0; width:{w}px; height:{h}px;
  margin-left:{x - w/2}px; will-change:transform,opacity;
  animation: nf-rise {dur.toFixed(2)}s linear {delay.toFixed(2)}s infinite;`
- Inner div: `width:100%; height:100%; font-size:{sway/2}px;` (the `nf-sway` keyframes
  translate by `±1em`, so `font-size` is the sway amplitude — keep it),
  `background: radial-gradient(ellipse at 50% 78%, rgba(255,255,254,{alpha.toFixed(3)}) 0%,
  rgba(255,255,253,{(alpha*0.55).toFixed(3)}) 38%, rgba(255,255,252,0) 70%);
  filter: blur({blur.toFixed(1)}px);
  animation: nf-sway {swayDur.toFixed(2)}s ease-in-out {(-r()*swayDur).toFixed(2)}s infinite alternate;`
- Finally the haze div: `left:50%; bottom:-60px; width:620px; height:300px;
  margin-left:-310px;
  background: radial-gradient(ellipse at 50% 82%, rgba(255,255,254,{(0.6*intensity).toFixed(2)}) 0%,
  rgba(255,255,253,0) 68%); filter: blur(30px);`

Build the nodes with `document.createElement` + a `DocumentFragment`, append into
`.steam__field`, and expose the tunables as a small config object at the top of the file
(`DENSITY`, `INTENSITY`) so they stay adjustable the way the DC props panel allowed.
Load with `<script defer src="assets/js/steam.js"></script>`.

**Progressive enhancement:** the page must look correct with JS disabled — steam is pure
decoration, so its absence should degrade to a clean background, nothing broken.

**Reduced motion:** wrap in
`if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)` → render the haze only,
skip the 20 animated wisps. Also add a global
`@media (prefers-reduced-motion: reduce)` block in CSS that neutralises `nf-float`,
`nf-in`, `nf-logo-in` (set `animation: none`, and make sure `nf-in`'s `both` fill doesn't
leave cards invisible — they must render at full opacity).

**Done when:** steam renders identically to the original, and reduced-motion shows a static,
fully legible page.

## Task 4 — Hover / focus treatment + responsive (the additions)

### Hover (explicit user request — CSS only, no JS)

Base hover from the design (keep all of it):
`font-size: 0 → 11px`, `transform: translateY(-4px)`, `background: var(--card-hover)`,
`box-shadow: 0 26px 44px -24px rgba(23,21,15,0.55)`, `border-color: var(--ink)`,
transitioned with `font-size .45s var(--ease), transform .4s var(--ease),
background .45s, box-shadow .45s, border-color .45s ease`.

Layer on top, staying inside the forge/steam idiom — warm, restrained, no neon:

1. **Ember rule.** `.card::before` — a 2px full-height bar on the left edge, inset by the
   border radius, `background: linear-gradient(180deg, #b4622a, #6b5f3f)`,
   `transform: scaleY(0); transform-origin: bottom;` → `scaleY(1)` on hover with the
   `--ease` curve. Reads as the card catching heat from below.
2. **Heat bloom.** `.card::after` — an absolutely-positioned, `pointer-events:none`
   radial gradient anchored bottom-centre
   (`radial-gradient(120% 90% at 50% 100%, rgba(180,98,42,0.10), transparent 70%)`),
   `opacity: 0 → 1`.
3. **Lift the label.** `.card__label` goes `--ink-45 → var(--ink)` and its
   `letter-spacing` opens `.16em → .18em`.
4. **Hold still.** Pause the idle drift while pointing at a card:
   `.cell__float:has(.card:hover) { animation-play-state: paused; }` — and because `:has()`
   is now baseline, no JS fallback is needed; if it doesn't match, nothing breaks.
5. **Recede the rest.** `.grid:has(.card:hover) .cell:not(:has(.card:hover)) { opacity:.55; }`
   with a `.35s` transition, so the hovered card wins the eye.
6. **Cursor.** `cursor: default` on plain cards; the two cards containing links keep the
   normal link cursor on the anchor itself.

Every one of these must also fire on **keyboard focus**. Give `.card` `tabindex="0"`? No —
don't make non-interactive elements focusable. Instead mirror the whole hover block on
`.card:focus-within`, so tabbing to the `sama2.my` and `hello@nasiforge.com` links opens
those two cards, and add a visible `:focus-visible` outline on the anchors
(`outline: 2px solid var(--accent); outline-offset: 3px`).

Wrap all of the above so it is inert on touch: put the hover-only rules inside
`@media (hover: hover) and (pointer: fine)`, and for coarse pointers render the card
description **permanently visible** (`font-size: 11px`) — on a phone there is no hover, so
the progressive-disclosure trick would otherwise hide half the content forever.

### Responsive (the DC original had none — this is new)

The source is a fixed 4×2 grid on a `100vh` stage; below roughly 1100px the eight ~230px
cards collide. Add:

- **≥1100px** — the desktop design, untouched.
- **720–1099px** — 2 columns × 4 rows, `gap: 28px 18px`, stage grows to `min-height:100vh`
  with `height:auto`, page scrolls, `justify-self: center` everywhere, brand block moves
  from absolute to static flow below the grid, corner labels sit in a footer row.
- **<720px** — single column, cards `max-width: 100%`, `padding: 20px 18px`, descriptions
  always visible, float animation off (it fights with scrolling), steam field reduced to
  `height: 60vh` and density halved. Logo `--logo-w: 104px`.
- On any non-desktop breakpoint drop `overflow:hidden` from `html, body` so the page can
  actually scroll, and reset `height:100%` → `min-height:100%`.

**Done when:** 1440×900 is pixel-faithful to the original; 768×1024 and 390×844 are
legible, scrollable, and no card is clipped or overlapping.

## Task 5 — QA

Use the `/browse` skill (per the workspace CLAUDE.md — never the Chrome MCP tools) against
`ruby -run -e httpd . -p 4567`:

1. Screenshot 1440×900, 1280×800, 768×1024, 390×844.
2. Console must be clean — zero errors, zero 404s (check the network log for the font
   request and both images).
3. Confirm 20 wisps + 1 haze exist in the DOM under `.steam__field`.
4. Confirm hover on a card reveals its description and that the ember rule animates.
5. Confirm reduced-motion emulation renders a static, fully-opaque page.
6. Validate the HTML has no stray `style-hover` / `{{ }}` / `x-dc` / `helmet` leftovers:
   `grep -nE 'style-hover|\{\{|x-dc|<helmet|DCLogic' index.html assets/ -r` must return nothing.

---

## Out of scope (capture for later)

- Tracing the logo to SVG (would be crisper and theme-able, but changes the asset pipeline).
- Self-hosting the two Google fonts to remove the last third-party request.
- Dark mode.
- Any CMS, build step, or bundler — this stays a hand-editable static site.
