/* ==========================================================================
   Nasi Forge — assets/js/steam.js
   Decorative steam. Vanilla port of `buildSteam()` from the design source
   `.design-source/Nasi Forge.dc.html`.

   The only script on the page. No framework, no build step, no dependencies.
   Steam is pure decoration: with JavaScript off, `.steam__field` stays empty
   and the page reads as a clean gradient. Nothing else depends on this file.
   ========================================================================== */

(function () {
  'use strict';

  /* Tunables. In the original these were props-panel controls on the artifact:
     steamDensity  — range 4–48,     shipped default 20
     steamIntensity — range 0.2–1.8, shipped default 1.8
     Stay inside those ranges; the look was tuned against them. Changing
     DENSITY changes how many wisps are drawn, and therefore which values the
     generator below hands out — the layout is deterministic, not random. */
  const CONFIG = { DENSITY: 20, INTENSITY: 1.8 };

  /* Column geometry. The artifact scattered wisps across ±230px with a ±13–52px
     sway, which read as a wide bank of fog. These coefficients narrow it to a
     column rising from the centre of the rice line: ±95px of spread, 65–175px
     wide wisps, ±6–21px of sway. Only the arithmetic applied to each draw
     changed — the number and order of r() calls did not, so the field is still
     the same deterministic sequence. */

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

     Just as load-bearing: the NUMBER and ORDER of r() calls. Each wisp
     consumes exactly ten values, in this sequence:

       1 w   2 h   3 x   4 dur   5 delay   6 blur   7 alpha   8 sway
       9 swayDur   10 the inner element's nf-sway animation-delay

     The tenth call happens after swayDur is computed, while the inner style
     string is built. Do not hoist it, do not reorder, do not memoise. Adding,
     removing or resequencing a single r() call shifts every value that
     follows it and reshapes the whole field.
     ------------------------------------------------------------------------ */
  let s = 20260815;
  const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

  const count = CONFIG.DENSITY;
  const intensity = CONFIG.INTENSITY;
  const frag = document.createDocumentFragment();

  /* Reduced motion: skip the animated wisps entirely and keep only the static
     haze, so the bottom of the stage still glows without anything moving. */
  if (!reduceMotion) {
    for (let i = 0; i < count; i++) {
      const w = 65 + r() * 110;
      const h = 280 + r() * 430;
      const x = (r() - 0.5) * 190;
      const dur = 13 + r() * 15;
      const delay = -r() * dur;
      const blur = 12 + r() * 28;
      const alpha = Math.min(0.95, (0.3 + r() * 0.5) * intensity);
      const sway = 12 + r() * 30;
      const swayDur = 4.5 + r() * 5.5;

      const wisp = document.createElement('div');
      wisp.style.cssText =
        'position: absolute;' +
        'left: 50%;' +
        'bottom: 0;' +
        'width: ' + w + 'px;' +
        'height: ' + h + 'px;' +
        'margin-left: ' + (x - w / 2) + 'px;' +
        'will-change: transform, opacity;' +
        'animation: nf-rise ' + dur.toFixed(2) + 's linear ' + delay.toFixed(2) + 's infinite;';

      /* `font-size` is not decorative — the nf-sway keyframes translate by
         ±1em, so font-size IS the sway amplitude for this wisp. */
      const inner = document.createElement('div');
      inner.style.cssText =
        'width: 100%;' +
        'height: 100%;' +
        'font-size: ' + (sway / 2) + 'px;' +
        'background: radial-gradient(ellipse at 50% 78%, rgba(255,255,254,' + alpha.toFixed(3) +
          ') 0%, rgba(255,255,253,' + (alpha * 0.55).toFixed(3) +
          ') 38%, rgba(255,255,252,0) 70%);' +
        'filter: blur(' + blur.toFixed(1) + 'px);' +
        'animation: nf-sway ' + swayDur.toFixed(2) + 's ease-in-out ' +
          (-r() * swayDur).toFixed(2) + 's infinite alternate;';

      wisp.appendChild(inner);
      frag.appendChild(wisp);
    }
  }

  /* Haze — one static pool of light at the base of the column. Appended last
     and consumes no r() calls. */
  const haze = document.createElement('div');
  haze.style.cssText =
    'position: absolute;' +
    'left: 50%;' +
    'bottom: -60px;' +
    'width: 300px;' +
    'height: 300px;' +
    'margin-left: -150px;' +
    'background: radial-gradient(ellipse at 50% 82%, rgba(255,255,254,' +
      (0.6 * intensity).toFixed(2) + ') 0%, rgba(255,255,253,0) 68%);' +
    'filter: blur(30px);';
  frag.appendChild(haze);

  field.appendChild(frag);
})();
