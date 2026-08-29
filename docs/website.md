# The website — technical notes

Everything about how [nasiforge.github.io](https://nasiforge.github.io/) is built, deployed
and where it came from. For what Nasi Forge does as a business, see the [README](../README.md).

## Stack

None. Hand-written HTML, CSS and one small vanilla JS file. No framework, no bundler, no
build step, no npm. The only third-party request the page makes is Google Fonts (Space
Grotesk + JetBrains Mono).

## Run it

From the project root:

```
ruby -run -e httpd . -p 4567
```

Then open <http://localhost:4567>. That is Ruby's built-in WEBrick static server (`-run -e httpd`),
which ships with Ruby 3.4 here. Any static file server works — there is nothing to compile. Edit the
files and reload.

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

.nojekyll                        never run the published output through Jekyll
robots.txt                       allows everything, points at the sitemap
sitemap.xml                      the single URL
.github/workflows/static.yml     publishes to GitHub Pages
```

## Deploy

The site is published to GitHub Pages at **<https://nasiforge.github.io/>** by
`.github/workflows/static.yml` — GitHub's default "Deploy static content to Pages" starter —
on every push to `main` and on demand from the Actions tab.

The repo is named `nasiforge.github.io`, which makes it the organisation's Pages site: it is
served from the domain **root**, not a `/repo-name/` subpath. Every asset path in the page is
relative, so it works either way, but that is why nothing needs a base path.

Pages is configured with **Settings → Pages → Source: GitHub Actions** (`build_type:
workflow`). With "Deploy from a branch" the `configure-pages` step fails outright with
`Get Pages site failed`.

### What gets published, and what that costs

The default workflow uploads `path: '.'` — the **entire repository**. There is no build step
and no filtering, so everything tracked here is served, including `.design-source/` (the
verbatim Claude Design import, with its 69KB DC runtime) and `docs/`. None of it is loaded by
the page and none of it is sensitive, but it is all publicly fetchable:

```
https://nasiforge.github.io/.design-source/support.js
https://nasiforge.github.io/docs/plan.md
```

If you would rather they stayed unpublished, the fix is to assemble an allowlisted publish
directory and upload that instead of `.`:

```yaml
      - name: Assemble the publish directory
        run: |
          set -euo pipefail
          rm -rf _site && mkdir -p _site
          cp index.html  _site/
          cp -R assets   _site/assets
          cp .nojekyll robots.txt sitemap.xml _site/
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: _site
          include-hidden-files: true
```

`include-hidden-files` is not cosmetic there: `upload-pages-artifact` tars with
`--exclude=.[^/]*`, so without it `.nojekyll` is silently dropped. (On the Actions flow Jekyll
never runs anyway, so `.nojekyll` is belt-and-braces either way.)

Only ever run **one** deploy workflow. Two workflows triggering on the same push share the
`pages` concurrency group and race — whichever finishes last wins, which makes what is live
non-deterministic.

## Moving to nasiforge.com later

Not set up yet, and deliberately so: **a `CNAME` file inside the artifact sets the Pages
custom domain, and Pages then redirects `nasiforge.github.io` to it.** Ship one before DNS is
repointed and the site is unreachable at both addresses.

When you do want the custom domain, in this order:

**1. Point DNS at GitHub** — four `A` records and four `AAAA` records for the apex, plus a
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
the repository name. Confirm with `dig +short nasiforge.com` before going further. At the time
of writing the apex still resolves to `103.169.142.0`, so check what that is serving first.

**2. Add the `CNAME` file back** — a file containing exactly `nasiforge.com`, plus the line
`cp CNAME _site/` in the workflow's assemble step. It has to be *inside* the uploaded
artifact; sitting in the repo root does nothing.

**3. Update the absolute URLs** in `index.html` (`canonical`, `og:url`, `og:image`,
`twitter:image`), `robots.txt` and `sitemap.xml`, which currently all point at
`https://nasiforge.github.io/`.

**4. Settings → Pages → Enforce HTTPS**, once the certificate has been issued. The checkbox is
greyed out until DNS propagates and GitHub finishes provisioning — anywhere from a few minutes
to about 24 hours. It being unavailable right after you set DNS is expected, not a fault.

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
- **The rice.** An off-white band (`--rice`) now runs across the bottom of the page carrying
  the brand block and the footer — the bottom fifth of the viewport on desktop
  (`max(20vh, 170px)`; the floor stops a short viewport pushing the brand out of the band),
  and a bottom-anchored block of `--ground-h` in flow layouts. `.stage` is a flex column so
  `.ground` can take `margin-top: auto` and reach the page bottom; without that the band
  ended where the content ended and left bare background beneath it.
- **The steam is a column, not a bank.** The artifact scattered wisps across ±230px with a
  ±13–52px sway, reading as fog across the whole width. The coefficients in `steam.js` now
  produce a plume rising from the centre of the rice line: ±95px of spread, 65–175px wisps,
  ±6–21px of sway, and a 300px haze instead of 620px. **Only the arithmetic applied to each
  draw changed — the number and order of `r()` calls did not**, so the field is still the
  same deterministic sequence and the LCG contract above still holds.
- **`--ground-h` is shared** between `.ground`'s height and `.steam__field`'s `bottom`, so
  the column always starts exactly on the rice line. It is `max(20vh, 172px)` — **one
  formula at every width**, so the band is the same fraction of the viewport everywhere.
  The floor only binds below roughly an 860px-tall viewport, and exists because the band
  must always hold its own content: ~162px for the flow bar, and 133px plus the 4vh offset
  for the absolutely placed desktop lockup. **Keep both under 172px** or the band stops
  matching the token and the steam drifts off the rice line.
- **The brand leads the page in flow, and closes it on desktop.** `.brand` sits before
  `<main>` in the DOM so it is a masthead on tablet and phone; on desktop it is absolutely
  positioned back into the rice band. Because it now *precedes* `.ground`, and `.ground`
  paints an opaque rice background, `.brand` needs `z-index: 2` at the desktop breakpoint —
  without it the lockup is painted over and vanishes. Geometry checks do not catch this;
  only looking at a screenshot does.
- **A steam halo sits behind the masthead logo.** `.brand__mark::before` is a circular
  radial gradient with a slow `nf-halo` breathe, blurred 15px and centred on the mark — it
  lifts the lockup off the flat page where the logo leads. It is scoped to flow layouts and
  switched off with `content: none` at the desktop breakpoint, where the lockup already
  sits at the foot of the steam column. Reduced motion keeps it, held still. `.brand__mark`
  carries `isolation: isolate` so the halo's `z-index: -1` cannot fall behind the stage.
- **`.brand__mark` is `flex: none`.** As a flex row item it was being compressed to 74px at
  390px wide and 58px at 320px; the tagline gives up width instead.
- **The brand lockup is a bar in flow, a stack on desktop.** Stacked it measures ~200px,
  which no viewport under 1000px tall can give 20vh to — that is why the band used to be
  29% of a tablet screen. Laid out as a row (mark beside tagline, corners beneath) it is
  ~162px and fits everywhere. The desktop breakpoint restores the centred stack, since the
  absolutely positioned band has the room.
- **Cards float in the steam on hover.** `.cell__float::before` is a blurred white plume
  behind the card that blooms up on hover; the idle `nf-float` drift is replaced by
  `nf-buoy`, a slower and deeper bob; the lift goes to 8px; the shadow becomes
  `--card-shadow-float`, thrown further down and softer with a close contact shadow; and
  `backdrop-filter` deepens to `blur(13px)` so more steam appears to sit between the card
  and the page. `.cell__float` carries `isolation: isolate` so the plume's `z-index: -1`
  cannot fall behind `.stage`'s background when reduced motion removes the transform that
  would otherwise create the stacking context.
- **Reduced motion cancels the buoy explicitly.** `.cell__float:has(.card:hover)` has the
  same specificity as the plain `.cell__float` reset, so source order decides — which is
  why the reduced-motion block must stay last. The plume still fades in; it just does not
  travel.
