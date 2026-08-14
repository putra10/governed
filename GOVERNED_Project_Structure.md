# GOVERNED — Project Structure & Mechanics
## Updated: July 2026 (v4.6 — cross-game news wire via Supabase; intro cold-open + first-term tutorial; full-page HOW TO PLAY screen; advisor funding requests; donate-to-city; report dossier flavor pools (closing remarks, legacy paragraphs, record clippings); split-flap stat animation + typewriter; SCRUTINY re-tuned to 5/19/36/70; roster now 25 wired cities (crimea → sevastopol, + suva & swansea; gaza/jeddah unwired on disk); deployment migrating GitHub Pages → Vercel, base `/`)

---

## Folder Structure

```
governed/
├── index.html                  ← THE single HTML shell (#app + /src/main.js);
│                                  inline pre-paint theme script reads governed_settings
├── vite.config.js              ← root '.', base '/', publicDir:false,
│                                  outDir 'docs' (emptyOutDir), dev port 4444
├── package.json                ← scripts: dev / build / preview / test (+ test:watch)
│                                  deps: d3, topojson-client, @supabase/supabase-js,
│                                  @vercel/analytics, @vercel/speed-insights
├── .env.local                  ← Supabase/Vercel env (git-ignored; .gitignore also
│                                  ignores .vercel and .env*)
├── docs/                       ← Vite build output (DO NOT EDIT BY HAND)
├── public/geo/                 ← TopoJSON copies — NOT served (publicDir:false);
│                                  the map imports from src/data/geo/ instead
│
├── src/
│   ├── main.js                 ← App class + CITY_REGISTRY (25 cities) + window.GOVERNED;
│   │                              boots settings/theme, Vercel inject() + speed insights;
│   │                              flow: startGame → intro → beginTerm → dispatch
│   ├── src_main.js             ← ⚠ DEAD FILE (stale early main.js copy; imported by
│   │                              nothing; safe to delete)
│   │
│   ├── data/
│   │   ├── cities/             ← 27 city JSONs on disk, 25 wired in CITY_REGISTRY
│   │   │                          (gaza.json + jeddah.json exist but are UNREGISTERED;
│   │   │                          crimea.json replaced by sevastopol.json;
│   │   │                          suva.json + swansea.json are new)
│   │   ├── geo/                ← World map TopoJSON (D3 city-select map)
│   │   ├── schema.json         ← City content schema reference
│   │   └── voice-bible.md      ← Tone rules per city (for AI city generation)
│   │
│   ├── engine/                 ← Pure game logic — no DOM touches
│   │   ├── game-state.js       ← Single source of truth + serialize/deserialize;
│   │   │                          seeds personalFunds at 30% of opening budget;
│   │   │                          holds gameId + crossGameHeadlines
│   │   ├── turn-manager.js     ← Turn orchestrator + all player actions; wires
│   │   │                          cross-game news, funding requests, donations, salary
│   │   ├── cross-game-news.js  ← NEW: Supabase wire — logs noteworthy events to the
│   │   │                          shared player_events table and pulls 2–3 deduped
│   │   │                          headlines from OTHER live games into your paper.
│   │   │                          Fire-and-forget; fully try-guarded; offline-safe.
│   │   ├── advisor-system.js   ← Trust/agenda ticks, relationships, lover & partner
│   │   │                          demands, back channel, pacts, raids, recommendations,
│   │   │                          "told you so" reactions, funding requests, consults,
│   │   │                          emergency powers
│   │   ├── crisis-manager.js   ← Crisis pool/trigger (turns 4, 8, 12; turn-12 fallback)
│   │   ├── consequence-sim.js  ← Decision/crisis outcome applier (trust/agenda,
│   │   │                          unlocks, scandal rolls)
│   │   ├── scandal-system.js   ← 4-tier scandals + responses + hitZero + romance exposure
│   │   ├── heat-system.js      ← SCRUTINY: levels, sources, transitions (see thresholds!)
│   │   ├── market-system.js    ← Black market: roll/eligibility/price/buy + ~40-op
│   │   │                          effects interpreter + risk outcomes
│   │   ├── actor-system.js     ← External-actor meetings (keyword→archetype, offers)
│   │   ├── newspaper.js        ← buildNewspaper() morning paper incl. crossGame column
│   │   └── generic-problems.js ← 6 domain pools + follow-ups + {city.*} interpolation;
│   │                              city-decision cap (~35% of problem turns); carryover;
│   │                              trust<30 hides that domain's problems
│   │
│   ├── ui/
│   │   ├── renderer.js         ← Screen router; handlers delegate to window.GOVERNED;
│   │   │                          calls animateStats + Tutorial.onRender every render.
│   │   │                          Routes: menu, howto, cityselect, intro, settings,
│   │   │                          dispatch, messenger, crisis, report
│   │   ├── ui-helpers.js       ← Pure CSS-class mapping + text formatting
│   │   ├── components/
│   │   │   ├── top-bar.js            ← city/turn/approval/budget + SCRUTINY level label
│   │   │   │                            (label only, no pips; hidden while QUIET)
│   │   │   ├── public-feed.js        ← ~50-item social feed from comment_library + persona
│   │   │   ├── story-card.js         ← dispatch story headline/body
│   │   │   ├── decision-cards.js     ← SAFE/BOLD/CHAOS cards with rep/budget previews
│   │   │   ├── advisor-card.js       ← "Oversight" advisor panel (signal state, twin
│   │   │   │                            trust/agenda bars, intercept)
│   │   │   ├── crisis-banner.js      ← crisis title banner
│   │   │   ├── escalation-tracker.js ← crisis escalation bar
│   │   │   ├── trust-bar.js          ← small trust bar
│   │   │   ├── report-card.js        ← legacy-paragraph box for the report
│   │   │   └── tutorial.js           ← NEW: first-term coach-mark system (see below)
│   │   └── screens/
│   │       ├── menu-screen.js        ← "Morning Desk" menu; Take Office arms the tutorial
│   │       ├── howto-screen.js       ← NEW: full-page HOW TO PLAY dossier (10 sections);
│   │       │                            replaces the old menu modal
│   │       ├── intro-screen.js       ← NEW: cold-open assessment (typewriter; ASSUME
│   │       │                            CONTROL / SKIP → beginTerm)
│   │       ├── cityselect-screen.js  ← D3 world map, 25 pins + terminal posting board
│   │       ├── dispatch-screen.js    ← main game screen (see UI section)
│   │       ├── messenger-screen.js   ← advisor chat + back channel + Step Down
│   │       ├── crisis-screen.js      ← crisis view + advisor secret options
│   │       ├── newspaper-screen.js   ← morning-paper overlay (calm/crisis/scandal
│   │       │                            editions); imported by dispatch, not renderer
│   │       ├── settings-screen.js    ← Gameplay / Display / Audio / Stats / Data tabs
│   │       └── report-screen.js      ← endings dossier (see UI section)
│   │
│   ├── utils/
│   │   ├── random.js           ← Seeded PRNG (Mulberry32) — ALL engine RNG goes through it
│   │   ├── validators.js       ← City JSON normalization (incl. scandal tier derivation)
│   │   ├── formatters.js       ← Number/label display helpers
│   │   ├── local-storage.js    ← Save/load game (key: governed_save, version 0.1.0)
│   │   ├── settings-store.js   ← Settings persistence independent of saves (incl. theme)
│   │   ├── career-stats.js     ← Lifetime stats + Past Administrations hall (cap 12)
│   │   ├── governor.js         ← Player name → paper/advisor/protest/report text
│   │   ├── theme.js            ← Applies light/dark theme to <html data-theme>
│   │   ├── supabase.js         ← NEW: Supabase client (URL + anon publishable key
│   │   │                          hardcoded; RLS-protected); used only by cross-game-news
│   │   ├── closing-remark.js   ← NEW: picks the closing assessment (closing_remarks.json)
│   │   ├── report-content.js   ← NEW: picks legacy paragraph + record clipping
│   │   │                          (legacy_paragraphs.json / record_clippings.json);
│   │   │                          outcomeKey includes the new `asset` ending
│   │   ├── typewriter.js       ← NEW: char-by-char typing (intro, report)
│   │   └── animate.js          ← NEW: split-flap ("Solari board") stat animation;
│   │                              resetStatCache, prefersReducedMotion
│   │
│   └── styles/
│       ├── variables.css       ← Design tokens; light "Paper Ledger" :root + dark
│       │                          "Ink Slate" [data-theme="dark"]
│       ├── base.css            ← Fluid root font scale + themed scrollbars + reset
│       ├── components.css      ← All card/component styles + mobile dispatch
│       ├── screens.css         ← Screen layouts + END-OF-FILE mobile override block
│       └── animations.css      ← Keyframe animations (incl. split-flap, menu slap/stamp)
│
├── tests/                      ← Vitest suite (npm test) — 9 files, see Tests section
│
├── Hardcoded things/           ← Shared content pools — 16 JSON files
│   ├── budget_corruption.json        }  → finance
│   ├── environmental_climate.json    }  → urban_planning
│   ├── infrastructure_failure.json   }  6 generic problem
│   ├── media_scandal.json            }  categories → transport
│   ├── political_pressure.json       }  → religious_affairs / null
│   ├── public_protest.json           }  → military_liaison
│   ├── followup_problems.json  ← Hidden second-act problems (unlocked by parent options)
│   ├── contract_offers.json    ← Contract side-quest pool (90, tier-filtered)
│   ├── black_market.json       ← 60 black-market offers (6 types × 10)
│   ├── advisor_reactions.json  ← Advisor reaction lines (type-keyed; told_you_so pool)
│   ├── external_actors.json    ← Meeting archetypes (9) + offers, keyword-matched
│   ├── newspaper_templates.json← Morning paper: headlines, gossip, teasers, polls, ads
│   ├── funding_requests.json   ← NEW: advisor ministry funding cases (~80)
│   ├── closing_remarks.json    ← NEW: report closing assessments (by outcome)
│   ├── legacy_paragraphs.json  ← NEW: report "Wikipedia legacy" paragraphs
│   └── record_clippings.json   ← NEW: report record clippings (by outcome)
│
├── HOW_TO_PLAY.md              ← Player-facing manual (kept current)
├── README.md
└── GOVERNED_GDD.pdf            ← Original design document
```

