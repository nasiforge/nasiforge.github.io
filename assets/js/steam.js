/* ==========================================================================
   Nasi Forge — assets/js/steam.js
   Decorative steam. Originally a vanilla port of `buildSteam()` from the design
   source `.design-source/Nasi Forge.dc.html`; the wisp geometry has since been
   rebuilt around a depth model (see PERSPECTIVE below).

   The only script on the page. No framework, no build step, no dependencies.
   Steam is pure decoration: with JavaScript off, both `.steam__field`s stay
   empty and the page reads as a clean gradient. Nothing else depends on this
   file.
   ========================================================================== */

(function () {
  'use strict';

  /* Tunables.
       DENSITY   — wisps in the column behind the cards.
       INTENSITY — opacity multiplier. 1 is the tuned base; 1.35 is what ships.
       FRONT     — wisps drawn IN FRONT of the cards (see the foreground pass).

     The artifact's original 0.2–1.8 INTENSITY scale no longer applies. At its
     1.8 every wisp's alpha landed on the old 0.95 clamp, so the entire column
     came out at a single brightness — which is precisely why it read as flat
     haze rather than as a volume. Depth now sets brightness and INTENSITY only
     scales the result, so the range is no longer a look-preserving contract. */
  const CONFIG = { DENSITY: 38, INTENSITY: 1.35, FRONT: 3 };

  /* ------------------------------------------------------------------------
     PERSPECTIVE

     Every wisp draws a `depth` in 0..1 — 0 is the far wall of the column, 1 is
     just off the lens — and depth then drives six properties at once:

       near (depth -> 1)   larger, sharper, brighter, rises faster, sways
                           wider, spread further from the column's axis
       far  (depth -> 0)   small, heavily blurred, faint, slow, held close
                           to the axis

     Those six used to be six independent draws, which is what produced the
     mush: a wisp could come out large AND blurred AND faint, a combination no
     real depth produces, and the eye read the whole field as one flat plane.
     Correlating them is the entire trick — the parallax between a 16s near
     wisp and a 34s far one is what gives the column its thickness.

     Each wisp is also shaded rather than filled: a lit crown offset toward the
     top, a warm shadow under the belly, and the body between them. The shadow
     is scaled by depth, so distant wisps lose their shading to atmosphere the
     way distant hills do.
     ------------------------------------------------------------------------ */

  const field = document.querySelector('.steam__field');
  if (!field) return;

  const reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     THE GENERATOR — DO NOT "FIX" THIS

     A seeded LCG. `s * 1103515245` exceeds Number.MAX_SAFE_INTEGER, so the
     multiply loses precision. That is intentional: it is exactly what the
     original artifact did, and the emitted layout is defined by that lossy
     arithmetic. Rewriting this with Math.imul, `>>> 0`, BigInt or a "correct"
     32-bit LCG produces a completely different — and wrong — steam field.

     Just as load-bearing: the NUMBER and ORDER of r() calls. The field is
     deterministic, not random, so adding, removing or resequencing a single
     call shifts every value after it and reshapes the whole column. Each back
     wisp consumes exactly twelve values, in this sequence:

       1 depth   2 size   3 x        4 rise      5 delay      6 blur
       7 alpha   8 sway   9 swayDur  10 swayPhase  11 curlDur  12 curlPhase

     Draw them all up front, in order, before any of them are used — that way
     the sequence is readable in one place and cannot drift as the arithmetic
     below is tuned.
     ------------------------------------------------------------------------ */
  let s = 20260815;
  const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

  const intensity = CONFIG.INTENSITY;
  const frag = document.createDocumentFragment();

  /* One wisp: three nested elements, one transform each. They must not share an
     element — `nf-rise` (travel up the column), `nf-curl` (tumble) and
     `nf-sway` (drift across) all animate `transform`, so the innermost would
     silently win. */
  function wisp(o) {
    const outer = document.createElement('div');
    outer.style.cssText =
      'position: absolute;' +
      'left: ' + o.left + ';' +
      'bottom: 0;' +
      'width: ' + o.w.toFixed(1) + 'px;' +
      'height: ' + o.h.toFixed(1) + 'px;' +
      'margin-left: ' + (o.x - o.w / 2).toFixed(1) + 'px;' +
      'will-change: transform, opacity;' +
      'animation: nf-rise ' + o.dur.toFixed(2) + 's linear ' + o.delay.toFixed(2) + 's infinite;';

    /* The tumble. `--curl` is the rotation amplitude, read by nf-curl. */
    const curl = document.createElement('div');
    curl.style.cssText =
      'width: 100%;' +
      'height: 100%;' +
      '--curl: ' + o.curl.toFixed(1) + 'deg;' +
      'animation: nf-curl ' + o.curlDur.toFixed(2) + 's ease-in-out ' +
        o.curlPhase.toFixed(2) + 's infinite alternate;';

    /* `font-size` is not decorative — the nf-sway keyframes translate by ±1em,
       so font-size IS the sway amplitude for this wisp. */
    const inner = document.createElement('div');
    inner.style.cssText =
      'width: 100%;' +
      'height: 100%;' +
      'font-size: ' + (o.sway / 2).toFixed(2) + 'px;' +
      'background: ' + o.background + ';' +
      'filter: blur(' + o.blur.toFixed(1) + 'px);' +
      'animation: nf-sway ' + o.swayDur.toFixed(2) + 's ease-in-out ' +
        o.swayPhase.toFixed(2) + 's infinite alternate;';

    curl.appendChild(inner);
    outer.appendChild(curl);
    return outer;
  }

  /* Reduced motion: skip the animated wisps entirely and keep only the static
     haze, so the bottom of the stage still glows without anything moving. */
  if (!reduceMotion) {
    for (let i = 0; i < CONFIG.DENSITY; i++) {
      const depth = r();
      const size = r();
      const xr = r();
      const rise = r();
      const dly = r();
      const blr = r();
      const alp = r();
      const swy = r();
      const swyD = r();
      const swyP = r();
      const crlD = r();
      const crlP = r();

      /* Everything below reads `depth`. See PERSPECTIVE above before retuning
         any of these — the point is that they move together. */
      const near = 0.6 + depth * 0.9;
      const w = (58 + size * 78) * near;
      const h = (250 + size * 250) * near;
      const x = (xr - 0.5) * (140 + depth * 260);
      const dur = 27 - depth * 11 + rise * 7;
      const blur = 30 - depth * 22 + blr * 9;
      const alpha = Math.min(0.98, (0.45 + depth * 0.45 + alp * 0.14) * intensity);
      const sway = (10 + swy * 22) * near;
      const swayDur = 4.5 + swyD * 5.5;

      /* Three stacked fills, painted front to back: the lit crown, the warm
         shadow under the belly, then the body. Two orderings are load-bearing.
         Shadow sits ABOVE body — a translucent white body painted over it
         would wash it straight back out. And the body carries the wisp's full
         alpha across the whole box, exactly as the single flat fill it replaced
         did; the crown and shadow only MODEL that mass. Thin the body to make
         room for them and the column loses the light it is supposed to be. */
      const background =
        'radial-gradient(ellipse 72% 52% at 50% 30%,' +
          ' rgba(255,255,255,' + (alpha * 0.95).toFixed(3) + ') 0%,' +
          ' rgba(255,255,254,' + (alpha * 0.3).toFixed(3) + ') 54%,' +
          ' rgba(255,255,254,0) 78%),' +
        'radial-gradient(ellipse 66% 38% at 50% 90%,' +
          ' rgba(126,114,88,' + (alpha * 0.28 * depth).toFixed(3) + ') 0%,' +
          ' rgba(126,114,88,0) 74%),' +
        'radial-gradient(ellipse at 50% 74%,' +
          ' rgba(254,253,250,' + alpha.toFixed(3) + ') 0%,' +
          ' rgba(255,255,253,' + (alpha * 0.58).toFixed(3) + ') 40%,' +
          ' rgba(255,255,252,0) 72%)';

      frag.appendChild(wisp({
        left: '50%',
        w: w,
        h: h,
        x: x,
        dur: dur,
        delay: -dly * dur,
        blur: blur,
        sway: sway,
        swayDur: swayDur,
        swayPhase: -swyP * swayDur,
        curl: 3 + depth * 6,
        curlDur: 7 + crlD * 7,
        curlPhase: -crlP * (7 + crlD * 7),
        background: background
      }));
    }
  }

  /* Haze — two static pools of light at the base of the column: a tight core on
     the rice line and a broader scatter along it. Appended last and consuming
     no r() calls, so neither disturbs the sequence above. */
  function haze(w, h, bottom, a, blur, stop) {
    const el = document.createElement('div');
    el.style.cssText =
      'position: absolute;' +
      'left: 50%;' +
      'bottom: ' + bottom + 'px;' +
      'width: ' + w + 'px;' +
      'height: ' + h + 'px;' +
      'margin-left: ' + (-w / 2) + 'px;' +
      'background: radial-gradient(ellipse at 50% 82%, rgba(255,255,254,' +
        Math.min(0.98, a * intensity).toFixed(2) + ') 0%, rgba(255,255,253,0) ' + stop + '%);' +
      'filter: blur(' + blur + 'px);';
    return el;
  }
  frag.appendChild(haze(680, 280, -40, 0.62, 55, 74));
  frag.appendChild(haze(340, 330, -60, 0.9, 32, 68));

  field.appendChild(frag);

  /* ------------------------------------------------------------------------
     FOREGROUND PASS

     The depth cue back-layer parallax cannot give on its own: steam that passes
     IN FRONT of the cards, so they read as objects standing inside the column
     rather than artwork pinned behind it. Huge, heavily blurred, slow — the
     signature of something drifting right past the lens.

     The alpha ceiling here is a contrast budget, not a taste call. A white veil
     of alpha `a` lifts text and the surface behind it together, so every
     contrast ratio on the page falls as `a` climbs. The binding constraint is
     the card LABEL, not the body: the stylesheet tunes each text tone to the
     lowest alpha that still clears AA, and the label starts at 5.07:1 against a
     hovered card's warmed backdrop, rgb(243,231,220) — a slimmer margin than
     the body's 5.77:1. Measured on the label:

         a = 0.04  ->  4.65:1      a = 0.05  ->  4.55:1      a = 0.07  ->  4.36:1

     So the peak is 0.045, and it is a peak — reached only at a wisp's dead
     centre. The wisps sit at fixed, widely separated x positions so two centres
     can never stack; only their tails overlap, at roughly half peak.

     Page text (tagline, corner labels) has no headroom at all — the corner tone
     is 4.67:1 and even a = 0.02 puts it at 4.49:1 — so this layer is kept off
     it entirely rather than dimmed for it. Two guards in the stylesheet do
     that: the layer only exists from 1100px, and its mask is fully transparent
     across the rice band, which is where every piece of page text sits at that
     width. Both are load-bearing; see .steam--front.

     Reduced motion skips this pass entirely — it is the one layer that crosses
     the content, so it has to be motion or nothing.
     ------------------------------------------------------------------------ */

  const frontField = document.querySelector('.steam__field--front');
  if (!frontField || reduceMotion) return;

  const frontFrag = document.createDocumentFragment();

  for (let i = 0; i < CONFIG.FRONT; i++) {
    const w = r();
    const h = r();
    const rise = r();
    const dly = r();
    const blr = r();
    const alp = r();
    const swy = r();
    const swyD = r();
    const swyP = r();
    const crlD = r();
    const crlP = r();

    const alpha = 0.03 + alp * 0.015;
    const swayDur = 7 + swyD * 5;
    const curlDur = 11 + crlD * 8;

    frontFrag.appendChild(wisp({
      /* Fixed thirds rather than a draw: the separation is what guarantees two
         peaks never land on the same pixel. */
      left: (14 + (i * 72) / Math.max(1, CONFIG.FRONT - 1)) + '%',
      w: 300 + w * 190,
      h: 780 + h * 340,
      x: 0,
      dur: 24 + rise * 12,
      delay: -dly * (24 + rise * 12),
      blur: 62 + blr * 30,
      sway: 16 + swy * 16,
      swayDur: swayDur,
      swayPhase: -swyP * swayDur,
      curl: 8,
      curlDur: curlDur,
      curlPhase: -crlP * curlDur,
      /* No shadow layer. Something this close to the lens is far enough out of
         focus to read as pure light, and any warm tone here would land on card
         text rather than on the page behind it. */
      background:
        'radial-gradient(ellipse at 50% 62%,' +
          ' rgba(255,255,255,' + alpha.toFixed(3) + ') 0%,' +
          ' rgba(255,255,254,' + (alpha * 0.5).toFixed(3) + ') 46%,' +
          ' rgba(255,255,253,0) 74%)'
    }));
  }

  frontField.appendChild(frontFrag);
})();
