// src/ui/components/advisor-card.js — Oversight's monitoring panel.
// Each advisor is a monitored subject: full-width name, then a domain +
// SIGNAL status line with a blip (pulsing only when something needs the
// player), twin trust/agenda bars with threshold ticks (trust 60 = warming
// point, agenda 80 = betrayal line), and an INTERCEPT block. The intercept
// prefers substance over flavor: a pending demand or today's recommendation
// when one exists, the morning briefing quote otherwise.
// Stable, silent advisors render collapsed; trouble expands.

import { pick } from '../ui-helpers.js';

const REL_ICONS = {
  neutral:  '',
  trust:    '\u{1F91D}',
  rivalry:  '⚔',
  romantic: '\u{1F4AC}',
};

function trustColor(t) {
  return t >= 60 ? 'var(--color-green)' : t >= 30 ? 'var(--color-amber)' : 'var(--color-red)';
}
function agendaColor(a) {
  return a >= 80 ? 'var(--color-red)' : a >= 40 ? 'var(--color-amber)' : 'var(--color-green)';
}

// intercept (optional): { label, text, quoted } — supplied by the dispatch
// screen when the advisor has a live demand or a recommendation for today's
// problem. Falls back to the briefing line as a quoted transcript.
export function renderAdvisorCard(advisor, hasOffer = false, needsAnswer = false, hasUnread = false, intercept = null) {
  const trust  = Math.round(advisor.trust);
  const agenda = Math.round(advisor.agendaProgress ?? 0);
  const rel    = advisor.relationshipType ?? 'neutral';
  const relIcon = REL_ICONS[rel] ?? '';

  // ── Signal state ──
  let sig, sigCol, tone, alert = '', pulse = false;
  if (advisor.betrayed) {
    sig = 'SIGNAL LOST'; sigCol = 'var(--color-red)'; tone = 's-red';
    alert = '&#x26A0; BETRAYED &mdash; CHANNEL DEAD';
  } else if (agenda >= 80) {
    sig = 'HOSTILE'; sigCol = 'var(--color-red)'; tone = 's-red'; pulse = true;
    alert = '&#x1F534; AGENDA CRITICAL &mdash; EXPECT BETRAYAL';
  } else if (hasOffer) {
    sig = 'RESTLESS'; sigCol = 'var(--color-amber)'; tone = 's-amber'; pulse = true;
    alert = '&#x26A1; DEAL ON THE TABLE';
  } else if (trust < 30) {
    sig = 'CHECKED OUT'; sigCol = 'var(--color-red)'; tone = 's-red';
    alert = '&#x1F4C9; SUBJECT WITHDRAWN';
  } else if (agenda >= 60) {
    sig = 'RESTLESS'; sigCol = 'var(--color-amber)'; tone = 's-amber'; pulse = true;
    alert = '&#x26A1; GROWING RESTLESS';
  } else if (trust >= 60) {
    sig = 'LOYAL'; sigCol = 'var(--color-green)'; tone = 's-green';
  } else {
    sig = 'STEADY'; sigCol = 'var(--color-text-muted)'; tone = 's-dim';
  }

  // ── Intercept content: demand/recommendation beats flavor ──
  let it = intercept;
  if (!it) {
    const line = pick(advisor.dialogue?.briefing) ?? '...';
    const short = line.length > 76 ? line.slice(0, 76) + '...' : line;
    it = { label: 'Intercept &middot; this morning', text: short, quoted: true };
  }
  const itText = it.quoted ? `&ldquo;${it.text}&rdquo;` : it.text;

  // Collapsed when stable and silent; expands for alerts, messages, demands
  // and recommendations — trouble (and advice) is literally bigger on screen.
  const expanded = !!(alert || needsAnswer || hasUnread || intercept);
  const action = needsAnswer ? 'needs an answer' : hasUnread ? 'new message' : 'tap to open channel';

  const bar = (label, val, col, tickAt) => `
    <div class="ac2-tw">
      <div class="k"><span>${label}</span><b style="color:${col}">${val}</b></div>
      <div class="bar"><i style="width:${Math.max(0, Math.min(100, val))}%;background:${col}"></i><span class="tick" style="left:${tickAt}%"></span></div>
    </div>`;

  return `
    <div class="acard ac2 ${tone}" data-advisor="${advisor.id}">
      ${(needsAnswer || hasUnread) ? `<span class="ac2-unread" title="${needsAnswer ? 'Needs an answer' : 'New message'}">1</span>` : ''}
      <div class="ac2-nm">${advisor.name}${relIcon ? ` <span class="ac2-rel">${relIcon}</span>` : ''}</div>
      <div class="ac2-l2">
        <small>${advisor.domain}</small>
        <span class="ac2-sig" style="color:${sigCol}"><span class="ac2-blip ${pulse ? 'live' : ''}" style="background:${sigCol}"></span>${sig}</span>
      </div>
      <div class="ac2-twin">
        ${bar('Trust', trust, trustColor(trust), 60)}
        ${bar('Agenda', agenda, agendaColor(agenda), 80)}
      </div>
      ${expanded ? `
      <div class="ac2-int"><span class="ac2-il">${it.label}</span>${itText}</div>
      <div class="ac2-foot">
        <span class="ac2-alert" style="color:${sigCol}">${alert || '&#x2709; ' + action.toUpperCase()}</span>
        <span>${action}</span>
      </div>` : ''}
    </div>`;
}

// Builds the intercept payload for an advisor from live game state: a
// pending demand first (those need answers), else today's recommendation.
// Kept here so the dispatch screen stays declarative.
export function buildIntercept(state, advisor, decision) {
  const lover = state.pendingLoverDemand;
  if (lover?.advisorId === advisor.id) {
    return {
      label: 'Intercept &middot; demand',
      text: lover.type === 'fund' ? 'Wants their pet project funded. Love is expensive.' : 'Wants a relative pardoned. Quietly.',
    };
  }
  const partner = state.pendingPartnerDemand;
  if (partner?.advisorId === advisor.id) {
    const t = partner.type === 'blackmail' ? `Blackmail &mdash; ${partner.demand}M for silence.`
      : partner.type === 'bigger_cut' ? `Wants a bigger cut of the scheme &mdash; ${partner.demand}M.`
      : 'Getting cold feet about the arrangement.';
    return { label: 'Intercept &middot; the arrangement', text: t };
  }
  const fund = state.pendingFundingRequest;
  if (fund?.advisorId === advisor.id) {
    return {
      label: 'Intercept &middot; funding request',
      text: `Wants ${fund.amount}M for ${fund.project ?? 'their department'}.`,
    };
  }
  const recIdx = state.pendingDecisionRecommendations?.[advisor.id];
  if (decision && recIdx != null && decision.options?.[recIdx]) {
    const opt = decision.options[recIdx].label ?? `option ${recIdx + 1}`;
    return {
      label: 'Recommends &middot; today’s problem',
      text: `Backs &ldquo;${opt}&rdquo; on &ldquo;${decision.title ?? 'the matter'}&rdquo;.`,
    };
  }
  return null;
}