---

## Architecture: Data → Engine → UI

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   DATA       │ →  │   ENGINE     │ →  │     UI       │
│  city JSON   │    │  pure logic  │    │  DOM/CSS     │
│  problem &   │    │  no DOM      │    │  read-only   │
│  market pools│    │  state only  │    │  from state  │
└──────────────┘    └──────────────┘    └──────────────┘
```

The engine never touches the DOM. UI never mutates state directly: **button click → `window.GOVERNED.method()` → engine mutates `state` → `app.render()` re-renders from scratch.** All engine randomness routes through the seeded PRNG (`utils/random.js`), so a seed-pinned game replays identically. The only network I/O in the whole engine is the optional, fire-and-forget cross-game wire (`cross-game-news.js`) — the game is fully playable offline.

---

## Engine Modules

### `game-state.js` — Single source of truth

**Core fields:** `city`, `turn`, `approval`, `budget` (public treasury), `personalFunds` (off-books wallet — 30% of opening budget as the turn-1 paycheck; salary of max(1, 4% of budget) on turns 3/5/7/9/11; every back-channel move is paid from here and corrupt skims flow in), `pendingDonationNews`, `advisors[]`, `activeCrises[]`, `resolvedCrises[]`, `flags{}`, `budgetHistory[]` (per-turn snapshots), `gameId` (per-run UUID for the cross-game wire), `crossGameHeadlines[]`. Helper `shiftPersonal(delta)` floors the wallet at 0.

**Pending-event queues (all serialized):** `pendingCrisis`, `pendingScandal`, `pendingScandalReveals[]`, `pendingHeatNotices[]`, `pendingBetrayals[]`, `pendingBribes[]`, `pendingContractOffers[]`, `pendingUnrest`, `pendingMarketOffers[]`, `pendingLoverDemand`, `pendingPartnerDemand`, `pendingFundingRequest`.

**Strict Phase Flow:** each turn enforces a blocking phase sequence: `phaseNewspaper` → `phaseProblem` → `phaseMeeting` → `phaseMarket` → `phaseRiot` → `phaseScandal`. You cannot skip or carry over the day's problem. END TURN only unlocks once all phases are cleared. `lastPresentTurn` guarantees one main generic problem per turn.

**SCRUTINY:** `heat` (points), `lastHeatGainTurn`, `siegeTurns`.

**Day structure:** `actionPoints`/`maxActionPoints` (3 "hours"/turn — meetings, consults, and back-channel moves each cost 1; refilled in `processTurn`), `pendingMeeting`, `meetingUsedTurn`, `lastMeetingResult`, `decisionMods` (`scandalHalf`, `spin` — consumed by `resolveDecision`, expire at end of turn), `pendingNewspaper`, `lastNewspaperApproval`, `pendingRecMeta` (advisorId → `{scheming}` — the honest answer behind today's recommendations).

**Black market:** `purchasedOffers[]` (once-per-game tracking), `marketEffects{}` (every active aura/shield/stream).

**Bookkeeping:** `backChannelUsedTurn`, `dirtyDeeds{skimmed, threats, leaks, exposed, marketBuys, sold}`, `endReason` (`recalled | term_complete | career_ending_scandal | resigned`), `endScandal`, `governorName`, `consecutiveDeficitTurns`.

**Per-advisor runtime fields:** `trust`, `agendaProgress`, `betrayed`, `sacrificed`, `romanceExposed`, `relationshipType`, `scorned`, `lastDemandTurn`, `emergencyPowerUsed`, `corruptPact`, `pactTurns` (cumulative — never resets), `totalSkimmed`, `pactResidual`, `threatCount`, `leakUsed`, `getCloserCount` (diminishing returns), `lastFundTurn`, `pendingReaction`, `pendingReactionMsg` (drives the unread badge).

**`deserialize()`** rebuilds the advisor roster **from the save**, not from `loadCity()`'s shuffle (regression-tested).

### `turn-manager.js` — Turn flow + player actions

**`processTurn()` sequence:**
```
0.   Auto-fire unhandled pendingScandal (full penalty)
0.5  _processHeatAndMarket():
       market offers expire · heat decay (−1 per clean turn, blocked by active pacts)
       siege clock (3 turns UNDER SIEGE = recall)
       impeachment flag → major scandal
       fixer resurface · income streams · approval drips
       pension loan due · forced unrest (arms sale)
