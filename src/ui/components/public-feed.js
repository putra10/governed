import { pick } from '../ui-helpers.js';
import { icon } from './icons.js';

// Fallback persona if city not found
const FALLBACK_PERSONA = {
  flag: '🌐',
  platform: 'X',
  media: { handle: '@CityBreaking', label: 'City News', badge: 'mn', ck: 'ck-g' },
  politics: { handle: '@GovWatch', label: 'Gov Monitor', badge: 'pn', ck: 'ck-s' },
  activists: [{ handle: '@CitizenVoice', label: 'Civil Society' }],
  citizens: ['@citizen_1', '@citizen_2', '@city_resident'],
  ticker_prefix: 'CITY',
};

// ─── Feed item builder ────────────────────────────────────────────────────────
function feedItem(handle, text, type = 'citizen', badge = '', ck = '') {
  let cls = '';
  let fnCls = '';
  let ftCls = '';
  if (type === 'media') { cls = 'press'; fnCls = 'mn'; ftCls = 'mt'; }
  if (type === 'politics') { cls = 'pol'; fnCls = 'pn'; ftCls = 'pt'; }
  if (type === 'activist') { cls = 'act'; fnCls = 'an'; ftCls = ''; }
  if (type === 'decision') { cls = 'react'; fnCls = ''; ftCls = 'rt'; }
  return { cls, fnCls, ftCls, handle, text, badge: badge || (type === 'media' ? 'ck-g' : type === 'politics' ? 'ck-s' : ''), ck };
}

// ─── Timestamps ───────────────────────────────────────────────────────────────
const TIMES = ['just now', '2m', '5m', '11m', '18m', '27m', '34m', '49m', '1h', '2h'];
function randTime() { return TIMES[Math.floor(Math.random() * TIMES.length)]; }

// ─── Main render function ─────────────────────────────────────────────────────

// ─── Variation pools ─────────────────────────────────────────────────────────
const INFLUENCER_PREFIXES = [
  'Thread 🧵', 'Hot take:', 'Unpopular opinion:', 'Let me explain:',
  'Actually important:', 'Okay but', 'Nobody talking about how',
];
const ANGRY_PREFIXES = [
  'This is unacceptable.', 'Bro what.', 'Every single time.',
  'I give up.', 'Seriously?', 'How is this okay?', "Can't believe this.",
];
const REPLY_TEMPLATES = [
  'This.', 'Exactly.', 'Been saying this for years.', 'Facts.',
  'Pinning this.', 'The audacity.', 'We deserve better.',
  'Not surprised tbh.', 'When will they learn?', 'Thank you for saying this.',
  'Share this everywhere.', 'Can confirm, same in my area.',
  'What can we even do??', 'Signed the petition.', 'Reposting this.',
  '👆 Read this.', 'This is wild.', 'Speechless honestly.',
  'Every single time.', 'Hold them accountable.',
  'Big if true.', 'Source on this?', 'I live here and this is accurate.',
  'Following for updates.', 'Tagged my rep.', 'Call your councillor.',
];

// ─── Engagement numbers ───────────────────────────────────────────────────────
function randLikes(type) {
  const r = {
    media: [500, 9000], politics: [200, 4000], activist: [80, 1500],
    influencer: [150, 3500], citizen: [1, 250], reply: [0, 45], reaction: [5, 130]
  };
  const [mn, mx] = r[type] ?? [0, 100];
  return mn + Math.floor(Math.random() * (mx - mn));
}
function randReposts(type) { return Math.floor(randLikes(type) * (0.1 + Math.random() * 0.25)); }

// ─── Feed entry renderer ──────────────────────────────────────────────────────
function renderEntry(e) {
  const isMedia = e.type === 'media';
  const isPol = e.type === 'politics';
  const isAct = e.type === 'activist';
  const isInf = e.type === 'influencer';
  const isReply = e.type === 'reply';
  const isReaction = e.type === 'reaction';

  const cls = isMedia ? 'press' : isPol ? 'pol' : isAct ? 'act' : isInf ? 'inf' : isReply ? 'rep' : isReaction ? 'react' : '';
  const fnCls = isMedia ? 'mn' : isPol ? 'pn' : '';
  const ftCls = isMedia ? 'mt' : isPol ? 'pt' : isReaction ? 'rt' : '';

  const vBadge = e.verified ? `<span class="ck ck-g">&#10003;</span>` : '';
  const gBadge = e.govtVerif ? `<span class="ck ck-s">&#10003;</span>` : '';
  const engLine = !isReply ? `<div class="fi-eng"><span class="fi-eng-i">${icon('heart')}${e.likes.toLocaleString()}</span><span class="fi-eng-i">${icon('repeat')}${e.reposts.toLocaleString()}</span></div>` : '';

  return `<div class="fi ${cls}"><div class="fu"><div class="fu-left"><span class="fn ${fnCls}">${e.handle}</span>${vBadge}${gBadge}</div><span class="ft-time">${e.time}</span></div><div class="ft ${ftCls}">${e.text}</div>${engLine}</div>`;
}

