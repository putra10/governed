import { renderTopBar } from '../components/top-bar.js';
import { govRaw, govLast } from '../../utils/governor.js';
import { pickClosingRemark } from '../../utils/closing-remark.js';
import { pickLegacy, pickClipping } from '../../utils/report-content.js';
import { typeText } from '../../utils/typewriter.js';
import { flapReveal } from '../../utils/animate.js';
import { getGenericProblemById } from '../../engine/generic-problems.js';

const LVL = { red: 'var(--color-red)', reddim: 'var(--color-red-dim)', amber: 'var(--color-amber)', green: 'var(--color-green)', dim: 'var(--color-text-muted)' };

// The same context line the scandal popup showed the player (by source).
const SCANDAL_SOURCE = {
  threat_backfire: 'Your threat backfired \u2014 they went to the press.',
  leak: 'Your leak splashed back on the office.',
  corrupt_pact: 'The corruption scheme was discovered.',
  romance: 'The affair went public.',
  auto_fired: 'You left the story unanswered. It ran.',
  ignored_problem: 'You left it on your desk for three weeks.',
  impeachment: 'The hearings have begun.',
  black_market: 'A deal went wrong.',
  oversight_raid: 'Investigators raided your office.',
  funding: 'A funded project drew scrutiny.',
};
function scandalContext(source) {
  if (!source) return 'The story broke overnight.';
  if (String(source).startsWith('bribe_')) return 'The back-channel payment leaked.';
  return SCANDAL_SOURCE[source] || 'Fallout from your decision.';
}

// The fullest 'what happened' for a scandal: an authored description if it has
// one; otherwise, for a decision-caused scandal, name the problem AND the option
// the player picked; otherwise the generic context line.
function scandalStory(sc, state) {
  if (sc.description) return sc.description;
  const prob = getGenericProblemById(sc.sourceId, state.city);
  if (prob) {
    const pd = (state.pastDecisions ?? []).find(p => p.decisionId === sc.sourceId);
    const opt = (pd && prob.options) ? prob.options[pd.optionIndex] : null;
    const choice = (opt && opt.label) ? ` \u2014 you chose &ldquo;${opt.label}&rdquo;` : '';
    return `Fallout from &ldquo;${prob.title}&rdquo;${choice}.`;
  }
  return scandalContext(sc.sourceId);
}

// One-line news sentence on the governor's history with an advisor.
function relationNews(a) {
  const n = a.name;
  if (a.betrayed && a.sacrificed) return `${n} was thrown to the wolves — and never forgave it.`;
  if (a.betrayed) return `${n} turned on the governor and walked out.`;
  if (a.sacrificed) return `${n} was sacrificed to the press to save the administration.`;
  if (a.relationshipType === 'romantic' && a.romanceExposed) return `The governor's affair with ${n} spilled into the open.`;
  if (a.relationshipType === 'romantic') return `The governor and ${n} grew close behind closed doors.`;
  if (a.romanceExposed) return `An old flame with ${n} resurfaced in the headlines.`;
  if ((a.totalSkimmed ?? 0) > 0) return `${n} ran a quiet arrangement with the governor — ${a.totalSkimmed}M skimmed.`;
  if ((a.threatCount ?? 0) > 0) return `${n} was leaned on, hard, more than once.`;
  if (a.leakUsed) return `${n} was smeared in the press on the governor's orders.`;
  if ((a.scorned ?? 0) > 0) return `${n}, a scorned former flame, stayed dangerous.`;
  if (a.relationshipType === 'rivalry') return `${n} and the governor were open rivals to the end.`;
  if ((a.trust ?? 0) >= 60) return `${n} stayed loyal through it all.`;
  return `${n} kept a cool, professional distance.`;
}