0.6  _ensureGameId · cross-game: log yesterday's noteworthy events,
       refresh headlines from other games (fire-and-forget)
1.   tickAgendas (agenda +5*, trust −2; betray at 80)   *frozen by market FX
2.   tickRelationships (rel modifiers, romance roll, scorned, lover demands)
3.   processCorruptPacts (skim → personalFunds, +2 trust, discovery 5%+1%/turn)
       · processRaidRisk (active pacts add heat; raid at INVESTIGATED+)
       · generateFundingRequest (22%/turn, eligible advisor)
       · salary on odd turns 3/5/7/9/11 (4% of budget, min 1M → personalFunds)
4.   generateBribeOffers (agenda ≥ 60, 30%)
5.   pendingCrisis → activeCrises
6.   _checkEndConditions (approval 0 / siege / turn ≥ 12 & no crisis / 3 failed crises)
7.   turn++ · decision quota reset · action points refill ·
       unanswered visitor leaves · decisionMods expire · morning paper built
8.   Economy: passive tax → budgetHistory snapshot → budget pressure
       (slush fund, deficit pause) → tier drain (truce pause, halved drains)
9.   _rollScandalEvent (settings freq × military passive × SCRUTINY mult
       × market dampers; newsroom-bug skip; lover tip-off 35%)
