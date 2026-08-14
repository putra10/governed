// src/utils/animate.js — split-flap ("Solari board") stat animations.
// Numbers flip mechanically like an old airport departure board / petrol sign
// rather than smoothly counting. Screens re-render by wiping innerHTML, so we
// keep a tiny cache of the last value per stat to know what changed.

const lastValues = {};
const GLYPHS = '0123456789';

// Honour the OS setting and (once wired) the in-game Settings toggle.
export function prefersReducedMotion() {
  if (typeof window !== 'undefined') {
    if (window.GOVERNED?.state?.settings?.reduceMotion) return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return true;
  }
  return false;
}

// Reset between games so a new term doesn't flip from the old term's numbers.
export function resetStatCache() {
  for (const k in lastValues) delete lastValues[k];
}

// Flip one element's number to `toStr`, split-flap style. Each digit scrambles
// through glyphs and settles left-to-right (a cascade). If `fromStr` is null the
// digits scramble in from blank — a board "updating" reveal.
function splitFlap(el, toStr, { fromStr = null, suffix = '', tick = 45 } = {}) {
  const target = String(toStr);
  const width = Math.max(target.length, fromStr != null ? String(fromStr).length : 0);
  const tgt = target.padStart(width, ' ');
  const src = fromStr != null ? String(fromStr).padStart(width, ' ') : null;

  el.textContent = '';
  el.classList.add('flap');
  const spans = [];
  for (let i = 0; i < width; i++) {
    const s = document.createElement('span');
    s.className = 'flap-ch';
    s.textContent = src && src[i] !== ' ' ? src[i] : '';
    el.appendChild(s);
    spans.push(s);
  }
  if (suffix) {
    const sf = document.createElement('span');
    sf.className = 'flap-suffix';
    sf.textContent = suffix;
    el.appendChild(sf);
  }

  spans.forEach((s, i) => {
    const finalCh = tgt[i] === ' ' ? '' : tgt[i];
    const isDigit = finalCh >= '0' && finalCh <= '9';
    const flips = isDigit ? 5 + i * 2 : 1; // signs/blanks just drop straight in
    let n = 0;
    const spin = () => {
      n += 1;
      const settled = n >= flips;
      s.textContent = settled ? finalCh : GLYPHS[(Math.random() * 10) | 0];
      s.classList.remove('turn');
      void s.offsetWidth; // restart the flip animation
      s.classList.add('turn');
      if (!settled) setTimeout(spin, tick);
    };
    setTimeout(spin, 40 + i * 35); // stagger: left settles first, cascade right
  });
}

// Top bar: flip any [data-stat] whose value changed since the last render.
export function animateStats(root) {
  if (!root) return;
  const reduced = prefersReducedMotion();
  root.querySelectorAll('[data-stat]').forEach((el) => {
    const key = el.dataset.stat;
    const to = el.dataset.value;
    const from = lastValues[key];
    lastValues[key] = to;
    // First sighting, unchanged, or reduced-motion: the HTML is already correct.
    if (from === undefined || from === to || reduced) return;
    splitFlap(el, to, { fromStr: from, suffix: el.dataset.suffix || '' });
  });
}

// Results area: (re)flip every [data-flap] under root. Called on tab switches so
// the board "updates" each time a panel is shown.
export function flapReveal(root) {
  if (!root || prefersReducedMotion()) return;
  root.querySelectorAll('[data-flap]').forEach((el) => {
    splitFlap(el, el.dataset.flap, { suffix: el.dataset.suffix || '' });
  });
}
