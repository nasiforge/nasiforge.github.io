# The website — technical notes

Everything about how [nasiforge.com](https://nasiforge.com) is built, deployed and where it
came from. For what Nasi Forge does as a business, see the [README](../README.md).

## Stack

None. Hand-written HTML, CSS and one small vanilla JS file. No framework, no bundler, no
build step, no npm. The only third-party request the page makes is Google Fonts (Space
Grotesk + JetBrains Mono).

## Run it

From the project root:

```
python3 -m http.server 4567
```

Then open <http://localhost:4567>. Any static file server works — there is nothing to
compile. Edit the files and reload.

## Layout

```
index.html                       the page
assets/css/styles.css            tokens, base, keyframes, layout, hover, responsive
assets/js/steam.js               the steam generator (deterministic, seeded)
assets/img/nasi-forge-logo.png   cropped 275×210 logo used on the page (transparent)
assets/img/og-card.png           1200×630 social card (logo flattened onto the cream)
docs/plan.md                     the porting plan
docs/website.md                  this file
.design-source/                  the original design artifact, verbatim — reference only

CNAME                            binds the deployment to nasiforge.com
.nojekyll                        never run the published output through Jekyll
robots.txt                       allows everything, points at the sitemap
sitemap.xml                      the single URL
.github/workflows/deploy.yml     publishes to GitHub Pages
```

## Deploy

The site is published to GitHub Pages on **nasiforge.com** by
`.github/workflows/deploy.yml`, on every push to `main` and on demand from the Actions tab.

There is still no build step. The workflow copies `index.html`, `assets/` and the four Pages
control files into `_site/` and uploads that directory as the Pages artifact.
`.design-source/` and `docs/` are never copied, so they stay in the repo as the provenance
record but never reach the web. The copy list is an *allowlist*: a new top-level file is not
published until someone names it in the workflow, which is why a stray reference file cannot
leak by accident.

First-time setup, in this order:

**1. Create the repo and push.**

```
git remote add origin https://github.com/nasiforge/nasi-forge-website.git
git push -u origin main
```

**2. Settings → Pages → Source: GitHub Actions.**

Not "Deploy from a branch". The workflow does nothing useful until this is set, and the
deploy step fails outright. This is the most common reason a first deploy goes red.

**3. Point DNS at GitHub.** Four `A` records and four `AAAA` records for the apex, plus a
`CNAME` for `www`:

```
A      nasiforge.com   185.199.108.153
A      nasiforge.com   185.199.109.153
A      nasiforge.com   185.199.110.153
A      nasiforge.com   185.199.111.153
AAAA   nasiforge.com   2606:50c0:8000::153
AAAA   nasiforge.com   2606:50c0:8001::153
AAAA   nasiforge.com   2606:50c0:8002::153
AAAA   nasiforge.com   2606:50c0:8003::153
CNAME  www             nasiforge.github.io
```

The `www` record points at `nasiforge.github.io` — the bare organisation domain, **without**
the repository name. Check propagation with `dig +short nasiforge.com` before expecting the
domain to serve anything.

**4. Settings → Pages → Enforce HTTPS**, once the certificate has been issued.

The checkbox is greyed out until DNS propagates and GitHub finishes provisioning the
certificate. That can take anywhere from a few minutes to about 24 hours. It being
unavailable right after you set the DNS is expected, not a fault — come back to it.

The `CNAME` file is what binds the artifact to the domain, and it has to be *inside* the
uploaded artifact, not just in the repo root — the workflow copies it in. Entering the
domain in Settings → Pages as well is harmless and makes the settings UI show the right
value.

## Where the design came from

The design was produced in the Claude Design project **"Nasi Forge Website Design"** and
exported as `Nasi Forge.dc.html`. That file, its runtime `support.js` and the uploaded logo
were imported into `.design-source/` **verbatim** and are read-only reference material.
Never edit anything under `.design-source/` — it is the record of what we ported from.

Nothing on the page loads from `.design-source/` or `docs/`, and the deploy workflow never
copies them into the published output (including the 69KB DC runtime). See [Deploy](#deploy).

The untouched 677×369 original lives at `.design-source/uploads/nasi-forge.png` — it is
tracked but never published, so there is no second copy under `assets/`.
`assets/img/og-card.png` exists because the logo is black line art on transparency: social
scrapers composite it onto their own chrome, so on a dark-mode card it would be black on
black. The card flattens it onto the site's own cream bloom at 1200×630.

`assets/img/nasi-forge-logo.png` is a straight pixel crop of the original upload at
`x=202, y=73, 275×210`, which is the window the design showed. The alpha channel is
preserved (note: `sips` flattens transparency to white — do not use it on these files).

## What changed from the original

The exported artifact was not a plain web page; it ran inside Claude Design's "DC" runtime.
Porting it meant removing that runtime entirely:

- **The DC runtime is gone.** `support.js` — and the React 18, ReactDOM and Babel standalone
  builds it pulled from unpkg at page load — are no longer loaded. The shipped page requests
  zero JavaScript frameworks.
- **`<x-dc>` and `<helmet>` are gone.** The helmet's `<link>` and `<style>` children now sit
  directly in `<head>`; the stage markup sits directly in `<body>`.
- **`{{ … }}` template holes were precomputed.** The runtime resolved these against a props
  object at render time. The values are now baked into the markup, and the steam field is
  built by `assets/js/steam.js` instead of a React component.
- **`style-hover="…"` attributes became real CSS.** The runtime synthesised `:hover` rules
  from these attributes at runtime; they are now ordinary `:hover` rules in `styles.css`,
  mirrored on `:focus-within` for keyboard users.
- **Inline `style` attributes became classes.** Everything moved into `styles.css` behind
  semantic class names and a `:root` token block.
- **Hover treatment, focus states and responsive breakpoints were added.** The original was
  a fixed desktop-only composition; the site now handles tablet, phone and
  `prefers-reduced-motion`.
- **Text tones were raised to clear WCAG AA.** The design's original alphas failed 4.5:1;
  the values now sit at the minimum that passes against the worst-case composited backdrop,
  with the original's tonal ordering preserved.
