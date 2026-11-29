// Kana string -> accepted romaji. Handles combination kana, small っ and ん variants.
import { KANA } from './data.js';

const SMALL_Y = new Set(['ゃ', 'ゅ', 'ょ']);
const VOWEL_OR_Y = /^[aiueoy]/;

export function tokenize(str) {
  const tokens = [];
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const next = str[i + 1];
    if (ch === 'っ') { tokens.push({ k: 'っ', sokuon: true }); continue; }
    if (next && SMALL_Y.has(next) && KANA[ch + next]) {
      tokens.push({ k: ch + next, alts: [...KANA[ch + next].alts] });
      i++;
    } else if (KANA[ch]) {
      tokens.push({ k: ch, alts: [...KANA[ch].alts] });
    } else {
      tokens.push({ k: ch, alts: [ch] });
    }
  }
  // Small っ doubles the first consonant of the following sound.
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.sokuon) {
      const n = tokens[i + 1];
      if (!n) { out.push({ k: 'っ', alts: ['t', 'xtsu', 'ltu'] }); continue; }
      const alts = new Set();
      for (const a of n.alts) {
        if (a.startsWith('ch')) { alts.add('t' + a); alts.add('c' + a); } else alts.add(a[0] + a);
      }
      out.push({ k: 'っ' + n.k, alts: [...alts] });
      i++;
    } else out.push(t);
  }
  // ん before a vowel or y may be written n' to disambiguate.
  out.forEach((t, i) => {
    if (t.k === 'ん') {
      const n = out[i + 1];
      t.alts = ['n', 'nn'];
      if (n && n.alts.some((a) => VOWEL_OR_Y.test(a))) t.alts.push("n'");
    }
  });
  return out;
}

export const toRomaji = (str) => tokenize(str).map((t) => t.alts[0]).join('');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\']/g, '\\$&');
const cache = new Map();
export function answerRegex(str) {
  if (!cache.has(str)) {
    const body = tokenize(str).map((t) => `(?:${t.alts.map(esc).join('|')})`).join('');
    cache.set(str, new RegExp(`^${body}$`));
  }
  return cache.get(str);
}

export const normalize = (s) => s.toLowerCase().normalize('NFKC').replace(/[\s\-]/g, '').replace(/[’`]/g, "'");
export const isCorrect = (kana, input) => answerRegex(kana).test(normalize(input));

// Kana needed to read a string (for unlocking words): includes combos and a marker for small っ.
export function kanaNeeded(str) {
  const need = new Set();
  for (const t of tokenize(str)) {
    if (t.k.startsWith('っ')) { need.add('っ'); if (t.k.length > 1) need.add(t.k.slice(1)); } else need.add(t.k);
  }
  return [...need];
}
