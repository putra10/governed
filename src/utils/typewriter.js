// src/utils/typewriter.js — minimal char-by-char typing with a blinking caret.
// Returns a stop() that finishes the line instantly (used when the player skips).

import { loop } from './sfx.js';

export function typeText(el, text, opts = {}) {
  if (!el) return () => {};
  const speed = opts.speed ?? 32;
  let i = 0, timer = null, stopped = false;
  el.textContent = '';
  el.classList.add('sv-typing');
  // Typewriter clatter for as long as the line is typing. loop() is ref-counted,
  // so several lines typing at once share one sound, and stopTyping is safe to
  // call from both the finished and skipped paths.
  const stopTyping = loop('typing');
  const step = () => {
    if (stopped) return;
    i++;
    el.textContent = text.slice(0, i);
    if (i < text.length) {
      timer = setTimeout(step, speed);
    } else {
      stopTyping();
      el.classList.remove('sv-typing');
      opts.done && opts.done();
    }
  };
  timer = setTimeout(step, opts.delay ?? speed);
  return () => {
    stopped = true;
    stopTyping();
    if (timer) clearTimeout(timer);
    el.classList.remove('sv-typing');
    el.textContent = text;
  };
}
