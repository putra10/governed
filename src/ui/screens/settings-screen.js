// src/ui/screens/settings-screen.js
// Full tabbed settings UI using st-* CSS classes
import { saveSettings } from '../../utils/settings-store.js';
import { applyTheme } from '../../utils/theme.js';
import { loadCareerStats } from '../../utils/career-stats.js';
import { govRaw } from '../../utils/governor.js';

export class SettingsScreen {
  static render(state) {
    const s = state.settings ?? {};
    const sound       = s.sound       ?? false;
    const feedSpeed   = s.feedSpeed   ?? 'normal';
    const scandalFreq = s.scandalFreq ?? 'normal';
    const language    = s.language    ?? 'english';
    const theme       = s.theme       ?? 'light';

    // Helper: toggle button HTML
    const toggle = (id, on) =>
      `<button class="st-speed-btn ${on ? 'active' : ''}" id="${id}">${on ? 'ENABLED' : 'DISABLED'}</button>`;

    // Helper: speed group
    const speedGroup = (name, values, current) =>
      `<div class="st-speed-btns">${values.map(v =>
        `<button class="st-speed-btn ${current === v ? 'active' : ''}" data-setting="${name}" data-value="${v}">${v.toUpperCase()}</button>`
      ).join('')}</div>`;

    // Stats helpers
    const crisisCount   = state.resolvedCrises?.length ?? 0;
    const scandalCount  = state.resolvedScandals?.length ?? 0;
    const betrayedCount = state.advisors?.filter(a => a.betrayed).length ?? 0;
    const loyalCount    = state.advisors?.filter(a => !a.betrayed).length ?? 0;

    return `
      <div class="st-screen">
        <div class="st-topbar">
          <span class="st-title">SETTINGS</span>
        </div>

        <div class="st-body">

          <!-- Sidenav -->
          <div class="st-sidenav">
            <div class="st-nav-section">PREFERENCES</div>
            <div class="st-nav-item active" data-tab="gameplay">Gameplay</div>
            <div class="st-nav-item" data-tab="display">Display</div>
            <div class="st-nav-item" data-tab="audio">Audio</div>
            <div class="st-nav-section">SESSION</div>
            <div class="st-nav-item" data-tab="stats">Stats</div>
            <div class="st-nav-item st-nav-danger" data-tab="data">Data</div>
          </div>

          <!-- Content -->
          <div class="st-content">

            <!-- GAMEPLAY -->
            <div class="st-section active" id="tab-gameplay">
              <div class="st-s-title">GAMEPLAY</div>

              <div class="st-row">
                <div class="st-row-label">
                  <div class="st-rl-name">Scandal Frequency</div>
                  <div class="st-rl-desc">How often random scandals erupt between crises</div>
                </div>
                <div class="st-row-control">
                  ${speedGroup('scandalFreq', ['low', 'normal', 'high'], scandalFreq)}
                </div>
              </div>

              <div class="st-row">
                <div class="st-row-label">
                  <div class="st-rl-name">Language</div>
                  <div class="st-rl-desc">Interface language -- only English is available now</div>
                </div>
                <div class="st-row-control">
                  <div class="st-speed-btns">
                    <button class="st-speed-btn ${language === 'english' ? 'active' : ''}" data-setting="language" data-value="english">EN</button>
                    <button class="st-speed-btn st-lang-unavail" disabled title="Coming soon">ID</button>
                    <button class="st-speed-btn st-lang-unavail" disabled title="Coming soon">FR</button>
                    <button class="st-speed-btn st-lang-unavail" disabled title="Coming soon">ZH</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- DISPLAY -->
            <div class="st-section" id="tab-display">
              <div class="st-s-title">DISPLAY</div>

              <div class="st-row">
                <div class="st-row-label">
                  <div class="st-rl-name">Theme</div>
                  <div class="st-rl-desc">Light paper or dark slate — both tuned for sunlight readability</div>
                </div>
                <div class="st-row-control">
                  ${speedGroup('theme', ['light', 'dark'], theme)}
                </div>
              </div>

              <div class="st-row">
                <div class="st-row-label">
                  <div class="st-rl-name">Public Feed Speed</div>
                  <div class="st-rl-desc">How fast citizen comments scroll in the sidebar</div>
                </div>
                <div class="st-row-control">
                  ${speedGroup('feedSpeed', ['slow', 'normal', 'fast'], feedSpeed)}
                </div>
              </div>
            </div>

            <!-- AUDIO -->
            <div class="st-section" id="tab-audio">
              <div class="st-s-title">AUDIO</div>

              <div class="st-row">
                <div class="st-row-label">
                  <div class="st-rl-name">Sound Effects</div>
                  <div class="st-rl-desc">Play feedback clicks and crisis alarm hums</div>
                </div>
                <div class="st-row-control">
                  ${toggle('toggle-sound', sound)}
                </div>
              </div>
            </div>

            <!-- STATS · Records Board -->
            <div class="st-section" id="tab-stats">
              <div class="st-s-title">CAREER RECORDS</div>
              ${(() => {
                const c = loadCareerStats();
                const G = 'var(--color-green)', R = 'var(--color-red)', A = 'var(--color-amber)', M = 'var(--color-text-muted)';
                const pct = (n, d) => d > 0 ? Math.round((n / d) * 100) : 0;
                const bar = segs => `<div class="st-rb-bar">${segs.filter(s => s[0] > 0).map(([w, col, st]) => `<i class="${st ? 'st-rb-striped' : ''}" style="width:${w}%;background:${col}"></i>`).join('')}</div>`;
                const leg = items => `<div class="st-rb-legend">${items.map(([col, label, n]) => `<span><em style="background:${col}"></em>${label} <b>${n}</b></span>`).join('')}</div>`;
                const chip = ([word, col]) => `<span class="st-rb-chip" style="color:${col};border-color:${col}">${word}</span>`;
                const hero = (label, big, sub, chipDef, barHTML, legHTML) => `
                  <div class="st-rb-card st-rb-hero">
                    ${chip(chipDef)}
                    <div class="st-rb-label">${label}</div>
                    <div class="st-rb-hrow"><div class="st-rb-big">${big}</div><div class="st-rb-sub">${sub}</div></div>
                    ${barHTML}${legHTML}
                  </div>`;

                // ── Survival ──
                const done = c.termsCompleted ?? 0, rec = c.recalled ?? 0, res = c.resigned ?? 0;
                const ended = done + rec + res;
                const surv = ended ? pct(done, ended) : null;
                const sChip = surv === null ? ['UNPROVEN', M] : surv > 50 ? ['ENTRENCHED', G] : surv >= 20 ? ['SURVIVOR', A] : ['EXPENDABLE', R];
                const survHTML = hero(
                  'Career Survival Rate',
                  surv === null ? '—' : surv + '%',
                  surv === null ? 'No careers concluded yet.<br>Records begin when a term ends.' : `${done} of ${ended} administrations<br>reached the end of term`,
                  sChip,
                  bar(ended ? [[pct(done, ended), G, false], [pct(rec, ended), R, true], [Math.max(0, 100 - pct(done, ended) - pct(rec, ended)), A, true]] : [[100, 'var(--surface-2)', false]]),
                  ended ? leg([[G, 'Completed', done], [R, 'Recalled', rec], [A, 'Resigned', res]]) : ''
                );

                // ── Income integrity: how much of the money was dirty ──
                const inc = c.totalIncome ?? 0;
                const dirty = Math.min(c.totalCorruption ?? 0, inc);
                const clean = inc - dirty;
                const dp = inc ? pct(dirty, inc) : null;
                const iChip = dp === null ? ['NO ACCOUNTS', M] : dp === 0 ? ['CLEAN', G] : dp < 25 ? ['QUESTIONABLE', A] : dp < 60 ? ['COMPROMISED', R] : ['KLEPTOCRAT', R];
                const intHTML = hero(
                  'Dirty Money Share',
                  dp === null ? '—' : dp + '%',
                  dp === null ? 'No income on record yet.<br>The auditors are waiting.' : `${dirty}M of ${inc}M lifetime income<br>cannot be accounted for`,
                  iChip,
                  bar(inc ? [[100 - dp, G, false], [dp, R, true]] : [[100, 'var(--surface-2)', false]]),
                  inc ? leg([[G, 'Clean', clean + 'M'], [R, 'Dirty', dirty + 'M']]) : ''
                );

                // ── Cabinet loyalty ──
                const served = c.advisorsServed ?? 0, loyal = c.advisorsLoyal ?? 0,
                      betr = c.advisorsBetrayed ?? 0, sacr = c.advisorsSacrificed ?? 0;
                const other = Math.max(0, served - loyal - betr - sacr);
                const lp = served ? pct(loyal, served) : null;
                const lChip = lp === null ? ['NO CABINET', M] : lp >= 60 ? ['BELOVED', G] : lp >= 30 ? ['TOLERATED', A] : ['FEARED', R];
                const loyHTML = hero(
                  'Cabinet Loyalty Rate',
                  lp === null ? '—' : lp + '%',
                  lp === null ? 'No cabinet records yet.<br>Counted when each game ends.' : `${loyal} of ${served} advisors ended<br>their term still on your side`,
                  lChip,
                  bar(served ? [[pct(loyal, served), G, false], [pct(betr, served), R, true], [pct(sacr, served), A, true], [Math.max(0, 100 - pct(loyal, served) - pct(betr, served) - pct(sacr, served)), 'var(--color-border-light)', false]] : [[100, 'var(--surface-2)', false]]),
                  served ? leg([[G, 'Stood by you', loyal], [R, 'Turned', betr], [A, 'Sacrificed', sacr], ['var(--color-border-light)', 'Indifferent', other]]) : ''
                );

                // ── Record plaques ──
                const turns = c.turnsGoverned ?? 0;
                const gv = c.governors ?? [];
                const bestG = gv.length ? gv.reduce((m, g) => (g.approval ?? 0) > (m.approval ?? 0) ? g : m, gv[0]) : null;
                const bestHolder = bestG && bestG.approval === c.bestApproval ? `${bestG.name} · ${bestG.city}` : 'At term end';
                const plaques = `
                  <div class="st-rb-sech"><span>Records</span><span>lifetime</span></div>
                  <div class="st-rb-plaques">
                    <div class="st-rb-plq green"><div class="st-rb-label">Best Approval</div><div class="st-rb-pv">${c.bestApproval ?? 0}<small>%</small></div><div class="st-rb-ps">The golden term</div><span class="st-rb-holder">${bestHolder}</span></div>
                    <div class="st-rb-plq teal"><div class="st-rb-label">Time in Office</div><div class="st-rb-pv">${turns} <small>turns</small></div><div class="st-rb-ps">${turns * 6} weeks, all cities</div><span class="st-rb-holder">${c.gamesStarted ?? 0} careers</span></div>
                    <div class="st-rb-plq"><div class="st-rb-label">Lifetime Income</div><div class="st-rb-pv">${inc}<small>M</small></div><div class="st-rb-ps">Salary, gifts, and… arrangements</div><span class="st-rb-holder">≈ ${turns ? Math.round(inc / turns) : 0}M / turn</span></div>
                    <div class="st-rb-plq red"><div class="st-rb-label">Biggest Haul</div><div class="st-rb-pv">${c.biggestHaul ?? 0}<small>M</small></div><div class="st-rb-ps">Dirty money in a single term</div><span class="st-rb-holder">Best game · ${c.biggestIncome ?? 0}M gross</span></div>
                  </div>`;

                // ── Hall of administrations ──
                const OUT = {
                  'Completed term': ['FULL TERM', G],
                  'Recalled': ['RECALLED', R],
                  'Disgraced': ['DISGRACED', R],
                  'Resigned': ['RESIGNED', A],
                };
                const hall = gv.length ? `
                  <div class="st-rb-sech"><span>Hall of Administrations</span><span>newest first</span></div>
                  <div class="st-rb-idx">
                    ${gv.map(g => {
                      const [tag, col] = OUT[g.outcome] ?? [String(g.outcome ?? '—').toUpperCase(), M];
                      const ap = Math.max(0, Math.min(100, g.approval ?? 0));
                      return `
                    <div class="st-rb-irow">
                      <span class="st-rb-dot" style="background:${col}"></span>
                      <span class="st-rb-nm">${g.name}<small>${g.city}${g.turn ? ` · ${g.turn} turns` : ''}</small></span>
                      <span class="st-rb-tag" style="color:${col};border-color:${col}">${tag}</span>
                      <span class="st-rb-ap" style="color:${col}">${ap}%</span>
                      <span class="st-rb-abar"><i style="width:${Math.max(ap, 1)}%;background:${col}"></i></span>
                    </div>`;
                    }).join('')}
                  </div>` : '';

                return `${survHTML}
                  <div class="st-rb-sech"><span>Income Integrity</span><span>all careers</span></div>
                  ${intHTML}
                  <div class="st-rb-sech"><span>The Cabinet</span><span>all careers</span></div>
                  ${loyHTML}
                  ${plaques}
                  ${hall}
                  <div class="st-rb-foot">Records Division · Office of Civic Oversight</div>`;
              })()}
            </div>

            <!-- DATA -->
            <div class="st-section" id="tab-data">
              <div class="st-s-title">SESSION DATA</div>

              <div class="st-row" style="margin-top: 0.5rem">
                <div class="st-row-label">
                  <div class="st-rl-name" style="color:#e05c5c">Reset Save Data</div>
                  <div class="st-rl-desc">Wipe saved game and return to city select. Cannot be undone.</div>
                </div>
                <div class="st-row-control">
                  <button class="st-speed-btn st-warn-btn" id="btn-reset-save">RESET SAVE</button>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div class="st-bottombar">
          <button class="st-cancel-btn" id="btn-settings-back2">CLOSE</button>
        </div>
      </div>`;
  }

