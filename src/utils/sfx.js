// src/utils/sfx.js — sound effects for the "Sound Effects" settings toggle,
// which until now persisted a preference nothing ever read.
//
// Files live in static/sfx/ and are fetched at runtime rather than bundled:
// the main chunk is already ~2MB and audio should not block first paint.
// Sources and licences: static/sfx/CREDITS.md

import { loadSettings } from './settings-store.js';

// name -> [file, volume]. Volumes are hand-tuned against each other: UI clicks
// sit well below the dramatic cues so navigating a menu is not as loud as a
// scandal breaking.
const BANK = {
  click:     ['click.mp3',     0.30],
  commit:    ['commit.mp3',    0.45],
  camera:    ['camera.mp3',    0.55],
  coins:     ['coins.mp3',     0.40],
  newspaper: ['newspaper.mp3', 0.50],
  message:   ['message.mp3',   0.35],
  bell:      ['bell.mp3',      0.45],
  // Ambience sits low — it plays under other cues rather than beside them.
  typing:    ['typing.mp3',    0.22],
  crowd:     ['crowd.mp3',     0.28],
};

// Clicks that commit the governor to something get the heavier typewriter
// strike; everything else gets the soft one. Note this is the EXECUTE button,
// not `.card[data-decision]` — picking an option only highlights it, and the
// heavy strike belongs on the click you cannot take back. Crisis options
// (`.cc[data-index]`) and the rest resolve immediately on click.
const COMMIT_SEL = [
  '#btn-confirm-decision', '.cc[data-index]', '[data-address-option]',
  '[data-scandal-response]', '[data-meeting-response]', '[data-buy-offer]',
  '[data-accept-bribe]', '[data-accept-contract]', '[data-resolve-unrest]',
].join(',');

// Everything else clickable is found via `cursor: pointer` rather than a list of
// selectors. The screens are built from styled divs, not <button>s — on the city
// select alone a selector allowlist missed 101 of 103 clickable elements — and
// the CSS already marks what is clickable, so this stays correct for free as
// screens change. Disabled controls set cursor: not-allowed and are skipped.
function clickableAncestor(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.tagName === 'BUTTON' || getComputedStyle(n).cursor === 'pointer') return n;
  }
  return null;
}

const cache = new Map();

// Read per play instead of mirroring the flag: saveSettings() already persists
// the toggle immediately, so localStorage stays the single source of truth and
// there is nothing to keep in sync.
function enabled() {
  return loadSettings()?.sound === true;
}

export function play(name) {
  if (!enabled()) return;
  const entry = BANK[name];
  if (!entry) return;
  const [file, volume] = entry;

  let base = cache.get(name);
  if (!base) {
    // Relative so it resolves under both deploy roots (/ and /governed/).
    base = new Audio(`./sfx/${file}`);
    base.preload = 'auto';
    cache.set(name, base);
  }
  const node = base.cloneNode(); // clone so rapid repeats overlap instead of cutting each other off
  node.volume = volume;
  // Autoplay policy rejects playback before the first user gesture, and a
  // missing file should never take a turn down with it.
  node.play().catch(() => {});
}

// ── City select ────────────────────────────────────────────────────────────
// Each city gets its own sound on click. Six ambience beds grouped by what a
// city actually sounds like, then pitch-shifted per city key so no two are
// identical — 25 separate recordings would be ~25 downloads and a lot of bytes
// for one screen, and cities that share a character should share a bed anyway.
const CITY_BEDS = {
  // dense rail-and-crowd megacities
  tokyo: 'metro', nyc: 'metro', shenzhen: 'metro', singapore: 'metro',
  // horns, engines, unrelenting traffic
  jakarta: 'traffic', lagos: 'traffic', karachi: 'traffic', caracas: 'traffic',
  guatemala: 'traffic', johannesburg: 'traffic',
  // moneyed, orderly, quietly strained
  frankfurt: 'calm', toronto: 'calm', sf: 'calm', brisbane: 'calm',
  // cold, dark, northern
  vladivostok: 'night', sevastopol: 'night',
  // watched, or close to the fighting
  beijing: 'tense', erbil: 'tense', mogadishu: 'tense',
  tehran: 'tense', tel_aviv: 'tense',
  // water on all sides
  suva: 'harbor', labuanbajo: 'harbor', cayman: 'harbor', swansea: 'harbor',
};

