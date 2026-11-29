// Simple Leitner-style spaced repetition. Level 0 = not yet learned, 1..8 = learned.
import { state, save, today, addDays } from './store.js';
import { KANA_ORDER } from './data.js';

export const INTERVALS = [0, 1, 2, 4, 7, 14, 30, 60, 120]; // days until next review, by level
export const MAX_LVL = INTERVALS.length - 1;

export function item(k) { return (state.srs[k] ||= { lvl: 0, due: today(), right: 0, wrong: 0, last: null }); }

// Called once per kana per session with its first-try result.
export function grade(k, correct) {
  const it = item(k);
  const t = today();
  if (correct) {
    it.right++;
    // Extra practice before an item is due shouldn't skip it ahead in the schedule.
    if (it.lvl > 0 && it.due > t) { it.last = t; save(); return; }
    it.lvl = Math.min(MAX_LVL, Math.max(1, it.lvl + 1));
    it.due = addDays(t, INTERVALS[it.lvl]);
  } else {
    it.wrong++;
    it.lvl = Math.max(1, it.lvl - 2);
    it.due = addDays(t, 1);
  }
  it.last = t;
  save();
}

// Put newly learned kana into the review system (after passing a chapter quiz).
export function enroll(kanaList) {
  const t = today();
  for (const k of kanaList) {
    const it = item(k);
    if (it.lvl === 0) { it.lvl = 1; it.due = addDays(t, 1); }
  }
  save();
}

export function dueKana() {
  const t = today();
  return KANA_ORDER.filter((k) => state.srs[k]?.lvl > 0 && state.srs[k].due <= t)
    .sort((a, b) => (state.srs[a].due < state.srs[b].due ? -1 : state.srs[a].due > state.srs[b].due ? 1 : state.srs[a].lvl - state.srs[b].lvl));
}

export function weakKana(n = 6) {
  return KANA_ORDER.filter((k) => state.srs[k]?.lvl > 0 && state.srs[k].wrong > 0)
    .map((k) => {
      const it = state.srs[k];
      return { k, score: (it.wrong + 1) / (it.right + it.wrong + 2) + (MAX_LVL - it.lvl) * 0.02 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.k);
}

export function masteryClass(k) {
  const lvl = state.srs[k]?.lvl || 0;
  if (lvl === 0) return 'm0';
  if (lvl <= 2) return 'm1';
  if (lvl <= 4) return 'm2';
  if (lvl <= 6) return 'm3';
  return 'm4';
}
export const MASTERY_LABELS = { m0: 'Not learned', m1: 'Learning', m2: 'Familiar', m3: 'Strong', m4: 'Mastered' };
