// Tiny DOM helpers shared by all screens.
import { KANA, DEFAULT_MNEMONICS } from './data.js';
import { state, packEntry, packImage, setNote } from './store.js';
import { play } from './audio.js';
import { masteryClass, MASTERY_LABELS } from './srs.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const main = () => document.getElementById('main');

// Navigate to a screen. Quizzes/lessons render without changing the hash, so re-route
// even when we're "already" on the target hash.
export function go(hash) {
  const cur = location.hash || '#/';
  if (cur === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

export function mount(...nodes) {
  const m = main();
  m.replaceChildren(...nodes);
  window.scrollTo(0, 0);
}

export function toast(msg, ms = 2400) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}

export function modal(content, { onClose } = {}) {
  const close = () => { wrap.remove(); document.removeEventListener('keydown', esc); onClose?.(); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  const wrap = h('div', { class: 'modal-wrap', onclick: (e) => { if (e.target === wrap) close(); } },
    h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
      h('button', { class: 'modal-close icon-btn', 'aria-label': 'Close', onclick: close }, '✕'),
      content));
  document.addEventListener('keydown', esc);
  document.body.append(wrap);
  return close;
}

export function applyFont() {
  document.documentElement.dataset.kanaFont = state.settings.kanaFont;
}

export const soundBtn = (text, label = 'Play sound') =>
  h('button', { class: 'icon-btn sound-btn', 'aria-label': label, title: label, onclick: (e) => { e.stopPropagation(); play(text); } }, '🔊');

export function masteryDot(k) {
  const c = masteryClass(k);
  return h('span', { class: `dot ${c}`, title: MASTERY_LABELS[c] });
}

// The full study card for a kana: big character, romaji, sound, Tofugu picture + mnemonic, your note.
export function kanaCard(k, { compact = false } = {}) {
  const info = KANA[k];
  const entry = packEntry(k);
  const img = packImage(k);
  const noteArea = h('textarea', { class: 'note-input', rows: 2, placeholder: 'Write your own memory hook (optional)…' });
  noteArea.value = state.notes[k] || '';
  noteArea.addEventListener('change', () => setNote(k, noteArea.value));
  noteArea.addEventListener('keydown', (e) => e.stopPropagation());

  const mnemonic = entry?.mnemonic || DEFAULT_MNEMONICS[k];
  return h('div', { class: `kana-card ${compact ? 'compact' : ''}` },
    h('div', { class: 'kana-card-top' },
      h('div', { class: 'kana-big kana' }, k),
      h('div', { class: 'kana-card-meta' },
        h('div', { class: 'romaji-big' }, info.r),
        info.alts.length > 1 ? h('div', { class: 'muted small' }, `also typed: ${info.alts.slice(1).join(', ')}`) : null,
        soundBtn(k))),
    img ? h('figure', { class: 'mnemonic-img' }, h('img', { src: img, alt: `${k} mnemonic picture`, loading: 'lazy' })) : null,
    entry?.sound ? h('div', { class: 'card-sound', html: entry.sound }) : null,
    mnemonic ? h('div', { class: 'card-mnemonic' },
      h('div', { class: 'label' }, entry?.mnemonic ? 'Mnemonic (Tofugu)' : 'Memory hook'),
      h('div', { html: mnemonic })) : null,
    h('details', { class: 'note', open: !!state.notes[k] },
      h('summary', {}, 'My note'), noteArea),
  );
}

export function showKanaModal(k) { modal(kanaCard(k)); }

export function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export const sample = (arr, n) => shuffle(arr).slice(0, n);

export function progressBar(frac, label) {
  return h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': Math.round(frac * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label || 'Progress' },
    h('div', { class: 'progress-fill', style: { width: `${Math.max(0, Math.min(1, frac)) * 100}%` } }));
}