10.  _rollUnrestEvent (turn ≥ 3 & budget < 0 & approval < 37; immunity/damp/boost FX)
11.  Contracts: installments (+ remainder on final) → offer roll
12.  Reactions ("I told you so" delivery) → briefings → recommendations → absence effects
13.  Crisis trigger on 4/8/12 (skip-crisis FX consumes the window)
14.  saveGame
```

**Player actions:** `resolveDecision` (applies meeting decisionMods, then halve-next-loss FX, rec trust ±, queues told-you-so when ignored advice goes badly, domain trust +5/agenda −8, then **rolls the black market**), `resolveCrisis`, `resolveUnrest`, `acceptScandal/suppressScandal/respondToScandal`, `accept/declineBribe`, contracts, `useEmergencyPower`, `backChannelAction`, `buyMarketOffer/passMarket`, `addressNation`, `resolveLoverDemand`, `resolvePartnerDemand`, `resolveFundingRequest` (fundDomain), `donateToCity(amount|'all')` (personal → budget, +1% approval, queues the donation front page), `summonActor/resolveMeeting`, `skipMeeting`, `consultAdvisor`, `dismissNewspaper`.

### `cross-game-news.js` — The wire (NEW)

Writes noteworthy events (scandals, crises, big decisions, betrayals, donations) from this run to a shared Supabase `player_events` table, keyed by the run's `gameId` UUID; fetches 2–3 deduped headlines from *other* players' live games for the morning paper's wire column (`paper.crossGame`). Not a leaderboard, not telemetry — no PII beyond the random UUID. Every call is try-guarded; failures degrade to an empty wire. Client in `utils/supabase.js` (hardcoded URL + anon publishable key; safety relies on RLS).

### `actor-system.js` — External actor meetings

The day's problem lists `external_actors`; once per turn (1 action point) the player summons one. The name is keyword-matched to one of 9 archetypes in `external_actors.json` (union, business, media, legal, religious, criminal, political, community, fixer fallback). One eligible offer is presented: ACCEPT applies effect ops (`budget/approval/heat`, `trust_domain/agenda_domain`, `scandal_shield_today` → decisionMods.scandalHalf, `spin_today` → decisionMods.spin, `reveal_scheming` → honest verdict on today's recommendation from `pendingRecMeta`, optional `risk` roll → scandal); DECLINE applies the (usually mild) decline effects. `skipMeeting()` waves the visitor off; unanswered visitors leave at end of turn.

### `newspaper.js` — The morning paper

`buildNewspaper(state)` runs in `processTurn` after turn++ and assembles a front page from yesterday: lead story (scandal > crisis > decision with authored `follow_up` text > quiet-day filler), second story (an unresolved problem aging ≥ 2 days), whisper column (romance tease > plotter > pact smell > checked-out advisor > society filler), poll box with trend vs `lastNewspaperApproval`, editor's teasers (scrutiny level, crisis window, deficit), a fake ad, and the **cross-game wire column** (headlines from other players' cities). Templates in `newspaper_templates.json`. Rendered by `newspaper-screen.js` as a dismissible overlay (calm / crisis / scandal editions) before the day begins.

### Consultations (`advisor-system.consult`)

1 action point, once per advisor per turn. If today's recommendation came from a *different* advisor, the consulted advisor verifies it: 80% accurate read on the `pendingRecMeta.scheming` flag (a trust < 40 advisor just shrugs). Otherwise they give their domain forecast (`_generateIntel` without the trust ≥ 70 gate). Consults are purely informational — no trust movement.

### `heat-system.js` — SCRUTINY

Points internal, levels public: **QUIET 0 · MURMURS 5 · WATCHED 19 · INVESTIGATED 36 · UNDER SIEGE 70** (⚠ re-tuned — older docs said 10/25/45/70). Scandal heat: minor +1, moderate +2, major +3, career +5. `addHeat()` queues level-transition notices and entry effects (audit −20M at INVESTIGATED, impeachment at SIEGE). `scandalChanceMult()`: ×1 / ×1 / ×1.25 / ×1.5 / ×2. Defuses: clean-turn decay (−1, blocked while pacts run), Address the Nation (once per term, heat ≥ 25), sacrifice (back channel), market laundry offers.

⚠ Known constant drift (see IMPROVEMENT_PLAN Phase 0): `addressNation` still gates at raw heat ≥ 25 (WATCHED begins at 19) and the black-market +25% premium at raw heat ≥ 45 (INVESTIGATED begins at 36).

### `market-system.js` — Black market

Pool: `Hardcoded things/black_market.json`, 6 types × 10 offers. **`rollOffers(domain)`** fires after the day's decision: 30% base +10% deficit +10% approval<35 (cap 50%). One offer from a random type + one *linked* offer (problem domain → dealer type: finance→sellside, urban/transport→insurance, religious→intelligence, military→influence, media→cleanup). Offers expire at next `processTurn`. Heat ≥ 45 adds a 25% price premium. **`buy()`** charges the price to **personalFunds** (sell-side negative prices pay into your pocket, with an affordability guard), applies effects (interpreter with ~40 ops: stat deltas, advisor ops, clears, timed auras, shields, income streams, the pension loan), adds heat, then rolls the risk (scandal / resurface-worse / rivalry / forced unrest). Everything lands in `state.marketEffects` and is consumed by the relevant engine hook.

### `advisor-system.js` — Advisors, back channel, funding, lover arc

**`BACK_CHANNEL_ACTIONS`** (one per turn; conditions on trust/approval/budget/agenda/heat):
get_closer (diminishing +3/+2/+1…) · keep_distance · corrupt_pact (trust ≥ 60; skims to **personal funds**; **multiple pacts allowed**) · end_pact · launder (active pact, personal ≥ 30M: −30M, pactTurns −3, scrutiny −6) · threaten (agenda ≥ 40, approval ≥ 45; backfire scales with leverage, doubles on reuse, 3rd = instant betrayal) · leak (agenda ≥ 50, personal ≥ 30M, once per advisor) · **sacrifice** (heat ≥ 20: heat −10, +2% approval, cabinet −8 trust; lover variant −12/−4%/−12). All paid spends come from `personalFunds`, never `budget`.

**Funding requests (NEW):** 22%/turn an eligible advisor (unbetrayed, no active pact, `lastFundTurn ≤ turn−3`) asks the **public budget** for a ministry project — a randomly drawn case from `funding_requests.json` (quick wins, prestige megaprojects, vanity splurges, dubious funds with scandal risk). Funding costs real money and buys trust/−agenda; declining stings. Resolved via `resolveFundingRequest(accept)` / `fundDomain`.

**Trust economy:** decays −2/turn baseline. Earned through real choices: serving the domain advisor's recommendation (+6 domain / +3 other; overruling erodes, harder on a streak), funding their ministry, get_closer (diminishing). Chat quick-replies are pure flavor; consults are informational. ≥ 60: secret crisis options. ≥ 70: real intel in briefings. ≥ 75: passives (Finance +10M/turn, Military scandal ×0.85, Urban unrest ×0.80). < 30: CHECKED OUT (domain problems hidden, passive drain).

**Lover arc:** one lover only (cheating → scorned ex, may go public at +1 severity for 2 turns; breakups same). Devoted lover (trust ≥ 70): 35% tip-off cancels a rolled scandal. Demands 40%/turn (`pendingLoverDemand`): fund −30M or pardon +1 heat; refusal cools the relationship. Exposure stance by trust: ≥ 70 penalty halved +10 trust; < 40 full penalty + rivalry.

**Partner demands:** active pact partner demands an answer 40%/turn (`pendingPartnerDemand`): `bigger_cut` (pay **max(10, 20% of total skimmed)** from personal funds /+5 trust, or refuse → trust −8) · `cold_feet` (accept → `pactPaused`: next turn no skim/no risk; refuse → trust −5) · `blackmail` (only when pactTurns ≥ 5 & totalSkimmed ≥ 80M: pay **max(20, 50% of skimmed)** for silence, or refuse → they betray you and tip Oversight, suspicion +30).

**Corruption raids (`processRaidRisk`):** no separate meter — active pacts add `+activePacts` SCRUTINY heat each turn (also blocking decay). At heat level ≥ INVESTIGATED, a raid rolls at `(idx−2)×0.12 + activePacts×0.05`; on hit, every active pact is exposed, **50% of personal funds seized**, and a career-ending scandal fires. Launder −6 heat; blackmail-refuse spikes heat.

**Recommendations are personality-driven**, not safety-driven: per-advisor weights, self-interest from `advisor_effects`, ±noise — and at agenda ≥ 60 a 50% chance of deliberate sabotage (logged `(SCHEMING)` in dev). In the messenger the rec renders as a chat bubble with the option's authored `advisor_reason`.

**Reactions ("I told you so"):** ignoring a recommendation whose alternative went worse queues `advisor.pendingReaction`; next `processTurn` delivers it as `pendingReactionMsg` — a line from `advisor_reactions.json` (type-keyed pools; currently `told_you_so`). Opening that advisor's messenger pushes it into the chat log and clears the badge.

**Bribes (they offer you):** at agenda ≥ 60, 30%/turn: cost `50 + competence_rating × 15` (≈65–200M) for −30 agenda, +15 trust, 25% leak-to-scandal. Declining +10 agenda; crossing 80 = instant betrayal.

**Pacts:** skim = max(10, 25% of tax rate)/turn, +2 trust, discovery 5% +1%/turn; exposure severity by cumulative `pactTurns` (≤2 minor / ≤5 moderate / ≤8 major / 9+ career_ending); residual 4% × 2 turns after ending.

### `scandal-system.js`

4 tiers (−5/−12/−22/−40 default; **city-authored `approval_penalty` takes precedence**). `safeTier()` guards bad JSON. `_applyScandal()` adds heat + queues a reveal popup for every *surprise* scandal with a human explanation of the source. Pending-card paths: suppress (20/40/80/150M) / accept / **manage the story** (tier responses; base penalty applies first, response shapes it; `hitZero` — if the base penalty zeroes approval, the recall fires even if the response would lift it back). Career-ending: resign or Desperate Last Stand (150M, 25% — survival still applies the penalty). `triggerRomanceExposure(name, severityBoost)` handles stance variants and the Deepfake Insurance shield.

### `crisis-manager.js` / `consequence-sim.js` / `contract-system.js` / `generic-problems.js`

Crisis windows 4/8/12 with turn-12 fallback; consequence applier (positive trust_delta counters agenda ×1.5, scandal_risk roll, crisis/decision unlocks); contracts (tier chance 0.20/0.30 + deficit bonus, cap 0.70, 2-turn cooldown, installments pay the rounding remainder on the final payment, competing offers 25%); generic problems (domain-tagged pools, `{city.*}` interpolation incl. per-option `advisor_reason`; city-authored decisions capped at ~35% of problem turns; trust < 30 hides the domain's problems).

**Follow-up problems:** entries in `followup_problems.json` carry `followup: true` and never enter the random pool. A parent option's `unlocks_decision_id` (applied by consequence-sim as flag `decision_<id>`) makes the follow-up jump the queue as the next day's problem. ⚠ Only 4 of 13 are currently reachable — see IMPROVEMENT_PLAN.

---

## UI

**`renderer.js`** — router; `handlers` object delegates everything to `window.GOVERNED`; every render also runs `animateStats()` (split-flap) and `Tutorial.onRender()`. Routes: menu, howto, cityselect, intro, settings, dispatch, messenger, crisis, report.

**Tutorial (`components/tutorial.js`)** — armed on **Take Office** via `Tutorial.armIfNewPlayer()` only when career stats are empty (gamesStarted = 0 & turnsGoverned = 0). Walks 10 coach-mark steps across cityselect + dispatch (highlight ring + docked card anchored to the first visible anchor per step). Ends at dispatch turn 3, when steps run out, or on SKIP — then never shows again. Keys: `governed_tutorial_done` / `_armed` / `_progress`.

**`dispatch-screen.js`** — main game screen. Opens under the **morning paper overlay** (`newspaper-screen.js` — calm/crisis/scandal editions; dismiss to start the day). Story column: pips, story card, black-market card (after the day's decision, when open), public feed. Decision column: HOURS pips, decision cards (select → EXECUTE confirm), REQUEST A MEETING row + meeting card + skip, Address the Nation card (heat ≥ 25, once), scandal card (with manage-the-story responses), unrest card, funding-request card, donate control, END TURN. Right: advisor cards (badges: BETRAYED / PLOTTING / OFFERING A DEAL / CHECKED OUT / GROWING RESTLESS), bribe + contract cards, crisis window, live ticker. Full-screen popup queues: heat notices → scandal reveals → betrayals.

**`messenger-screen.js`** — advisor chat: quick replies (flavor only), recommendation chat bubble (authored `advisor_reason` + pick + trust note), delivered "I told you so" messages, consult button (VERIFY TODAY'S ADVICE / ASK FOR A FORECAST — 1 hour, once per advisor per turn), emergency power, lover/partner demand boxes, BACK CHANNEL section (only actions whose triggers pass; pact status line with live risk), **Step down from office** (voluntary resignation via your most-trusted advisor).

**`report-screen.js`** — endings dossier: term complete / RECALLED / RESIGNED (scandal or voluntary) / ASSET. Samaritan-style verdict reveal (typewriter + split-flap), classification stamp, tabbed dossier, click-to-declassify redactions, scandal ledger, watchlist, per-advisor BACKROOM RELATIONS epitaphs, DIRTY HANDS / CLEAN HANDS, closing remark (`closing_remarks.json`), legacy paragraph + record clipping (`report-content.js`), and a 1080×1920 canvas **share card** with Web Share API.

**`settings-screen.js`** — tabs: Gameplay (scandal freq — wired; language placeholder), Display (feed speed — wired; theme), Audio (sound toggle — persists, no audio engine yet), Stats (CAREER lifetime + Past Administrations hall), Data (Resign Early during a game + Reset Save). All changes persist via `settings-store.js` immediately.

**`menu-screen.js`** — "Morning Desk": TAKE OFFICE (arms tutorial) / HOW TO PLAY (`goToHowTo`) / SETTINGS / CREDITS; ambient citizen feed.

**`cityselect-screen.js`** — D3 world map, 25 pins + planned-city dots, terminal-style posting board, governor-name input.

**`top-bar.js`** — city/turn/approval/budget + SCRUTINY **level label** (hidden while QUIET).

---

## Styles — important rules

- **`base.css`** — fluid root font: `clamp(14px, 100vw/60, 64px)` — whole UI (rem-based) keeps proportions at any desktop width. Tablet 150% / phone 125% fixed. Themed scrollbars globally.
- **`screens.css`** — ⚠ has a mobile media block near the TOP that loses the cascade to desktop rules below it. The authoritative mobile overrides live in the **"MOBILE STICKY FIX" block at the END of the file**. Add new mobile overrides THERE.
- **`components.css`** — desktop: `.story` scrolls, `.dec` capped with internal scroll + sticky END TURN. Mobile: `.dec` flows normally.
- **`animations.css`** — split-flap stat animation, menu slap/stamp/ink, report flap reveals. `animate.js` honors a `reduceMotion` settings flag (not yet exposed in the settings UI).

---

## City JSON Schema (key fields)

`city_id`, `tier`, `tax_rate`, `persona` (feed voice), `opening_sequence`, `advisors` (candidate pool — 10 per city, 2 per domain; roster picks one per domain up to tier count), `decisions`, `crises`, `scandals`, `comment_library`, `scandal_reactions`, `romance_exposure`, plus:

```json
"advisors": [
  {
    "id": "finance_Jane",
    "domain_id": "finance",
    "name": "Jane Doe",
    "role": "Director of Budget",
    "portrait": "📋",
    "competence_rating": 7,
    "agenda": "Maintain fiscal solvency...",
    "dialogue": { ... }
  }
],
"scandals": [
  { "id": "...", "title": "...", "description": "...",
    "approval_penalty": -14,
    "severity_tier": "moderate"   ← optional; derived from penalty if absent
  }                                  (≤−30 career, ≤−18 major, ≤−8 moderate)
],
"address_the_nation": {            ← optional; generic fallback exists
  "title": "...", "body": "...",
  "option_flavor": { "own_it": "...", "defiant": "...", "deflect": "..." }
}
```

⚠ **Two schema generations are live.** 14 cities are on the current format (5 tagged decisions, per-option `public_reaction` + `advisor_reason` + `scandal_risk`). 13 are legacy (3 decisions, untagged options — tags assigned positionally by `normalizeProblem`): beijing, caracas, frankfurt, gaza, jeddah, lagos, nyc, sf, shenzhen, singapore, tehran, tel-aviv, toronto. Validation/normalization in `utils/validators.js`; reference in `data/schema.json`.

---

## Economy Reference (constants as read from code, July 2026)

| Mechanic | Value |
|---|---|
| Income/turn | `round(taxRate × approval/100)` |
| Tier tax defaults | easy 80 / medium 60 / hard 40 / extreme 25 / war 15 (city `tax_rate` overrides; fallback 50) |
| Deficit | −3 approval/turn; −5 below −200M |
| Tier ambient drain | war −2/turn, extreme −1/turn |
| Personal funds | start 30% of opening budget; salary max(1, 4% of budget) on turns 3/5/7/9/11 |
| Pact skim | max(10, 25% of tax rate)/turn; discovery 5% +1%/turn |
| Bribe cost | 50 + competence×15 (≈65–200M) |
| Funding request | 22%/turn, paid from public budget |
| Scandal chance | low 8% / normal 20% / high 38%, × military ×0.85 × heat mult (1/1/1.25/1.5/2) |
| SCRUTINY levels | QUIET 0 · MURMURS 5 · WATCHED 19 · INVESTIGATED 36 · SIEGE 70 |
| Suppress costs | 20 / 40 / 80 / 150M by tier |
| Scandal default penalties | −5 / −12 / −22 / −40 |
| Market roll | 30% +10% deficit +10% approval<35, cap 50%; +25% price at heat ≥ 45 |
| Unrest gate | turn ≥ 3 AND budget < 0 AND approval < 37 |
| Crackdown | −18 approval, 30% scandal |
| Contracts | 20%/30% by tier, +20% deficit streak ≥ 2, cap 70%, cooldown 2, compete 25% |
| Recall | approval ≤ 0 · 3 consecutive SIEGE turns · last 3 crises each Δ < −5 while approval < 20 |
| Career miracle | 150M, 25% survival |

---

## Public API (window.GOVERNED)

```javascript
// navigation
goToMenu(), goToCitySelect(), goToSettings(), goToHowTo(), beginTerm(),
// lifecycle
startGame(cityKey, governorName),          // async → intro screen
switchCity(cityId),                        // async
nextTurn(), resignEarly(),
// decisions & crises
handleDecision(decisionId, optionIndex),
handleCrisisDecision(crisisId, optionIndex, advisorSecretId?),
openCrisis(crisisId),
// scandals
acceptScandal(), suppressScandal(), respondToScandal(responseId),
viewScandal(), dismissScandalReveal(),
// messenger & advisors
openMessenger(advisorId), backToDispatch(),
consultAdvisor(advisorId), shiftAdvisorRelationship(id, delta),
backChannelAction(advisorId, actionId),    // get_closer/keep_distance/corrupt_pact/
                                           // end_pact/launder/threaten/leak/sacrifice
