// src/ui/screens/newspaper-screen.js — The morning paper overlay.
// One broadsheet, three temperatures: calm turns read like routine civic
// business, crisis turns get a red SPECIAL EDITION strip and a banner
// headline, and a freshly broken scandal gets a red banner plus a brief box
// telling the player it lands on their desk today.

// Wire headlines come from other players' games, so they are escaped here
// rather than trusted as HTML.
function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const TIER_LABEL = { minor: 'Minor', moderate: 'Moderate', major: 'Major', career_ending: 'Career-ending' };

export function renderNewspaper(paper) {
  if (!paper) return '';
  const ed = paper.edition ?? 'calm';
  const arrow = paper.trend === 'rising' ? '▴' : paper.trend === 'falling' ? '▾' : '·';
  const trendCol = paper.trend === 'rising' ? '#2e6d32' : paper.trend === 'falling' ? '#7a1f12' : '#5a5444';
  const dismissLabel = ed === 'crisis' ? 'Put the paper down · Face the crisis'
    : ed === 'scandal' ? 'Put the paper down · Contain it'
    : 'Put the paper down · Start the day';

  return `
    <div class="np-overlay" id="np-overlay">
      <div class="np-sheet np-ed-${ed}">
        <div class="np-turnstamp">WK ${(paper.turn ?? 1) * 6}</div>
        ${ed === 'calm' ? '<div class="np-ring"></div>' : ''}

        <div class="np-masthead">
          <div class="np-outlet">${paper.outlet}</div>
          <div class="np-tagline">${paper.masthead}</div>
          <hr class="np-masthead-rule">
          <div class="np-dateline">EST. 2026 &middot; VOL. I &middot; No. ${paper.turn} &middot; Morning Edition &middot; Price 25&cent;</div>
          <hr class="np-masthead-rule-dbl">
        </div>

        ${ed === 'crisis' ? `<div class="np-edstrip">&#9733; SPECIAL EDITION &middot; CRISIS IN THE CITY &#9733;</div>` : ''}

        <div class="np-lead">
          <div class="np-headline ${ed !== 'calm' ? 'np-headline--banner' : ''} ${ed === 'scandal' ? 'np-headline--red' : ''}">${paper.lead?.headline ?? ''}</div>
          <div class="np-body">${paper.lead?.body ?? ''}</div>
        </div>

        ${ed === 'scandal' && paper.scandal ? `
        <div class="np-scbrief">
          <div class="np-scbrief-t">${TIER_LABEL[paper.scandal.tier] ?? 'Minor'} scandal &middot; breaking &middot; day 1 of the cycle</div>
          <div class="np-scbrief-h">&ldquo;${paper.scandal.title}&rdquo;</div>
          <div class="np-scbrief-b">Suppress it, own it, or spin it &mdash; but it lands on your desk today. Ignoring it prints tomorrow's paper at full force.</div>
        </div>` : ''}

        ${paper.second ? `
        <div class="np-second">
          <div class="np-headline-sm">${paper.second.headline}</div>
          <div class="np-body">${paper.second.body}</div>
        </div>` : ''}

        <div class="np-columns">
          <div class="np-col">
            <div class="np-col-label">The Whisper Column</div>
            <div class="np-body">${paper.gossip ?? ''}</div>
            ${(paper.crossGame ?? []).length ? `
            <div class="np-wire">
              <div class="np-wire-label">From the Wire &mdash; Other Cities</div>
              ${paper.crossGame.map(h => `<div class="np-wire-item">${escapeHtml(h.headline)}</div>`).join('')}
            </div>` : ''}
          </div>
          <div class="np-col">
            <div class="np-col-label">Numbers</div>
            <div class="np-num">APPROVAL <b>${paper.approval ?? '—'}%</b> <span style="color:${trendCol}">${arrow}</span><br>TREASURY <b>${paper.budget ?? '—'}M</b></div>
            <div class="np-poll">${paper.poll ?? ''}</div>
            ${(paper.teasers ?? []).map(t => `<div class="np-teaser">&mdash; ${t}</div>`).join('')}
          </div>
        </div>

        <div class="np-ad">${paper.ad ?? ''}</div>

        <button class="np-dismiss ${ed !== 'calm' ? 'np-dismiss--hot' : ''}" id="btn-dismiss-newspaper">${dismissLabel} &#9656;</button>
      </div>
    </div>`;
}

export function bindNewspaper(container, handlers) {
  container.querySelector('#btn-dismiss-newspaper')?.addEventListener('click', () => {
    handlers.dismissNewspaper?.();
  });
}
