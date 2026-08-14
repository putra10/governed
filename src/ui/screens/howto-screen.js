// src/ui/screens/howto-screen.js: HOW TO PLAY as a full page.
// Styled as an orientation dossier from the Office of Civic Oversight:
// the same paper-and-ink language as the menu, but a real, scrollable
// document instead of a cramped modal.

export class HowToScreen {
  static render() {
    return `
      <div class="screen howto-screen">
        <div class="ht-wrap">

          <div class="ht-masthead">
            <div class="ht-kick">ORIENTATION DOSSIER &middot; OFFICE OF CIVIC OVERSIGHT</div>
            <div class="ht-title">HOW TO PLAY</div>
            <div class="ht-sub">Read it now. Nobody explains anything once you're in the chair.</div>
          </div>

          <div class="ht-grid">

            <section class="ht-card">
              <div class="ht-card-kick">01 &middot; THE JOB</div>
              <p>You are governor. Survive <strong>12 turns</strong>. If approval hits 0% you're recalled. How clean your hands stay is up to you.</p>
              <p>Finish at <strong>65%+ approval</strong> for the good ending. Finish at all for an honest one. The final report remembers everything, including what happened in the back rooms.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">02 &middot; EACH TURN</div>
              <p>Every day follows a strict sequence:</p>
              <ol>
                <li><strong>The Morning Paper.</strong> Yesterday's fallout, and who's talking to the press.</li>
                <li><strong>The Dispatch.</strong> The day's problem. You have <strong>3 hours</strong> to spend: a meeting with a named player, an advisor's private read, or a back-channel move each cost one. Then decide: <strong>SAFE</strong> is expensive, <strong>BOLD</strong> is risky, <strong>CHAOS</strong> is cheap and unhinged.</li>
                <li><strong>The Black Market.</strong> Off-the-books fixers may knock. Buy, sell, or walk away.</li>
                <li><strong>Urban Unrest.</strong> A furious, broke city strikes and riots. Respond immediately.</li>
                <li><strong>Scandals.</strong> Breaking stories hit your desk. Suppress, accept, or manage them before the day ends.</li>
              </ol>
              <p>Crises hit on turns <strong>4, 8 and 12</strong>. They cannot be ignored.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">03 &middot; ADVISORS</div>
              <p>Each advisor has trust and a hidden agenda (at 80, they betray you). They argue their advice in chat with reasons, and a restless advisor's pick may be designed to hurt you, so watch the agenda bar.</p>
              <p>Trust is <strong>earned, not farmed</strong>: take the option an advisor recommends in their domain and they warm to you (overrule them and it erodes, harder each time in a row); fund their ministry when they ask; or deepen things in the back channel (with diminishing returns). <strong>Chatting and consulting are just talk</strong>: they cost nothing and grant no trust.</p>
              <p>Ignore advice and pay for it, and a smug "I told you so" lands in your messages the next morning, red badge and all.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">04 &middot; THE BACK CHANNEL</div>
              <p>In any advisor's chat: get closer (all the way to romance: loyal, useful, and one leaked photo from disaster), run a corrupt pact, launder the trail, threaten, leak dirt, or throw someone under the bus. One dirty move per turn, and <strong>every back-channel move is paid from your personal funds</strong>, never the city budget.</p>
              <p>Lovers and crime partners are <strong>needy</strong>: most turns one wants something, and their demands <strong>scale with the money you've made together</strong>. A long, fat scheme can curdle into the partner <strong>blackmailing you</strong> for half the joint haul: pay for silence, or call their bluff and watch them run to the investigators.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">05 &middot; SCANDALS &amp; SCRUTINY</div>
              <p>Suppress scandals with money, accept the hit, or manage the story with a response. Ignore one and it runs at full force tomorrow. Career-ending scandals offer only a 25% miracle, or resignation. The final report names the scandal that ended you.</p>
              <p>Every scandal and every scheme raises the press's attention: MURMURS &rarr; WATCHED &rarr; INVESTIGATED &rarr; UNDER SIEGE. High scrutiny makes everything leak faster; three turns under siege ends you. Stay clean to cool off, or address the nation, sacrifice a colleague, or pay to make files disappear.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">06 &middot; MONEY</div>
              <p>Taxes scale with approval. Deficits bleed approval every turn, and a broke, hated city riots. Contracts and emergency powers are your lifelines. The city budget is <em>public</em> money, what you govern with.</p>
              <p>You also keep an <em>off-books wallet</em>. It starts at 30% of the city's opening treasury, and a salary (4% of the city budget, at least 1M) lands on turns 3, 5, 7, 9 and 11. This wallet pays for every dirty move, and corrupt skims flow straight into it. From your sidebar you can <strong>donate</strong> personal money back to the treasury for <strong>+1% approval</strong> and a flattering front page tomorrow.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">07 &middot; CORRUPT PACTS &amp; RAIDS</div>
              <p>A pact with a trusted advisor skims money into your wallet every turn while reading as loyalty. The paper trail <em>never resets</em>, so discovery odds climb the longer it runs and the eventual scandal scales from minor to career-ending. Run <strong>several pacts at once</strong> for compounding income, and compounding risk. <strong>Launder the trail</strong> (30M) rolls the discovery clock back and cools scrutiny.</p>
              <p>Corruption has no separate meter: schemes push your <strong>SCRUTINY</strong> up like everything else. Once the press is <strong>INVESTIGATING</strong> or you're <strong>UNDER SIEGE</strong>, investigators can <strong>raid</strong>: every active pact blown open at once, half your slush seized. Launder, wind schemes down, or lie low to cool off.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">08 &middot; THE BLACK MARKET</div>
              <p>Some nights after your decision, dealers knock: bought approval, wiretaps, fixers, militia payoffs, or cash for pieces of your city. Every deal works. Every deal raises scrutiny. Every deal can go wrong at the printed odds.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">09 &middot; LEAVING OFFICE</div>
              <p>Done with this term? Open your <em>most trusted advisor's</em> chat and choose <strong>Step down from office</strong>: you resign on your own terms, any turn, no scandal required.</p>
            </section>

            <section class="ht-card">
              <div class="ht-card-kick">10 &middot; THE WORLD</div>
              <p><strong>25 cities</strong>, five difficulty tiers, from stable and well-funded to war zones where the city is on fire before you arrive. Each has its own advisors, scandals, and voice.</p>
              <p>The name you choose threads through the headlines, your advisors' greetings, the protest placards, and the history books. Prefer the dark? <strong>Settings &rarr; Display &rarr; Theme</strong> switches between light and dark, both built to stay readable in sunlight.</p>
            </section>

          </div>

          <div class="ht-foot">
            <button class="md-stamp ht-stamp" id="btn-howto-back-2">UNDERSTOOD</button>
          </div>

        </div>
      </div>`;
  }

  static bind(container, handlers) {
    container.querySelector('#btn-howto-back')?.addEventListener('click', () => handlers.goToMenu());
    container.querySelector('#btn-howto-back-2')?.addEventListener('click', () => handlers.goToMenu());
  }
}