useEmergencyPower(id),
// bribes & contracts
acceptBribe(id), declineBribe(id),
acceptContract(id), declineContract(id), declineAllContracts(),
// unrest, heat, market
resolveUnrest(action), dismissHeatNotice(),
buyMarketOffer(offerId), passMarket(),
addressNation(optionId),                   // own_it/defiant/deflect
// personal economy & relationships
fundDomain(accept), donateToCity(amount),  // amount or 'all'
loverDemand(accept), partnerDemand(accept),
// meetings & paper
summonActor(actorName), skipMeeting(), meetingResponse(accept),
dismissNewspaper(),
// popups
dismissBetrayal()
```

All game-over paths route through `app._endGame()` → records career stats exactly once (`career_recorded` flag).

---

## Persistence (localStorage)

| Key | Contents |
|---|---|
| `governed_save` | Full game state (versioned 0.1.0; mismatch clears). ⚠ `loadGame`/`hasSave` currently imported nowhere — no Continue button yet |
| `governed_settings` | Settings — written on every change, read at boot AND by the inline pre-paint theme script in `index.html` (`theme`, `sound`, `feedSpeed`, `scandalFreq`, `language`) |
| `governed_career_stats` | Lifetime stats + `governors[]` Past Administrations hall (cap 12) |
| `governed_tutorial_done` | Tutorial completed/skipped — permanent one-shot flag |
| `governed_tutorial_armed` | Tutorial armed for this new-player run |
| `governed_tutorial_progress` | JSON array of seen coach-mark step ids |

---

## Tests (`npm test` — Vitest, 9 files)

| File | Covers |
|---|---|
| `fixtures.js` | localStorage stub + `makeCity`/`makeAdvisor` factories |
| `game-state.test.js` | serialize/deserialize round-trip, roster restore regression, queue persistence, approval clamp |
| `turn-manager.test.js` | end conditions, scandal flows (incl. hitZero recall), bribe guards, back-channel gating, skim routing |
| `day-systems.test.js` | action points, meetings/archetypes, consults, newspaper build, follow-up queue-jumping |
| `consequence-sim.test.js` | deltas, agenda counter, betrayal threshold, scandal_risk, crisis unlocks |
| `contract-system.test.js` | installment math incl. rounding remainder, competing offers |
| `scandal-system.test.js` | authored-penalty precedence, tier fallbacks, reveal queue, responses, romance exposure |
| `content-validation.test.js` | external_actors resolvable/summonable, newspaper templates complete, follow-ups shaped & reachable |
| `meeting-sim.test.js` | full 12-turn simulation: no dead-click meetings, carryover summons, mid-turn save/load |
| `personal-economy.test.js` | 30% seed, skims, multi-pacts, donation, launder, raids, market wallet rules, funding requests |

---

## Deployment

Migrating **GitHub Pages → Vercel**: `base` is now `/`, `.vercel/` project link exists, Vercel Analytics + Speed Insights are injected in `main.js`, and `.env*`/`.vercel` are git-ignored. Build output still lands in `docs/` (`outDir`). The old GitHub Pages URL (`putra10.github.io/governed/`) no longer matches the built asset paths — finish the migration per IMPROVEMENT_PLAN Phase 4 (untrack `docs/`, CI test gate, disable Pages).

---

*Created by Kimi K2.6 — June 2026*
*Updated by Claude — July 2026 (v4.6, from a full codebase inventory)*
