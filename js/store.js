// Persistent state: progress in localStorage, imported Tofugu pack in IndexedDB.
import { CHAPTERS, KANA, WORDS } from './data.js';
import { kanaNeeded } from './romaji.js';

const KEY = 'hiragana-trainer.v1';

const DEFAULT_SETTINGS = {
  reviewCap: 25,       // max kana per daily review
  passMark: 85,        // % needed to pass a chapter quiz
  dailyGoalMin: 15,
  audioSource: 'auto', // auto (Tofugu audio when imported & online, else device voice) | device | off
  speechRate: 0.8,
  kanaFont: 'gothic',  // gothic | textbook | mincho
  unlockAll: false,
  autoPlay: true,      // play sound when a lesson card is shown
};

function fresh() {
  return {
    version: 1,
    chapters: {},  // id -> { status: 'learning'|'passed', best, cardsSeen, practiced }
    srs: {},       // kana -> { lvl, due, right, wrong, last }
    words: {},     // word -> { right, wrong }
    notes: {},     // kana -> personal mnemonic text
    days: {},      // 'YYYY-MM-DD' -> { secs, reviews, done }
    settings: { ...DEFAULT_SETTINGS },
    createdAt: new Date().toISOString(),
  };
}

export let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw);
    const f = fresh();
    return { ...f, ...s, settings: { ...f.settings, ...(s.settings || {}) } };
  } catch {
    return fresh();
  }
}

export function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
export function replaceState(s) {
  const f = fresh();
  state = { ...f, ...s, settings: { ...f.settings, ...(s.settings || {}) } };
  save();
}
export function resetProgress() { const settings = state.settings; state = fresh(); state.settings = settings; save(); }

// ---------- dates ----------
export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(dayStr, n) {
  const [y, m, d] = dayStr.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}
export function dayLog(d = today()) {
  return (state.days[d] ||= { secs: 0, reviews: 0, done: false });
}
export function addTime(secs) { dayLog().secs += secs; save(); }
export function markDone() { dayLog().done = true; save(); }

export function streak() {
  let n = 0;
  let d = today();
  if (!state.days[d]?.done) d = addDays(d, -1);
  while (state.days[d]?.done) { n++; d = addDays(d, -1); }
  return n;
}

// ---------- chapters ----------
export const chapterState = (id) => (state.chapters[id] ||= { status: 'new', best: 0, cardsSeen: 0, practiced: false });
export function isUnlocked(ch) {
  if (state.settings.unlockAll || ch.index === 0) return true;
  return chapterState(CHAPTERS[ch.index - 1].id).status === 'passed';
}
export const currentChapter = () => CHAPTERS.find((c) => chapterState(c.id).status !== 'passed') || null;

// Kana considered "learned": entered into the review system.
export const learnedKana = () => Object.keys(state.srs).filter((k) => state.srs[k].lvl > 0);
export function smallTsuLearned() { return chapterState('small-tsu').status === 'passed'; }

export function availableWords(extraKana = []) {
  const known = new Set([...learnedKana(), ...extraKana]);
  if (smallTsuLearned() || extraKana.includes('っ')) known.add('っ');
  return WORDS.filter(([w]) => kanaNeeded(w).every((k) => known.has(k)));
}

// ---------- notes ----------
export function setNote(k, text) { if (text.trim()) state.notes[k] = text; else delete state.notes[k]; save(); }

// ---------- IndexedDB: imported Tofugu pack ----------
const DB = 'hiragana-trainer';
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pack');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction('pack', mode);
    const req = fn(tx.objectStore('pack'));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
  });
}

// pack = { importedAt, entries: { kana: { sound, mnemonic, image (Blob|url string) } }, audio: { text: url } }
export let pack = null;
const imageUrls = new Map();

export async function loadPack() {
  try { pack = (await idb('readonly', (s) => s.get('tofugu'))) || null; } catch { pack = null; }
  imageUrls.forEach((u) => URL.revokeObjectURL(u));
  imageUrls.clear();
  return pack;
}
export async function savePack(p) { await idb('readwrite', (s) => s.put(p, 'tofugu')); await loadPack(); }
export async function clearPack() { await idb('readwrite', (s) => s.delete('tofugu')); await loadPack(); }

export function packEntry(k) { return pack?.entries?.[k] || null; }
export function packImage(k) {
  const img = packEntry(k)?.image;
  if (!img) return null;
  if (typeof img === 'string') return img;
  if (!imageUrls.has(k)) imageUrls.set(k, URL.createObjectURL(img));
  return imageUrls.get(k);
}
export const packAudio = (text) => pack?.audio?.[text] || null;

export function mnemonicFor(k, fallback) {
  return { tofugu: packEntry(k), mine: state.notes[k] || '', fallback };
}

export const ALL_KANA_COUNT = Object.keys(KANA).length;