// ─── Main feed generator ──────────────────────────────────────────────────────
export function renderPublicFeed(state, decision) {
  const lib = state.city?.comment_library;
  if (!lib) return '<div class="fi"><div class="ft">Feed loading...</div></div>';

  // Persona travels with the city JSON now; fall back only if one is missing.
  const p = state.city?.persona || FALLBACK_PERSONA;
  const entries = [];
  const used = new Set();

  function dedup(t) {
    if (!used.has(t)) { used.add(t); return t; }
    return t; // allow repeats rather than blank entries
  }

  function add(handle, text, type, opts = {}) {
    entries.push({
      handle, text: dedup(text), type,
      verified: opts.verified ?? false,
      govtVerif: opts.govtVerif ?? false,
      time: TIMES[Math.floor(Math.random() * TIMES.length)],
      likes: randLikes(type),
      reposts: randReposts(type),
    });
  }

  const citizens = p.citizens || ['@resident'];
  const activists = p.activists || [{ handle: '@community' }];
  const rndCit = () => citizens[Math.floor(Math.random() * citizens.length)];

  // ── Media outlet (all lib.media entries) ─────────────────────────────────
  (lib.media || []).forEach(t => add(p.media.handle, t, 'media', { verified: true }));

  // ── Short replies to media posts ─────────────────────────────────────────
  REPLY_TEMPLATES.slice(0, 4).forEach((t, i) => add(citizens[i % citizens.length], t, 'reply'));

  // ── Politician / gov watcher ──────────────────────────────────────────────
  (lib.politician || []).forEach(t => add(p.politics.handle, t, 'politics', { govtVerif: true }));

  // ── Activist / NGO accounts ───────────────────────────────────────────────
  (lib.activist || lib.civil_society || []).forEach((t, i) => {
    const act = activists[i % activists.length];
    add(act?.handle ?? '@activist', t, 'activist');
  });

  // ── Street voices ─────────────────────────────────────────────────────────
  (lib.street || lib.ordinary || []).forEach(t => add(rndCit(), t, 'citizen'));

  // ── Positive pool → citizens + occasional influencer framing ─────────────
  (lib.positive || []).forEach((t, i) => {
    if (i % 3 === 0) {
      const act = activists[i % activists.length];
      add(act?.handle ?? rndCit(), INFLUENCER_PREFIXES[i % INFLUENCER_PREFIXES.length] + ' ' + t, 'influencer');
    } else {
      add(citizens[i % citizens.length], t, 'citizen');
    }
  });

  // ── Neutral pool → citizens ───────────────────────────────────────────────
  (lib.neutral || []).forEach((t, i) => add(citizens[i % citizens.length], t, 'citizen'));

  // ── Negative pool → angry citizens + influencer threads ──────────────────
  (lib.negative || []).forEach((t, i) => {
    if (i % 4 === 0) {
      const act = activists[(i + 1) % activists.length];
      add(act?.handle ?? rndCit(), '🧵 ' + t, 'influencer');
    } else {
      const prefix = i % 3 === 0 ? ANGRY_PREFIXES[i % ANGRY_PREFIXES.length] + ' ' : '';
      add(citizens[i % citizens.length], prefix + t, 'citizen');
    }
  });

  // ── Crisis feed — only when a crisis is active ────────────────────────────
  if (state.activeCrises?.length > 0) {
    (lib.crisis || []).forEach((t, i) => {
      if (i === 0) add(p.media.handle, '🚨 BREAKING: ' + t, 'media', { verified: true });
      else add(citizens[i % citizens.length], t, 'citizen');
    });
    REPLY_TEMPLATES.slice(4, 7).forEach((t, i) => add(citizens[i % citizens.length], t, 'reply'));
  }

  // ── Scandal feed — only when scandal is brewing ───────────────────────────
  if (state.pendingScandal || state.activeScandals?.length > 0) {
    (lib.scandal || []).forEach((t, i) => {
      if (i % 2 === 0) add(p.politics.handle, t, 'politics', { govtVerif: true });
      else add(citizens[i % citizens.length], t, 'citizen');
    });
  }

  // ── Decision-reactive posts ───────────────────────────────────────────────
  if (decision) {
    (decision.options || []).forEach((opt, i) => {
      const rx = opt.consequences?.public_reaction || opt.consequences?.city_reaction;
      if (rx) add(citizens[i % citizens.length], `"${rx}"`, 'reaction');
    });
    if (decision.body) {
      const sentence = decision.body.split(/[.!?]/)[0]?.trim();
      if (sentence && sentence.length > 20)
        add(p.media.handle, 'UPDATE: ' + sentence + '.', 'media', { verified: true });
    }
  }

  // ── Last decision reaction ────────────────────────────────────────────────
  if (state.pastDecisions?.length > 0) {
    const last = state.pastDecisions[state.pastDecisions.length - 1];
    const rx = last?.consequences?.public_reaction;
    if (rx) add(rndCit(), `"${rx}"`, 'reaction');
  }

  // ── Pad to 50 with reply threads ─────────────────────────────────────────
  const needed = Math.max(0, 50 - entries.length);
  for (let i = 0; i < needed; i++) {
    add(citizens[i % citizens.length], REPLY_TEMPLATES[(i + 8) % REPLY_TEMPLATES.length], 'reply');
  }

  // Light shuffle: pin first 2 (media/politics) at top, shuffle the rest
  const pinned = entries.filter(e => e.type === 'media' || e.type === 'politics').slice(0, 2);
  const rest = entries.filter(e => !pinned.includes(e));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }

  return [...pinned, ...rest].map(renderEntry).join('');
}
