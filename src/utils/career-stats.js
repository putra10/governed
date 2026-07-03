// src/utils/career-stats.js — Lifetime player statistics, persisted across
// games and sessions. Recorded once per game via the 'career_recorded' flag.

import { govRaw } from './governor.js';

const KEY = 'governed_career_stats';

const DEFAULTS = {
  gamesStarted: 0,
  termsCompleted: 0,
  recalled: 0,
  resigned: 0,
  bestApproval: 0,
  turnsGoverned: 0,
  totalCorruption: 0, // lifetime dirty money made (pact skim + sell-side)
  biggestHaul: 0,     // most corrupt money in a single game
  totalIncome: 0,     // lifetime gross personal income (salary + starter + skim + sell)
  biggestIncome: 0,   // most personal income in a single game
  advisorsServed: 0,     // lifetime advisors who served under the player
  advisorsLoyal: 0,      // ended the game unbetrayed, unsacrificed, trust >= 60
  advisorsBetrayed: 0,   // turned on the player
  advisorsSacrificed: 0, // thrown to the press by the player (and did not also betray)
  governors: [], // Hall of administrations: newest first, capped at 12
};

export function loadCareerStats() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

function save(stats) {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch (e) {
    console.warn('[GOVERNED] Career stats save failed:', e);
  }
}

export function recordGameStart() {
  const s = loadCareerStats();
  s.gamesStarted++;
  save(s);
}

export function recordGameEnd(state) {
  const s = loadCareerStats();
  let outcome;
  if (state.endReason === 'term_complete') {
    s.termsCompleted++;
    s.bestApproval = Math.max(s.bestApproval, state.approval);
    outcome = 'Completed term';
  } else if (state.endReason === 'career_ending_scandal') {
    s.resigned++;
    outcome = 'Disgraced';
  } else if (state.endReason === 'resigned') {
    s.resigned++;
    outcome = 'Resigned';
  } else {
    s.recalled++;
    outcome = 'Recalled';
  }
  s.turnsGoverned += state.turn;

  // Corruption ledger: skim from pacts + sell-side black-market proceeds
  const haul = (state.dirtyDeeds?.skimmed ?? 0) + (state.dirtyDeeds?.sold ?? 0);
  s.totalCorruption = (s.totalCorruption ?? 0) + haul;
  s.biggestHaul = Math.max(s.biggestHaul ?? 0, haul);

  const income = state.incomeThisGame ?? 0;
  s.totalIncome = (s.totalIncome ?? 0) + income;
  s.biggestIncome = Math.max(s.biggestIncome ?? 0, income);

  // Cabinet loyalty ledger
  const adv = state.advisors ?? [];
  s.advisorsServed = (s.advisorsServed ?? 0) + adv.length;
  s.advisorsLoyal = (s.advisorsLoyal ?? 0) + adv.filter(a => !a.betrayed && !a.sacrificed && (a.trust ?? 0) >= 60).length;
  s.advisorsBetrayed = (s.advisorsBetrayed ?? 0) + adv.filter(a => a.betrayed).length;
  s.advisorsSacrificed = (s.advisorsSacrificed ?? 0) + adv.filter(a => a.sacrificed && !a.betrayed).length;

  // Hall of administrations — newest first, capped at 12
  if (!Array.isArray(s.governors)) s.governors = [];
  s.governors.unshift({
    name: govRaw(state) || 'Acting Governor',
    city: state.city?.city_name ?? 'Unknown',
    outcome,
    approval: state.approval,
    turn: state.turn,
  });
  s.governors = s.governors.slice(0, 12);

  save(s);
}