export class ReportScreen {
  static render(state) {
    const scandalExit = state.endReason === 'career_ending_scandal';
    const walkedAway = state.endReason === 'resigned';
    const resigned = scandalExit || walkedAway;
    const recalled = !resigned && (state.endReason === 'recalled' || state.approval <= 0);

    // The scandal that ended the term. state.endScandal is the engine's
    // record, but some end paths (auto-fired scandals, raids) can reach here
    // without it — fall back to the worst recent active scandal so the
    // SCANDAL BREAKS notice always fires before the assessment when a
    // scandal brought the term down.
    const RANKEND = { minor: 1, moderate: 2, major: 3, career_ending: 4 };
    let endSc = state.endScandal;
    if (!endSc && (scandalExit || recalled)) {
      const worst = (state.activeScandals ?? [])
        .filter(sc => (sc.sourceTurn ?? 0) >= state.turn - 1)
        .sort((a, b) => (RANKEND[b.severity_tier] ?? 0) - (RANKEND[a.severity_tier] ?? 0))[0];
      if (worst) endSc = { title: worst.title ?? 'an unnamed scandal', tier: worst.severity_tier ?? 'major', description: worst.description ?? '' };
      else if (scandalExit) endSc = { title: 'a career-ending scandal', tier: 'career_ending', description: '' };
    }

    // ── Departmental signal (advisor trust) ──
    const domainDefs = [
      { id: 'finance', name: 'FINANCE' },
      { id: 'military_liaison', name: 'SECURITY' },
      { id: 'urban_planning', name: 'INFRASTRUCTURE' },
      { id: 'transport', name: 'TRANSPORT' },
    ];
    const dColor = s => s >= 60 ? 'var(--color-green)' : s >= 40 ? 'var(--color-amber)' : 'var(--color-red)';
    // Advisor ids are domain-prefixed (e.g. "finance_Siti", "military_liaison_Budi"),
    // so match by prefix and average the trust of everyone in that department.
    const domains = domainDefs.map(d => {
      const inDomain = state.advisors.filter(a => a.id === d.id || String(a.id).startsWith(d.id + '_'));
      const score = inDomain.length
        ? Math.round(inDomain.reduce((sum, a) => sum + (a.trust ?? 50), 0) / inDomain.length)
        : 50;
      return { name: d.name, score, col: dColor(score) };
    });

    const loyal = state.advisors.filter(a => !a.betrayed && a.trust >= 60).length;
    const total = state.advisors.length;
    const cityReaction = state.approval >= 60 ? 'Satisfied' : state.approval >= 40 ? 'Skeptical' : 'Outraged';
    const cityCol = dColor(state.approval);

    // ── Outcome ──
    let outcomeTitle, outcomeDesc, primaryCls = '';
    const unresolved = (state.presentedDecisions ?? []).filter(id => !state.pastDecisions.some(p => p.decisionId === id)).length;
    if (walkedAway) {
      outcomeTitle = 'RESIGNED';
      outcomeDesc = `You walked away on your own terms at turn ${state.turn}. The city shrugs and moves on.`;
    } else if (scandalExit) {
      const gambled = state.flags?.miracle_failed;
      const scName = endSc?.title ? `"${endSc.title}"` : 'a career-ending scandal';
      outcomeTitle = gambled ? 'THE LAST STAND FAILED' : 'RESIGNED IN DISGRACE';
      outcomeDesc = gambled
        ? `You gambled 150M on a desperate last stand over ${scName} — and lost.`
        : `${scName} forced you to resign before the end of your term.`;
    } else if (recalled) {
      outcomeTitle = 'RECALLED';
      outcomeDesc = 'Public confidence collapsed. Your term ended early.';
    } else if (state.approval >= 65 && unresolved <= 1) {
      outcomeTitle = 'INVITATION RECEIVED';
      outcomeDesc = `Your ${state.approval}% approval earned recognition. A senior position awaits.`;
      primaryCls = 'primary';
    } else if (state.approval >= 65) {
      outcomeTitle = 'NO INVITATION — UNFINISHED BUSINESS';
      outcomeDesc = `Your ${state.approval}% impressed. The stack of unanswered problems on your desk did not.`;
    } else {
      outcomeTitle = 'NO INVITATION';
      outcomeDesc = `Your ${state.approval}% approval was noted but not rewarded. The city moves on.`;
    }
    const invitation = outcomeTitle === 'INVITATION RECEIVED';

    // ── Stamp + classification ──
    let stampWord, tone, classification;
    if (invitation) { stampWord = 'PROMOTED'; tone = 'green'; classification = 'ASSET'; }
    else if (recalled) { stampWord = 'RECALLED'; tone = 'red'; classification = 'DEVIANT'; }
    else if (scandalExit) { stampWord = 'DISGRACED'; tone = 'red'; classification = 'DEVIANT'; }
    else if (walkedAway) { stampWord = 'RESIGNED'; tone = 'amber'; classification = 'IRRELEVANT'; }
    else { stampWord = 'NO INVITATION'; tone = 'amber'; classification = 'IRRELEVANT'; }

    // ── Identity / file ──
    const CITY = (state.city?.city_name ?? 'THE CITY').toUpperCase();
    const NAME = govRaw(state) ? govLast(state).toUpperCase() : 'THE GOVERNOR';
    const weeks = state.turn * 6;
    const fileNo = (((state.city?.city_id ?? state.city?.city_name ?? 'CTY') + '').replace(/[^a-z]/gi, '').slice(0, 3).toUpperCase() || 'CTY') + '-' + state.turn;
    const crisesStr = `${state.pastCrises.length}/${Math.min(3, state.city?.crises?.length ?? 3)}`;
    const subject = govRaw(state) ? `The ${govLast(state)} Administration` : `Final Report — ${state.city?.city_name ?? 'City'}`;
    const remark = pickClosingRemark(state);

    // ── Legacy ──
    const legacy = pickLegacy(state);

    // ── Press clipping ──
    const clip = pickClipping(state);

    // ── Associated persons (watchlist) ──
    const watchHTML = state.advisors.map(a => {
      let level = 'dim', tag = 'Neutral';
      if (a.betrayed) { level = 'red'; tag = 'Betrayed you'; }
      else if (a.sacrificed) { level = 'red'; tag = 'Sacrificed'; }
      else if (a.relationshipType === 'romantic') { level = 'amber'; tag = a.romanceExposed ? 'Lover · exposed' : 'Secret lover'; }
      else if (a.romanceExposed) { level = 'amber'; tag = 'Affair exposed'; }
      else if ((a.totalSkimmed ?? 0) > 0) { level = 'amber'; tag = `Pact · ${a.totalSkimmed}M`; }
      else if ((a.threatCount ?? 0) > 0) { level = 'reddim'; tag = `Coerced ×${a.threatCount}`; }
      else if (a.leakUsed) { level = 'reddim'; tag = 'Smeared in press'; }
      else if ((a.scorned ?? 0) > 0) { level = 'amber'; tag = 'Scorned ex-lover'; }
      else if (a.relationshipType === 'rivalry') { level = 'amber'; tag = 'Open rivalry'; }
      else if ((a.trust ?? 0) >= 60) { level = 'green'; tag = 'Held loyal'; }
      return `<div class="dsr-wrow"><span class="wdot" style="background:${LVL[level]}"></span><span class="wwho">${a.name}</span><span class="wtag">${tag}</span></div>`;
    }).join('');

    // ── Findings / anomalies ──
    const dd = state.dirtyDeeds ?? {};
    const anomalies = [];
    // Dirty income = treasury skims + black-market sell-side proceeds
    const dirtyMoney = (dd.skimmed ?? 0) + (dd.sold ?? 0);
    if (dirtyMoney > 0) {
      const dSrc = (dd.skimmed ? 1 : 0) + (dd.sold ? 2 : 0);
      const dDesc = dSrc === 1 ? 'diverted from the treasury'
        : dSrc === 2 ? 'made selling city assets on the black market'
          : 'in dirty income — treasury skims and black-market sales';
      anomalies.push(`{R:${dirtyMoney}M} ${dDesc} — funds unaccounted`);
    }
    if ((dd.threats ?? 0) > 0) anomalies.push(`${dd.threats} subject(s) coerced into compliance`);
    if ((dd.leaks ?? 0) > 0) anomalies.push(`${dd.leaks} press operation(s) run from your office`);
    if ((dd.marketBuys ?? 0) > 0) anomalies.push(`${dd.marketBuys} transaction(s) with parties this office cannot name`);
    if ((dd.exposed ?? 0) > 0) anomalies.push(`${dd.exposed} scheme(s) exposed`);
    const dirty = anomalies.length > 0;
    const findingsHTML = dirty
      ? anomalies.map(a => `<div class="dsr-finding">${a.replace(/\{R:([^}]+)\}/, '<span class="dsr-redact" data-secret="$1">&#9608;&#9608;&#9608;&#9608;</span>')}.</div>`).join('')
      : `<div class="dsr-finding clean">No misappropriation. No coercion. No undisclosed dealings. The audit returned nothing — because there was nothing.</div>`;
    const scandalHTML = endSc ? `
      <div class="dsr-scandal">
        <div class="ssl">${scandalExit ? 'WHY YOU RESIGNED' : recalled ? 'WHAT BROUGHT YOU DOWN' : 'THE STORY THAT BROKE'} &middot; ${String(endSc.tier || 'major').replace('_', ' ').toUpperCase()} SCANDAL</div>
        <div class="sst"><strong>${endSc.title}</strong>${endSc.description ? ` — ${endSc.description}` : ''}</div>
      </div>` : '';

    const shareText = `${subject} — ${stampWord} · ${state.approval}% · ${state.city?.city_name ?? ''} · Relevance: ${classification}. GOVERNED — governed-bice.vercel.app`;

    // ── Verdict overlay payload ──
    const verdict = walkedAway ? 'RESIGNED' : scandalExit ? 'RESIGNED IN DISGRACE' : recalled ? 'RECALLED' : 'TERM COMPLETE';
    const adminLine = govRaw(state) ? `THE ${govLast(state).toUpperCase()} ADMINISTRATION` : 'FINAL ASSESSMENT';
    const govUpper = (govRaw(state) || 'Acting Governor').toUpperCase();

    // Every scandal that reached print this term — as newspaper briefs inside the Ledger.
    const SS_TIER = { minor: 'Minor', moderate: 'Moderate', major: 'Major', career_ending: 'Career-ending' };
    const scandalSheet = (state.activeScandals ?? [])
      .slice()
      .sort((a, b) => (a.sourceTurn ?? 0) - (b.sourceTurn ?? 0))
      .map(sc => {
        const t = sc.severity_tier ?? 'minor';
        const wk = (sc.sourceTurn ?? 0) * 6;
        const story = scandalStory(sc, state);
        return `<div class="clip-brief ${t}"><div class="cb-hl">${sc.title ?? 'Unnamed scandal'}</div><div class="cb-body">${story}</div><div class="cb-dl">Week ${wk || '\u2014'} &middot; ${SS_TIER[t] ?? t} scandal</div></div>`;
      }).join('');

    // ── Share-card payload (computed once; the share button picks the active tab) ──
    const RANK_SC = { minor: 1, moderate: 2, major: 3, career_ending: 4 };
    const topScandals = (state.activeScandals ?? [])
      .slice()
      .sort((a, b) => (RANK_SC[b.severity_tier] ?? 0) - (RANK_SC[a.severity_tier] ?? 0))
      .slice(0, 3)
      .map(sc => ({ title: sc.title ?? 'Unnamed scandal', story: scandalStory(sc, state), tier: sc.severity_tier ?? 'minor' }));
    const relations = state.advisors.map(relationNews).filter(Boolean);
    const findingsLines = dirty
      ? anomalies.map(a => a.replace(/\{R:([^}]+)\}/, '$1') + '.')
      : ['No misappropriation. No coercion. No undisclosed dealings. The audit found nothing.'];
    const _bh = state.budgetHistory ?? [];
    let highestBudget = state.startBudget ?? state.budget, biggestDrop = 0, biggestDropWk = null, totalSpend = 0, spendTurns = 0;
    for (let i = 0; i < _bh.length; i++) {
      highestBudget = Math.max(highestBudget, _bh[i].budget);
      if (i > 0) { const dlt = _bh[i].budget - _bh[i - 1].budget; if (dlt < 0) { totalSpend += -dlt; spendTurns++; if (-dlt > biggestDrop) { biggestDrop = -dlt; biggestDropWk = _bh[i].turn * 6; } } }
    }
    const _startA = state.startApproval ?? state.approval, _startB = state.startBudget ?? state.budget;
    const _pct = (cur, st) => st ? Math.round(((cur - st) / Math.abs(st)) * 100) : 0;
    const payload = {
      city: CITY, name: subject, weeks, tone, stamp: stampWord, cls: classification,
      approval: state.approval, startApproval: _startA, apprPct: _pct(state.approval, _startA),
      budget: state.budget, startBudget: _startB, budgPct: _pct(state.budget, _startB),
      outcomeTitle, outcomeDesc, remark,
      avgSpend: spendTurns ? Math.round(totalSpend / spendTurns) : 0,
      highestBudget, biggestDrop, biggestDropWk,
      scandals: topScandals, relations, findings: findingsLines,
      clipHead: clip.headline, clipDeck: clip.deck, fileno: fileNo,
      scTotal: (state.activeScandals ?? []).length,
      endTitle: endSc?.title ?? null,
      skim: dirtyMoney, coerced: dd.threats ?? 0, pressOps: dd.leaks ?? 0,
    };

