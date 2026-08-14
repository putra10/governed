// src/ui/components/icons.js — inline stroke icons.
//
// Geometry from Tabler Icons (MIT). itshover.com, which these are modelled on,
// ships the same glyphs wrapped in React + motion/react components; this project
// is vanilla JS, so the paths are inlined and the hover motion is done in CSS
// (see .fi-eng-i in components.css).
//
// Stroke uses currentColor so icons inherit whatever the surrounding text is,
// including the light/dark theme swap.

const PATHS = {
  heart: 'M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572',
  repeat: 'M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3',
};

export function icon(name, cls = '') {
  const d = PATHS[name];
  if (!d) return '';
  // aria-hidden: every icon here sits next to its own number, so a screen
  // reader announcing "heart" would only repeat what the label already says.
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" width="1em" height="1em" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
}
