import { Tutorial } from '../components/tutorial.js';

export class MenuScreen {
  static render(state) {
    // Morning Desk: the governor's desk on day zero. The ambient citizen feed
    // (#menu-feed-layer, spawned in bind) keeps cycling behind everything.
    return `
      <div class="screen menu-screen md md-open">
        <div class="menu-feed-layer" id="menu-feed-layer"></div>

        <div class="md-center">
          <div class="md-paper">
            <div class="md-ring"></div>
            <div class="md-kick">A GOVERNANCE SIMULATOR</div>
            <div class="md-mast">GOVERNED</div>
            <div class="md-tag">
              The city is a mess. Your advisors are lying.<br>
              The public is furious. <em>You're in charge now. Good luck.</em>
            </div>
            <div class="md-dl"><span>25 Cities</span><span>12 Turns</span><span>Infinite Regret</span></div>
          </div>

          <div class="md-memo">
            <div class="mt">Memo &middot; Office of Civic Oversight</div>
            <div class="mb">The previous administration has&hellip; concluded. The seat is empty, the treasury is suspicious, and the press smells blood. Your desk is ready, Governor.</div>
          </div>

          <button class="md-stamp" id="btn-play">Take Office</button>

          <div class="md-links">
            <div class="menu-link" id="btn-howto">HOW TO PLAY</div>
            <div class="menu-link" id="btn-settings">SETTINGS</div>
            <div class="menu-link" id="btn-credits">CREDITS</div>
          </div>
        </div>
      </div>`;
  }

  static bind(container, handlers) {
    container.querySelector('#btn-play')?.addEventListener('click', () => {
      // Brand-new player (empty career record): walk them through their
      // first two turns in office.
      Tutorial.armIfNewPlayer();
      const screen = container.querySelector('.menu-screen');
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        || window.GOVERNED?.state?.settings?.reduceMotion;
      if (reduce || !screen) { handlers.goToCitySelect(); return; }
      // Descend into the world: the desk pushes past the paper, then city-select
      // mounts and the map descends in.
      screen.classList.add('md-exit');
      setTimeout(() => handlers.goToCitySelect(), 460);
    });
    container.querySelector('#btn-settings')?.addEventListener('click', () => {
      handlers.goToSettings();
    });
    container.querySelector('#btn-howto')?.addEventListener('click', () => {
      handlers.goToHowTo();
    });
    container.querySelector('#btn-credits')?.addEventListener('click', () => {
      this.showCredits(container);
    });

    this._spawnFeed(container);
  }

  // -- Ambient feed ---------------------------------------------------------