    // Scandal popup gating: only when a scandal actually ended the term.
    const scandalEnded = !!endSc && (recalled || scandalExit);

    return `
      <div class="screen sv-report">
        ${scandalEnded ? `
        <div class="sv-scandal-alert" id="sv-scandal-alert">
          <div class="ssa-box">
            <div class="ssa-label">&#9888; SCANDAL BREAKS</div>
            <div class="ssa-tier ${tone}">${String(endSc.tier || 'major').replace('_', ' ').toUpperCase()} SCANDAL</div>
            <div class="ssa-title">${endSc.title}</div>
            <div class="ssa-sub">This is what ended your term.</div>
            <button class="ssa-ok" id="sv-scandal-ok">CONTINUE &#9656;</button>
          </div>
        </div>` : ''}
        <div class="sv-verdict sv2" id="sv-verdict" data-verdict="${verdict}" data-admin="${adminLine}"
             data-name="${govUpper}" data-comment="${remark.replace(/"/g, '&quot;')}">
          <div class="sv2-stage">
            <div class="sv2-box" id="rvbox">
              <div class="sv2-box-t" id="rvtitle">GOVERNED &middot; CIVIC OVERSIGHT</div>
              <div class="sv2-box-b" id="rvbody">ASSESSMENT COMPLETE</div>
              <div class="sv2-box-f"></div>
            </div>
            <div class="sv2-text hidden" id="rvtext"></div>
            <div class="sv2-line hidden" id="rvline"></div>
            <div class="sv2-arrow hidden" id="rvarrow"></div>
            <button class="sv2-cta hidden" id="rvcta">VIEW FINAL REPORT &#9656;</button>
          </div>
        </div>
        ${renderTopBar(state, { report: true })}
        <div class="report-screen">
          <div class="dsr" data-share="${shareText.replace(/"/g, '&quot;')}" data-card="${JSON.stringify({ name: subject, stamp: stampWord, cls: classification, approval: state.approval, city: state.city?.city_name ?? '', weeks, fileno: fileNo, tone, loyal, total }).replace(/"/g, '&quot;')}" data-payload="${JSON.stringify(payload).replace(/"/g, '&quot;')}">

            <div class="dsr-tabs">
              <button class="dsr-tab active" data-tab="verdict">VERDICT</button>
              <button class="dsr-tab" data-tab="record">RECORD</button>
              <button class="dsr-tab" data-tab="persons">ASSOCIATES</button>
              <button class="dsr-tab" data-tab="findings">FINDINGS</button>
            </div>

            <div class="dsr-file">
              <div class="dsr-stamp ${tone}" id="dsr-stamp">${stampWord}</div>
              <div class="dsr-letterhead">
                <div><div class="dsr-org">Office of Civic Oversight</div><div class="dsr-sub">Post-Term Assessment</div></div>
                <div class="dsr-fileno">FILE ${fileNo}<br>RELEVANCE: <span class="dsr-cls ${tone}">${classification}</span><br>${weeks} WEEKS</div>
              </div>
              <div class="dsr-row"><span class="k">Subject</span><span class="v"><b>${subject}</b></span></div>
              <div class="dsr-row"><span class="k">Standing</span><span class="v"><b>${state.approval}%</b> approval &middot; <b>${crisesStr}</b> crises &middot; loyalty <b>${loyal}/${total}</b></span></div>

              <!-- VERDICT -->
              <div class="dsr-panel active" data-panel="verdict">
                <div class="dsr-ph">Determination</div>
                <div class="dsr-verdict-strip"><strong>${outcomeTitle}.</strong> ${outcomeDesc}</div>
                <div class="dsr-grid2">
                  <div class="dsr-mini"><span class="ml">City reaction</span><span class="mv" style="color:${cityCol}">${cityReaction}</span></div>
                  <div class="dsr-mini"><span class="ml">Relevance index</span><span class="mv big" data-flap="${state.approval}" style="color:${LVL[tone]}">${state.approval}</span></div>
                </div>
                <div class="dsr-ph">Legacy</div>
                <div class="dsr-legacy">${legacy}</div>
              </div>

              <!-- PUBLIC RECORD -->
              <div class="dsr-panel" data-panel="record">
                <div class="dsr-ph">Public Record</div>
                <div class="dsr-clip">
                  <div class="clip-mast">THE ${CITY} LEDGER</div>
                  <div class="clip-dl"><span>Final Edition</span><span>Price: Your Reputation</span></div>
                  <div class="clip-hl">${clip.headline}</div>
                  <div class="clip-deck">${clip.deck}</div>
                  <div class="clip-pull">&ldquo;${clip.pull}&rdquo;</div>
                  ${scandalSheet
        ? `<div class="clip-sub">Also in this edition</div><div class="clip-briefs">${scandalSheet}</div>`
        : `<div class="clip-sub clean">A quiet term &mdash; nothing else made the front page.</div>`}
                </div>
              </div>

              <!-- ASSOCIATED PERSONS -->
              <div class="dsr-panel" data-panel="persons">
                <div class="dsr-ph">Signal Analysis &middot; Departmental</div>
                <div class="dsr-sig">
                  ${domains.map(d => `<div class="sig-row"><span class="sig-n">${d.name}</span><span class="sig-bar"><i data-w="${d.score}" style="background:${d.col}"></i></span><span class="sig-pc" data-flap="${d.score}" style="color:${d.col}">${d.score}</span></div>`).join('')}
                </div>
                <div class="dsr-ph">Associated Persons &middot; Watchlist</div>
                <div class="dsr-watch">${watchHTML}</div>
              </div>

              <!-- FINDINGS -->
              <div class="dsr-panel" data-panel="findings">
                <div class="dsr-ph">Findings on Conduct</div>
                <div class="dsr-anom-h">${dirty ? `&#9888; Anomalies Detected — ${anomalies.length}` : '&#10003; Clean Hands'}</div>
                ${findingsHTML}
                ${scandalHTML}
              </div>