  static bind(state, container, handlers, reRenderCallback) {
    // Close button (bottom bar)
    container.querySelector('#btn-settings-back2')?.addEventListener('click', () => handlers.goToMenu());

    // Tab switching
    container.querySelectorAll('[data-tab]').forEach(item => {
      item.addEventListener('click', () => {
        container.querySelectorAll('.st-nav-item').forEach(n => n.classList.remove('active'));
        container.querySelectorAll('.st-section').forEach(s => s.classList.remove('active'));
        item.classList.add('active');
        const section = container.querySelector(`#tab-${item.dataset.tab}`);
        if (section) section.classList.add('active');
      });
    });

    // Toggle: sound — persisted immediately (independent of game saves)
    container.querySelector('#toggle-sound')?.addEventListener('click', () => {
      state.settings.sound = !state.settings.sound;
      saveSettings(state.settings);
      reRenderCallback();
    });

    // Setting groups (feedSpeed, scandalFreq, language) — persisted immediately
    container.querySelectorAll('[data-setting]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.setting;
        const val = btn.dataset.value;
        state.settings[key] = val;
        if (key === 'theme') applyTheme(val);
        saveSettings(state.settings);
        reRenderCallback();
      });
    });

    // Reset save
    container.querySelector('#btn-reset-save')?.addEventListener('click', () => {
      if (confirm('Reset all saved game data? This cannot be undone.')) {
        localStorage.removeItem('governed_save');
        handlers.goToMenu();
      }
    });
  }
}