  static _spawnFeed(container) {
    const COMMENTS = [
      // Citizens
      "the governor hasn't responded to a single petition this month",
      "my street flooded again. third time this year.",
      "approval at 34%? how is that even still a job?",
      "they raised taxes while my neighborhood has no water",
      "someone explain why the finance minister bought a yacht",
      "the new road project ran out of budget halfway through",
      "i waited 6 hours at the public hospital today",
      "schools are overcrowded but the budget went to stadiums",
      "my landlord raised rent 40% after the new zoning laws",
      "power cuts every night but the government buildings have generators",
      "the corruption report just disappeared from the news cycle",
      "they keep promising reforms. this is the fourth promise.",
      "the mayor's nephew got the infrastructure contract. shocking.",
      "crime is up but police funding was cut. classic.",
      "three advisors arrested this quarter. new record.",
      "foreign investors are pulling out. can you blame them?",
      "the opposition leaked the budget projections. it's bad.",
      "another scandal. another statement. nothing changes.",
      "i voted for change. i got the same suits with new names.",
      "my pension got cut to fund the emergency relief fund",
      "they built a statue instead of fixing the hospital wing",
      "the press conference lasted 45 minutes and said nothing",
      "governor's approval down 12 points overnight",
      "riot police deployed for the third week in a row",
      "the austerity measures hit the poorest neighborhoods first",
      "we didn't vote for this. none of us voted for this.",
      "the trade deal fell through. 8000 jobs gone.",
      "another emergency session. another closed door.",
      "journalists are being denied press credentials now",
      "the public transport strike enters its 9th day",
      // Media
      "BREAKING: Governor denies involvement in contractor scandal",
      "EXCLUSIVE: Leaked docs show advisor met with lobbyists 14x",
      "REPORT: City budget deficit wider than disclosed",
      "LIVE: Protests outside city hall, crowd growing",
      "UPDATE: Emergency bill fails in committee -- third attempt",
      "ANALYSIS: Approval collapse follows policy reversal",
      "SOURCES: Finance minister considering resignation",
      "DEVELOPING: Military advisor hasn't been seen in 6 days",
      "POLL: 61% believe city is heading in the wrong direction",
      "CONFIRMED: Infrastructure funds rerouted to crisis account",
      "EDITORIAL: When does incompetence become complicity?",
      "FACT CHECK: Governor's claims on crime stats are misleading",
      "OPINION: The city deserves better than managed decline",
      "INTERVIEW: Whistleblower speaks about internal corruption",
      "COLUMN: Three scandals in two weeks. We're numb now.",
      // Politicians / opposition
      "the governor has lost the confidence of his own cabinet",
      "we are calling for an independent inquiry. immediately.",
      "this administration has broken every promise it made",
      "the silence from the governor's office is damning",
      "budget numbers don't lie. the people see through this.",
      "we will not allow this city to be governed into the ground",
      "the emergency powers were meant to be temporary. it's been 8 months.",
      "a vote of no confidence is no longer off the table",
      // Street
      "this city used to work. now it doesn't.",
      "i'm moving my business out if nothing changes by Q3",
      "my kids' school got defunded. i'm not being quiet about it.",
      "nobody tells the truth anymore. not even the opposition.",
      "the advisor who got fired was the only good one",
      "every scandal they survive makes them more arrogant",
      "i don't care about politics. i care about the water pressure.",
      "the last three terms ended in disgrace. this one won't be different.",
      "they cut the arts budget but approved a military parade",
      "the housing crisis was predictable. we predicted it.",
      "all i ask is that the bins get collected once a week",
      "the governor smiled at a charity gala while we flooded",
      "the city is not broken. it is being broken on purpose.",
      "i've filed four complaints. still no response.",
      "whoever is advising the governor needs to be fired yesterday",
    ];

    const layer = container.querySelector('#menu-feed-layer');
    if (!layer) return;

    // Positions spread across screen avoiding center
    const SLOTS = [
      { top: '6%', left: '2%' },
      { top: '11%', right: '3%' },
      { top: '22%', left: '1%' },
      { top: '28%', right: '2%' },
      { top: '38%', left: '3%' },
      { top: '44%', right: '1%' },
      { top: '55%', left: '2%' },
      { top: '60%', right: '3%' },
      { top: '70%', left: '1%' },
      { top: '75%', right: '2%' },
      { top: '83%', left: '3%' },
      { top: '88%', right: '1%' },
    ];

    const COLORS = ['rgba(80,74,64,0.36)', 'rgba(74,80,70,0.35)', 'rgba(86,72,66,0.35)', 'rgba(70,72,84,0.34)', 'rgba(82,80,66,0.35)', 'rgba(68,78,78,0.34)', 'rgba(78,72,84,0.34)'];

    // Pick random comments for each slot, render, then cycle them
    const used = new Set();
    const pick = () => {
      let idx;
      do { idx = Math.floor(Math.random() * COMMENTS.length); } while (used.has(idx) && used.size < COMMENTS.length);
      used.add(idx);
      return COMMENTS[idx];
    };

    SLOTS.forEach((pos, i) => {
      const el = document.createElement('div');
      el.className = 'menu-ambient';
      el.textContent = pick();
      Object.assign(el.style, {
        position: 'absolute',
        ...pos,
        color: COLORS[i % COLORS.length],
        fontSize: '0.5rem',
        fontFamily: 'var(--font-mono)',
        letterSpacing: '.05em',
        maxWidth: '13.75rem',
        lineHeight: '1.4',
        pointerEvents: 'none',
        zIndex: '0',
        opacity: '0',
        transition: 'opacity 1.5s ease',
      });
      layer.appendChild(el);

      // Stagger fade-in
      setTimeout(() => { el.style.opacity = '1'; }, i * 300 + Math.random() * 400);

      // Cycle text every 6-10s
      const cycle = () => {
        el.style.opacity = '0';
        setTimeout(() => {
          el.textContent = COMMENTS[Math.floor(Math.random() * COMMENTS.length)];
          el.style.opacity = '1';
        }, 1500);
      };
      setInterval(cycle, 6000 + i * 800 + Math.random() * 4000);
    });
  }

  // -- Modals ---------------------------------------------------------------

  static showCredits(container) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-box">
        <div class="modal-title">CREDITS</div>
        <div class="modal-body">
          <p><strong>GOVERNED</strong>: A Governance Simulator</p>
          <p>Game Design &amp; Direction: Hunt</p>
          <p>Narrative &amp; World Design: Hunt</p>
          <p>Interface Design: Claude Opus 4.8</p>
          <p>Engine Development: Claude Sonnet 4.6, Kimi K2.6</p>
          <p>Development Assistance, AI Systems:</p>
          <ul>
            <li>Claude Opus 5, Claude Fable 5, Claude Opus 4.8, Claude Opus 4.7, Claude Sonnet 4.6 (Anthropic)</li>
            <li>Gemini 3.1 Pro, Gemini 3.5 Flash (Google)</li>
            <li>GPT-5.5 (OpenAI)</li>
            <li>DeepSeek-V3 (DeepSeek)</li>
            <li>Kimi K2.6 (Moonshot AI)</li>
            <li>Qwen 3.7 Pro, Qwen 3.6 27B (Alibaba Cloud)</li>
          </ul>
          <p>Sound Effects:</p>
          <ul>
            <li>Mixkit (Mixkit Free License): interface, typewriter, camera, coins, and city ambience</li>
            <li>Pixabay (Pixabay Content License): "newspaper flipping" by finneganmilla, "Crowd noise" by JARASNAT</li>
          </ul>
          <p>Icons based on Tabler Icons (MIT).</p>
          <p>All audio was trimmed and loudness matched for the web. Neither licence permits redistributing it as a standalone sound library.</p>
          <p>Built with Vite and vanilla JavaScript.</p>
          <p>&copy; 2026 Hunt. All rights reserved.</p>
        </div>
        <button class="modal-close" id="modal-close">CLOSE</button>
      </div>`;
    container.querySelector('.menu-screen')?.appendChild(overlay);
    container.querySelector('#modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  }
}