            </div>

            <div class="dsr-actions">
              <button class="dsr-btn ${primaryCls}" id="btn-restart">Main Menu</button>
              <button class="dsr-btn share" id="dsr-share">Declassify &amp; Share</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  static bind(container) {
    container.querySelector('#btn-restart')?.addEventListener('click', () => window.location.reload());

    let toastEl = null, toastT = null;
    const toast = (msg) => {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'dsr-toast';
        (container.querySelector('.screen') || container).appendChild(toastEl);
      }
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastT);
      toastT = setTimeout(() => toastEl.classList.remove('show'), 1800);
    };

    // Tab switching
    const fillBars = () => requestAnimationFrame(() => container.querySelectorAll('.dsr-sig i').forEach(i => { i.style.width = (i.dataset.w || 0) + '%'; }));
    container.querySelectorAll('.dsr-tab').forEach(t => t.addEventListener('click', () => {
      const tab = t.dataset.tab;
      container.querySelectorAll('.dsr-tab').forEach(x => x.classList.toggle('active', x === t));
      container.querySelectorAll('.dsr-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === tab));
      if (tab === 'persons') fillBars();
      // Re-flip the board every time a panel is shown so it feels live.
      const panel = container.querySelector(`.dsr-panel[data-panel="${tab}"]`);
      if (panel) flapReveal(panel);
    }));

    // Click-to-declassify
    container.querySelectorAll('.dsr-redact').forEach(r => r.addEventListener('click', () => {
      if (r.classList.contains('open')) return;
      r.classList.add('open');
      r.textContent = r.dataset.secret;
    }));

    // Share — render a portrait card (1080x1350, IG-friendly) to a PNG, then
    // open the native share sheet on mobile or download the file on desktop.
    container.querySelector('#dsr-share')?.addEventListener('click', async (e) => {
      const dsr = container.querySelector('.dsr');
      const txt = dsr?.dataset.share || 'GOVERNED';
      let payload = {};
      try { payload = JSON.parse(dsr?.dataset.payload || '{}'); } catch { /* ignore */ }
      const tab = container.querySelector('.dsr-tab.active')?.dataset.tab || 'verdict';
      const btn = e.currentTarget;
      btn.disabled = true;
      const prev = btn.textContent;
      btn.textContent = 'Rendering…';
      try {
        const blob = await ReportScreen._makeNewsCard(tab, payload);
        const file = new File([blob], 'governed-dossier.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: txt });
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = 'governed-dossier.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          toast('Image saved — upload it anywhere');
        }
      } catch (err) {
        if (err && err.name === 'AbortError') { /* user cancelled */ }
        else if (navigator.clipboard) { navigator.clipboard.writeText(txt).then(() => toast('Copied text instead')).catch(() => toast('Share failed')); }
        else toast('Share failed');
      } finally {
        btn.disabled = false; btn.textContent = prev;
      }
    });

    const dropStamp = () => {
      container.querySelector('.dsr')?.classList.add('stamped');
      // Flip the initially-shown panel's numbers once the file is revealed.
      const active = container.querySelector('.dsr-panel.active');
      if (active) flapReveal(active);
    };

    // Verdict reveal overlay
    const ov = container.querySelector('#sv-verdict');
    if (!ov) { dropStamp(); return; }
    const $ = id => container.querySelector(id);
    const box = $('#rvbox'), title = $('#rvtitle'), body = $('#rvbody'),
      text = $('#rvtext'), line = $('#rvline'), arrow = $('#rvarrow'), cta = $('#rvcta');
    const d = ov.dataset;
    const timers = [];
    let stopTyping = null, dismissed = false;
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const done = () => {
      if (dismissed) return;
      dismissed = true;
      timers.forEach(clearTimeout);
      if (stopTyping) stopTyping();
      ov.style.opacity = '0';
      setTimeout(() => ov.remove(), 800);
      dropStamp();
    };
    // The Samaritan verdict reveal is deliberately un-skippable: the only way
    // forward is the CTA, which appears once the sequence finishes. No SKIP
    // button and no click-to-dismiss.
    cta?.addEventListener('click', e => { e.stopPropagation(); done(); });

    const startVerdict = () => {
      at(1200, () => { body.innerHTML = 'COMPILING FINAL REPORT'; });
      at(2400, () => { title.innerHTML = d.admin; body.innerHTML = 'ASSESSMENT RENDERED'; });
      at(3600, () => {
        box.classList.add('hidden');
        text.classList.remove('hidden');
        line.classList.remove('hidden');
        arrow.classList.remove('hidden');
        stopTyping = typeText(text, d.verdict, { speed: 70 });
      });
      at(5600, () => {
        text.classList.add('sv2-remark');
        stopTyping = typeText(text, d.comment, { speed: 24, done: () => { cta.classList.remove('hidden'); } });
      });
    };

    // A scandal that ended the term gets its own popup first — the Samaritan
    // reveal waits behind it until the player acknowledges.
    const scandalAlert = container.querySelector('#sv-scandal-alert');
    if (scandalAlert) {
      container.querySelector('#sv-scandal-ok')?.addEventListener('click', () => {
        scandalAlert.style.opacity = '0';
        setTimeout(() => scandalAlert.remove(), 350);
        startVerdict();
      });
    } else {
      startVerdict();
    }
  }

  // Builds the 9:16 (1080x1920) leaked-case-file share card: classified
  // letterhead, verdict stamp, taped-on press clipping, runner-up scandals,
  // half-censored findings, closing numbers. One card for every tab — the
  // file IS the share format. (tab kept for signature compatibility.)
  static async _makeNewsCard(tab, d) {
    const W = 1080, H = 1920;
    const PAPER = '#f0ead9', CLIPPAPER = '#efe7d2', INK = '#211c14', MUTE = '#5c5341',
      RULE = '#b5ab8e', RED = '#7a1f12', GREEN = '#3b6d11', AMBER = '#92640b',
      TAPE = 'rgba(197,183,142,.6)';
    const TONE = d.tone === 'green' ? GREEN : d.tone === 'amber' ? AMBER : RED;
    const SERIF = "'IBM Plex Serif', serif", MONO = "'IBM Plex Mono', monospace";
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch { /* ignore */ }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'); c.textBaseline = 'alphabetic';
    const PAD = 80, RIGHT = W - PAD, MAXW = W - PAD * 2;

    const ent = (t) => String(t ?? '').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&mdash;/g, '—').replace(/&middot;/g, '·').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    const sp = (t) => ent(t).toUpperCase().split('').join(' ');
    const line = (y, w, color = RULE, x0 = PAD, x1 = RIGHT, dash = null) => {
      c.strokeStyle = color; c.lineWidth = w;
      if (dash) c.setLineDash(dash);
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
      c.setLineDash([]);
    };
    const wrap = (txt, x, y, maxW, lh, font, color, { align = 'left', maxLines = 99, draw = true } = {}) => {
      c.font = font; const words = ent(txt).split(' ');
      const ax = align === 'center' ? x + maxW / 2 : x;
      if (draw) { c.fillStyle = color; c.textAlign = align; }
      let ln = '', cy = y, n = 0;
      for (let i = 0; i < words.length; i++) {
        const t = ln ? ln + ' ' + words[i] : words[i];
        if (c.measureText(t).width > maxW && ln) {
          n++;
          if (n === maxLines) { if (draw) { c.fillText(ln + '…', ax, cy); c.textAlign = 'left'; } return n * lh; }
          if (draw) c.fillText(ln, ax, cy);
          ln = words[i]; cy += lh;
        } else ln = t;
      }
      if (ln) { if (draw) c.fillText(ln, ax, cy); n++; }
      if (draw) c.textAlign = 'left';
      return n * lh;
    };
    // Half-censored redaction: the text is drawn in full, then a sloppy ink
    // bar that misses the edges — first and last characters stay readable.
    const redact = (txt, x, y, font) => {
      const t = ent(txt);
      c.font = font; c.fillStyle = INK; c.textAlign = 'left'; c.fillText(t, x, y);
      const w = c.measureText(t).width;
      const peek = Math.min(18, w * 0.2);
      c.save(); c.translate(x + w / 2, y - 9); c.rotate(-0.015);
      c.globalAlpha = 0.85; c.fillStyle = INK;
      c.fillRect(-w / 2 + peek, -17, w - peek * 2, 36);
      c.restore(); c.globalAlpha = 1;
      return w;
    };
    const sect = (label, y) => {
      c.font = `700 20px ${MONO}`; c.fillStyle = RED; c.textAlign = 'left';
      c.fillText(sp(label), PAD, y);
      line(y + 16, 3, INK);
      return y + 62;
    };

    c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(26, 26, W - 52, H - 52);

    // ── Classified letterhead ──
    c.font = `700 27px ${MONO}`; c.fillStyle = RED; c.textAlign = 'center';
    const clsT = sp('classified'), clsW = c.measureText(clsT).width;
    c.fillText(clsT, W / 2, 172);
    c.fillRect(PAD, 160, (W - clsW) / 2 - PAD - 24, 5);
    c.fillRect(W / 2 + clsW / 2 + 24, 160, (W - clsW) / 2 - PAD - 24, 5);
    c.font = `700 40px ${MONO}`; c.fillStyle = INK;
    c.fillText('OFFICE OF CIVIC OVERSIGHT', W / 2, 242);
    c.font = `400 21px ${MONO}`; c.fillStyle = MUTE;
    c.fillText(`POST-TERM ASSESSMENT · FILE ${ent(d.fileno || '—')} · EYES ONLY`, W / 2, 286);
    c.textAlign = 'left';

    // ── Subject rows ──
    const rows = [
      ['SUBJECT', d.name || 'The Administration'],
      ['DISPOSITION', d.outcomeTitle || 'Term complete'],
      ['STANDING', `${d.approval ?? '—'}% APPROVAL · ${d.weeks ?? 0} WEEKS`],
    ];
    let ry = 366;
    for (const [k, v] of rows) {
      c.font = `700 19px ${MONO}`; c.fillStyle = MUTE; c.fillText(k, PAD, ry);
      wrap(v, PAD + 250, ry + 1, MAXW - 250 - 30, 34, `700 27px ${MONO}`, INK, { maxLines: 1 });
      line(ry + 24, 2, RULE, PAD, RIGHT, [2, 8]);
      ry += 68;
    }

    // ── Verdict stamp (overlaps the rows/clipping edge, like a real rubber stamp) ──
    const stampT = ent(d.stamp || 'FILED');
    const sf = stampT.length > 10 ? 40 : 54;
    c.save(); c.translate(830, 545); c.rotate(8 * Math.PI / 180); c.globalAlpha = 0.9;
    c.font = `700 ${sf}px ${MONO}`;
    const stW = c.measureText(stampT).width;
    c.strokeStyle = TONE; c.lineWidth = 5;
    c.strokeRect(-stW / 2 - 36, -sf / 2 - 30, stW + 72, sf + 60);
    c.lineWidth = 2.5;
    c.strokeRect(-stW / 2 - 26, -sf / 2 - 20, stW + 52, sf + 40);
    c.fillStyle = TONE; c.textAlign = 'center'; c.fillText(stampT, 0, sf / 2 - 12);
    c.restore(); c.globalAlpha = 1; c.textAlign = 'left';

    // ── Taped-on press clipping (the career-ender IS the headline) ──
    const head = d.clipHead || d.outcomeTitle || 'TERM COMPLETE';
    const deck = d.clipDeck || d.outcomeDesc || '';
    const cx = PAD - 12, cw = MAXW + 24, innerW = cw - 80, cy0 = 620;
    let hf = 80, hlh = 86;
    if (wrap(head, 0, 0, innerW, hlh, `700 ${hf}px ${SERIF}`, INK, { draw: false }) > 2 * hlh) { hf = 62; hlh = 68; }
    const hH = wrap(head, 0, 0, innerW, hlh, `700 ${hf}px ${SERIF}`, INK, { draw: false, maxLines: 3 });
    const deckMax = hH > 2 * hlh ? 1 : 2;
    const dH = deck ? wrap(deck, 0, 0, innerW, 44, `italic 400 31px ${SERIF}`, MUTE, { draw: false, maxLines: deckMax }) : 0;
    const cb = 76 + hf + 4 + (hH - hlh) + (deck ? 56 + (dH - 44) : 0);
    const cH = cb + 46;
    c.save();
    c.translate(W / 2, cy0 + cH / 2); c.rotate(-1.6 * Math.PI / 180); c.translate(-W / 2, -(cy0 + cH / 2));
    c.shadowColor = 'rgba(33,28,20,.28)'; c.shadowBlur = 28; c.shadowOffsetY = 10;
    c.fillStyle = CLIPPAPER; c.fillRect(cx, cy0, cw, cH);
    c.shadowColor = 'transparent';
    c.strokeStyle = RULE; c.lineWidth = 2; c.strokeRect(cx, cy0, cw, cH);
    c.fillStyle = TAPE; c.fillRect(W / 2 - 110, cy0 - 20, 220, 44);
    c.strokeStyle = 'rgba(140,125,90,.35)'; c.lineWidth = 1; c.strokeRect(W / 2 - 110, cy0 - 20, 220, 44);
    c.font = `700 20px ${MONO}`; c.fillStyle = MUTE; c.textAlign = 'center';
    c.fillText(`ATTACHED · THE ${ent(d.city || 'CITY')} LEDGER · FINAL EDITION`, W / 2, cy0 + 52);
    c.textAlign = 'left';
    line(cy0 + 72, 3, INK, cx + 40, cx + cw - 40);
    let by = cy0 + 76 + hf + 4;
    wrap(head, cx + 40, by, innerW, hlh, `700 ${hf}px ${SERIF}`, INK, { align: 'center', maxLines: 3 });
    if (deck) wrap(deck, cx + 40, by + (hH - hlh) + 56, innerW, 44, `italic 400 31px ${SERIF}`, MUTE, { align: 'center', maxLines: deckMax });
    c.restore();

    // ── Also on the record (top runners-up by tier; overflow as a counter) ──
    let fy = cy0 + cH + 84;
    fy = sect('Also on the record', fy);
    const TIERS = { minor: 'MINOR', moderate: 'MODERATE', major: 'MAJOR', career_ending: 'CAREER-ENDING' };
    const runners = (d.scandals || []).filter(s => s.title !== d.endTitle).slice(0, 2);
    const more = Math.max(0, (d.scTotal || 0) - runners.length - (d.endTitle ? 1 : 0));
    if (!runners.length && !more) {
      fy += wrap('Nothing else on the record — a rare, quiet administration.', PAD, fy, MAXW, 38, `italic 400 28px ${SERIF}`, MUTE) + 18;
    } else {
      for (const sc of runners) {
        c.font = `700 18px ${MONO}`; c.fillStyle = RED;
        c.fillText(`${TIERS[sc.tier] || 'MINOR'} SCANDAL`, PAD, fy);
        fy += 42;
        wrap(sc.title, PAD, fy, MAXW, 44, `700 36px ${SERIF}`, INK, { maxLines: 1 });
        fy += 44;
        wrap(sc.story, PAD, fy, MAXW, 34, `italic 400 25px ${SERIF}`, MUTE, { maxLines: 1 });
        fy += 42;
        line(fy - 20, 2, RULE, PAD, RIGHT, [2, 8]);
        fy += 26;
      }
      if (more > 0) {
        c.font = `700 23px ${MONO}`; c.fillStyle = RED;
        const moreT = `+ ${more}`;
        c.fillText(moreT, PAD, fy);
        c.fillStyle = MUTE;
        c.fillText(` FURTHER SCANDAL${more > 1 ? 'S' : ''} ON THE RECORD — FILE TOO THICK TO LEAK.`, PAD + c.measureText(moreT).width, fy);
        fy += 56;
      }
    }

    // ── Findings (half-censored skim amount) ──
    fy = sect('Findings on conduct', fy + 8);
    c.font = `700 27px ${MONO}`; c.fillStyle = MUTE; c.fillText('— ', PAD, fy);
    let xx = PAD + c.measureText('— ').width;
    if ((d.skim || 0) > 0) {
      xx += redact(`${d.skim}M`, xx, fy, `700 27px ${MONO}`);
      c.font = `700 27px ${MONO}`; c.fillStyle = INK;
      c.fillText(' UNACCOUNTED', xx, fy); xx += c.measureText(' UNACCOUNTED').width;
    }
    const extras = [];
    if ((d.coerced || 0) > 0) extras.push(`${d.coerced} COERCED`);
    if ((d.pressOps || 0) > 0) extras.push(`${d.pressOps} PRESS OP${d.pressOps > 1 ? 'S' : ''}`);
    let tail = extras.join(' · ');
    if ((d.skim || 0) > 0 && tail) tail = ' · ' + tail;
    const clean = !(d.skim || 0) && !tail;
    c.font = `700 27px ${MONO}`; c.fillStyle = clean ? GREEN : INK;
    c.fillText(clean ? 'THE AUDIT RETURNED NOTHING. CLEAN HANDS.' : tail, xx, fy);

    // ── Closing numbers ──
    const ny = 1650;
    line(ny, 4, INK); line(ny + 118, 4, INK);
    const col = (label, val, color, x, align) => {
      c.textAlign = align; c.font = `700 18px ${MONO}`; c.fillStyle = MUTE; c.fillText(label, x, ny + 42);
      c.font = `700 31px ${MONO}`; c.fillStyle = color; c.fillText(ent(val), x, ny + 88);
      c.textAlign = 'left';
    };
    col('APPROVAL', `${d.startApproval ?? '—'}→${d.approval ?? '—'}%`, (d.apprPct ?? 0) >= 0 ? GREEN : RED, PAD, 'left');
    col('TREASURY', `${d.startBudget ?? '—'}→${d.budget ?? '—'}M`, (d.budgPct ?? 0) >= 0 ? GREEN : RED, W / 2, 'center');
    col('CLASS', d.cls || '—', TONE, RIGHT, 'right');

    // ── Footer (the viewer-facing hook) ──
    c.textAlign = 'center';
    c.font = `italic 700 31px ${SERIF}`; c.fillStyle = INK;
    c.fillText('What does your file say?', W / 2, 1806);
    c.font = `400 22px ${MONO}`; c.fillStyle = MUTE;
    c.fillText('GOVERNED · governed-bice.vercel.app', W / 2, 1850);

    return await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('toBlob failed')), 'image/png'));
  }
}