const BEDS = {
  metro:   ['city-metro.mp3',   0.30],
  traffic: ['city-traffic.mp3', 0.30],
  calm:    ['city-calm.mp3',    0.30],
  night:   ['city-night.mp3',   0.30],
  tense:   ['city-tense.mp3',   0.30],
  harbor:  ['city-harbor.mp3',  0.30],
};

// Stable per-city rate in ~0.90–1.10. Pitch rides along (preservesPitch off),
// so two cities on the same bed still read as different places.
function rateFor(key) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 1000;
  return 0.90 + (h / 1000) * 0.20;
}

let cityNode = null;

export function playCity(key) {
  // Clicking down a list should not pile beds on top of each other.
  if (cityNode) { cityNode.pause(); cityNode = null; }
  if (!enabled()) return;
  const bed = BEDS[CITY_BEDS[key]];
  if (!bed) return;

  const node = new Audio(`./sfx/${bed[0]}`);
  node.volume = bed[1];
  node.preservesPitch = false; // we want the pitch shift, not just a tempo change
  node.playbackRate = rateFor(key);
  node.play().catch(() => {});
  cityNode = node;
}

// Sustained ambience, for as long as something is happening (text typing out).
// Ref-counted per sound: the report screen types several lines at once, and
// starting one Audio per line would stack into a roar. Returns a stop() that is
// safe to call twice — typeText calls it from both the done and skip paths.
const loops = new Map();

export function loop(name) {
  if (!enabled()) return () => {};
  const entry = BANK[name];
  if (!entry) return () => {};

  let L = loops.get(name);
  if (!L) {
    const [file, volume] = entry;
    const node = new Audio(`./sfx/${file}`);
    node.loop = true;
    node.volume = volume;
    L = { node, refs: 0 };
    loops.set(name, L);
  }
  if (++L.refs === 1) L.node.play().catch(() => {});

  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--L.refs <= 0) {
      L.refs = 0;
      L.node.pause();
      L.node.currentTime = 0;
    }
  };
}

export function bindClicks(root = document) {
  root.addEventListener('click', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (!el) return;
    if (el.closest(COMMIT_SEL)) play('commit');
    else if (clickableAncestor(el)) play('click');
  }, true); // capture: screens re-render on click and would otherwise detach the target
}

// Cues driven by state rather than by clicks. Called from the single render()
// funnel, so every path that can raise funds or open the paper is covered
// without threading play() calls through a dozen App methods.
let prev = { funds: null, paper: false, scandal: false, screen: null, msgs: null };

export function observe(state, screen) {
  const funds = state.personalFunds ?? 0;
  const paper = !!state.pendingNewspaper;
  const scandal = !!state.viewingScandal;
  const msgs = (state.advisors ?? []).reduce((n, a) => n + (a._msgLog?.length ?? 0), 0);

  // Same-screen only: a screen change means a new game or a transition, where a
  // funds "jump" is just a different context loading, not money changing hands.
  if (screen === prev.screen && prev.funds !== null && funds > prev.funds) play('coins');

  if (paper && !prev.paper) {
    play('newspaper');
    // A scandal edition brings the street with it. Layered under the paper
    // rather than replacing it — you hear the pages, then the crowd behind them.
    if (state.pendingNewspaper?.edition === 'scandal') setTimeout(() => play('crowd'), 320);
  }
  if (scandal && !prev.scandal) play('camera');

  // The advisor's reply lands a beat after your own message, so the two do not
  // fire on the same frame as the click that sent it. Both screens must be the
  // messenger: _logToActiveAdvisor also appends from dispatch flows, where a
  // chat tone would come out of nowhere.
  if (screen === 'messenger' && prev.screen === 'messenger' && prev.msgs !== null && msgs > prev.msgs) {
    setTimeout(() => play('message'), 260);
  }

  // End of term: the carriage bell, not a horror sting. The term ran out of
  // line, and the game's whole register is paperwork.
  if (screen === 'report' && prev.screen !== 'report') play('bell');

  // Always tracked, even with sound off, so enabling it mid-game does not fire
  // a burst of cues for everything that happened while it was muted.
  prev = { funds, paper, scandal, screen, msgs };
}
