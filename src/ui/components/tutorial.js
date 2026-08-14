// src/ui/components/tutorial.js — First-term orientation for brand-new players.
//
// Armed when a player with an empty career record clicks TAKE OFFICE, then
// walks them through city selection and their first two turns in office as a
// sequence of coach marks: the relevant element gets a highlight ring and a
// docked card explains it. Ends when turn 3 dawns, when the steps run out, or
// when the player skips — whichever comes first. Never shows again after that.

import { loadCareerStats } from '../../utils/career-stats.js';

const DONE_KEY  = 'governed_tutorial_done';
const ARMED_KEY = 'governed_tutorial_armed';
const PROG_KEY  = 'governed_tutorial_progress';

// Each step: screen it belongs to, anchor candidates (first *visible* one
// wins), optional extra condition, and the card copy. Order matters.
const STEPS = [
  {
    id: 'cs_map', screen: 'cityselect', anchors: ['#cs-term-list', '#cs-map-panel'],
    title: 'CHOOSE YOUR POSTING',
    text: 'Every city is a different job. Color is difficulty: EASY postings are stable and funded, EXTREME ones are on fire before you land. For a first term, take an EASY city — Singapore, Brisbane or Tokyo are forgiving employers.',
  },
  {
    id: 'cs_accept', screen: 'cityselect', anchors: ['.cs-term-footer'],
    title: 'SIGN THE PAPERWORK',
    text: 'Pick a city on the list or the map, type the name history will remember you by, then ACCEPT POSTING. Your name follows you into every headline and protest chant.',
  },
  {
    id: 'd_topbar', screen: 'dispatch', anchors: ['.tb .stats', '.tb'],
    title: 'YOUR VITALS',
    text: 'APPROVAL is your health bar — at 0% you are recalled. BUDGET is the city’s public money; a deficit bleeds approval every turn. You have 12 turns. Later, a SCRUTINY meter appears here when the press starts circling.',
  },
  {
    id: 'd_feed', screen: 'dispatch', anchors: ['.sidebar', '[data-mob-tab="feed"]'],
    title: 'THE PUBLIC FEED',
    text: 'The city talks about you constantly. The feed and the anger meter track how your decisions land — and below it sits the TREASURY panel, where your personal, off-books wallet lives next to the public budget.',
  },
  {
    id: 'd_meeting', screen: 'dispatch', anchors: ['.meet-roster', '#btn-skip-meeting'],
    when: (s, c) => !!c.querySelector('.meet-roster, #btn-skip-meeting'),
    title: 'THE WAITING ROOM',
    text: 'People want a word before you decide today’s issue. You have 3 hours a day — a meeting, an advisor consult, or a back-channel move each costs one. Hear them out for leverage, or send everyone away and keep your hours.',
  },
  {
    id: 'd_decision', screen: 'dispatch', anchors: ['.dec .cards'],
    when: (s, c) => !!c.querySelector('.dec .cards .card[data-decision]'),
    title: 'YOUR DECISION',
    text: 'Three ways out of every problem: SAFE is expensive but calm, BOLD is cheaper but risky, CHAOS is nearly free and genuinely unhinged. Advisors argue their picks in chat — but a scheming advisor’s advice can be a trap. Select a card, then confirm.',
  },
  {
    id: 'd_advisors', screen: 'dispatch', anchors: ['.adv-area', '[data-mob-tab="advisors"]'],
    title: 'YOUR CABINET',
    text: 'Each advisor has TRUST (earned by taking their advice and funding their ministry) and a hidden AGENDA — at 80 they betray you. Open a chat to consult them, or work the back channel: romance, corrupt pacts, threats, leaks. Everything dirty is paid from your personal wallet.',
  },
  {
    id: 'd_end', screen: 'dispatch', anchors: ['#btn-next-turn'],
    when: (s, c) => !!c.querySelector('#btn-next-turn'),
    title: 'END OF DAY',
    text: 'The desk is clear. END TURN and the city reacts overnight — taxes come in, schemes pay out, stories break. Watch for the black market and scandals: they arrive after your decision, when you think the day is over.',
  },
  {
    id: 'd_paper', screen: 'dispatch', anchors: ['.np-sheet', '#np-overlay'],
    when: (s, c) => !!c.querySelector('#np-overlay'),
    title: 'THE MORNING PAPER',
    text: 'Every dawn starts here: yesterday’s fallout, who is talking to the press, and how the city scored your work. Read it — the paper prints what the numbers won’t tell you.',
  },
  {
    id: 'd_grad', screen: 'dispatch', anchors: ['.tb'],
    when: (s, c) => (s?.turn ?? 1) >= 2 && !c.querySelector('#np-overlay'),
    title: 'YOU’RE ON YOUR OWN NOW',
    text: 'That’s the whole rhythm: paper, problem, decision, fallout. Crises hit on turns 4, 8 and 12. Survive to the end — clean or otherwise. The full manual is under HOW TO PLAY on the main menu. Good luck, Governor.',
  },
];

