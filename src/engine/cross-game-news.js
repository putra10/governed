// src/engine/cross-game-news.js
// Cross-game newspaper wire — real decisions from other sessions leak into
// your morning paper. Never crashes the game: all Supabase calls are
// fire-and-forget or gracefully return [].

import { supabase } from '../utils/supabase.js';

// Only these event types are worth printing.
const NEWSWORTHY = new Set([
  'scandal', 'crisis', 'decision_bad', 'decision_good', 'betrayal', 'donation',
]);

// Other players' rows come from a table the public key can write to, so a
// headline is untrusted text: anyone can insert one by hand. Keep it short and
// plain; the newspaper also escapes it before rendering.
export const MAX_WIRE_HEADLINE = 140;

export function cleanWireHeadline(raw) {
  if (typeof raw !== 'string') return '';
  const flat = raw.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return flat.length > MAX_WIRE_HEADLINE ? flat.slice(0, MAX_WIRE_HEADLINE - 1) + '…' : flat;
}

// ── Headline formatters ───────────────────────────────────────────────────────

const FORMATTERS = {
  scandal:      ({ city, title }) =>
    `SCANDAL: "${title}" rocks ${city}`,
  crisis:       ({ city, title }) =>
    `${city} governor battles ${title ?? 'an emergency'} — outcome unclear`,
  decision_bad: ({ city, title }) =>
    `Protests erupt in ${city} over governor's ruling on ${title}`,
  decision_good:({ city, title }) =>
    `${city} hails governor's handling of ${title}`,
  betrayal:     ({ city }) =>
    `Senior official walks out on ${city} city hall`,
  donation:     ({ city }) =>
    `${city} governor donates personal funds to the treasury`,
};

function formatHeadline(type, city, extra = {}) {
  const fn = FORMATTERS[type];
  return fn ? fn({ city, ...extra }) : `Developments reported in ${city}`;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Log a noteworthy event to Supabase so other games can see it.
 * Fire-and-forget — never awaited from the game loop.
 *
 * @param {object} state       - game state
 * @param {string} type        - event type key (must be in NEWSWORTHY)
 * @param {object} [extra]     - { title, significance }
 */
export async function logCrossGameEvent(state, type, extra = {}) {
  if (!NEWSWORTHY.has(type)) return;
  if (!state.gameId) return;

  const city     = state.city?.city_name ?? 'Unknown';
  const headline = cleanWireHeadline(formatHeadline(type, city, extra));

  try {
    await supabase.from('player_events').insert({
      game_id:      state.gameId,
      turn:         state.turn,
      city,
      event_type:   type,
      headline,
      significance: extra.significance ?? 1,
    });
  } catch {
    // Never surface Supabase errors to the player
  }
}

/**
 * Fetch a small batch of cross-game headlines for the morning paper.
 * Returns [] on any error so the newspaper always renders.
 *
 * @param {string} gameId       - current game's ID (excluded from results)
 * @param {string} currentCity  - excluded from results (no spoilers)
 * @param {number} currentTurn  - used to bound the recency window
 * @returns {Promise<Array<{headline: string, city: string}>>}
 */
export async function fetchCrossGameHeadlines(gameId, currentCity, currentTurn) {
  try {
    const { data, error } = await supabase
      .from('player_events')
      .select('headline, city, event_type, significance')
      .neq('game_id', gameId)
      .neq('city', currentCity)
      .lte('turn', currentTurn)
      .gte('turn', Math.max(1, currentTurn - 8))   // recency window: 8 turns
      .gte('significance', 1)
      .order('significance', { ascending: false })
      .limit(40);

    if (error || !data?.length) return [];

    const clean = data
      .map(h => ({ ...h, headline: cleanWireHeadline(h?.headline) }))
      .filter(h => h.headline);

    // One headline per event_type — no four "betrayal" stories in a row
    const seen    = new Set();
    const deduped = clean.filter(h => {
      if (seen.has(h.event_type)) return false;
      seen.add(h.event_type);
      return true;
    });

    // Random draw of 2–3 from the deduped pool
    const shuffled = deduped.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.floor(Math.random() * 2) + 2);
  } catch {
    return [];
  }
}