function _read(key) { try { return localStorage.getItem(key); } catch { return null; } }
function _write(key, val) { try { localStorage.setItem(key, val); } catch { /* private mode */ } }

function _progress() {
  try { return new Set(JSON.parse(_read(PROG_KEY) || '[]')); } catch { return new Set(); }
}

export const Tutorial = {
  // Called from the menu's TAKE OFFICE handler. Arms the tutorial only for a
  // player whose career record is still empty and who never finished/skipped it.
  armIfNewPlayer() {
    if (_read(DONE_KEY)) return;
    const stats = loadCareerStats();
    if ((stats.gamesStarted ?? 0) === 0 && (stats.turnsGoverned ?? 0) === 0) {
      _write(ARMED_KEY, '1');
    }
  },

  isActive() {
    return _read(ARMED_KEY) === '1' && !_read(DONE_KEY);
  },

  finish() {
    _write(DONE_KEY, '1');
    try { localStorage.removeItem(ARMED_KEY); localStorage.removeItem(PROG_KEY); } catch { /* ok */ }
    document.querySelector('.tut-card')?.remove();
    document.querySelectorAll('.tut-anchor').forEach(el => el.classList.remove('tut-anchor'));
  },

  // Called by the Renderer after every screen render. Finds the first
  // unseen step that applies to the current DOM and shows it.
  onRender(screen, state, container) {
    if (!this.isActive()) return;

    // The tutorial runs until the player's second turn is over.
    if (screen === 'dispatch' && (state?.turn ?? 1) >= 3) { this.finish(); return; }
    // Leaving the game (menu / report) mid-tutorial: stay armed, show nothing.
    if (screen !== 'cityselect' && screen !== 'dispatch') return;

    const seen = _progress();
    const step = STEPS.find(st =>
      st.screen === screen &&
      !seen.has(st.id) &&
      (!st.when || st.when(state, container)) &&
      this._anchor(container, st)
    );
    if (!step) return;
    this._show(step, state, container, seen);
  },

  _anchor(container, step) {
    for (const sel of step.anchors) {
      const el = container.querySelector(sel);
      if (el && el.offsetParent !== null) return el;
    }
    return null;
  },

  _show(step, state, container, seen) {
    container.querySelector('.tut-card')?.remove();
    container.querySelectorAll('.tut-anchor').forEach(el => el.classList.remove('tut-anchor'));

    const anchor = this._anchor(container, step);
    if (!anchor) return;
    anchor.classList.add('tut-anchor');
    anchor.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });

    const idx = STEPS.indexOf(step) + 1;
    const card = document.createElement('div');
    card.className = 'tut-card';
    card.innerHTML = `
      <div class="tut-kick">ORIENTATION &middot; ${idx}/${STEPS.length}</div>
      <div class="tut-title">${step.title}</div>
      <div class="tut-text">${step.text}</div>
      <div class="tut-actions">
        <button class="tut-next">GOT IT</button>
        <button class="tut-skip">SKIP TUTORIAL</button>
      </div>`;
    container.appendChild(card);

    card.querySelector('.tut-next')?.addEventListener('click', () => {
      seen.add(step.id);
      _write(PROG_KEY, JSON.stringify([...seen]));
      card.remove();
      anchor.classList.remove('tut-anchor');
      const last = STEPS[STEPS.length - 1];
      if (step.id === last.id) { this.finish(); return; }
      // Chain straight into the next applicable step on this screen, if any.
      this.onRender(window.GOVERNED?.currentScreen ?? step.screen, state, container);
    });
    card.querySelector('.tut-skip')?.addEventListener('click', () => this.finish());
  },
};
