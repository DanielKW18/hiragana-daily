// Reads the learner's own saved copy of Tofugu's "Learn Hiragana" page, on-device.
// Extracts per-kana mnemonic text, the mnemonic pictures and the audio links.
// Nothing is uploaded anywhere; the result lives in this browser's IndexedDB.
import { KANA } from './data.js';
import { state, replaceState, pack, savePack } from './store.js';

const ALLOWED = { U: 'u', B: 'b', STRONG: 'b', CODE: 'b', EM: 'em', I: 'em' };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function clean(node) {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) out += esc(n.textContent);
    else if (n.nodeType === 1) {
      const inner = clean(n);
      const tag = ALLOWED[n.tagName];
      out += tag && inner.trim() ? `<${tag}>${inner}</${tag}>` : inner;
    }
  }
  return out.replace(/\s+/g, ' ');
}

const baseName = (src) => {
  const last = src.split(/[\\/]/).pop().split('?')[0];
  try { return decodeURIComponent(last); } catch { return last; }
};

async function shrink(file, maxW = 640) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxW / bmp.width);
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.85));
  } catch {
    return file;
  }
}

export async function importTofugu(htmlFile, imageFiles = [], onProgress = () => {}) {
  const text = await htmlFile.text();
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const files = new Map([...imageFiles].map((f) => [f.name.normalize('NFC'), f]));

  // Audio: every audio block names the kana/word it says.
  const audio = {};
  doc.querySelectorAll('.article-audio-sentence').forEach((div) => {
    const label = div.querySelector('.article-audio-sentence-sentence [lang="ja"], .article-audio-sentence-sentence')?.textContent.trim();
    const src = div.querySelector('source[type="audio/mpeg"]')?.getAttribute('src') || div.querySelector('audio source, audio')?.getAttribute('src');
    if (label && src && /^https?:/.test(src) && !audio[label]) audio[label] = src;
  });

  // Mnemonics: each picture "X hiragana mnemonic" is followed by a pronunciation paragraph,
  // an audio block, then the mnemonic paragraph(s).
  const entries = {};
  const imgs = [...doc.querySelectorAll('img')].filter((img) => /^\s*(\S)\s+hiragana\s+mnemonic/i.test(img.getAttribute('alt') || ''));
  let n = 0;
  for (const img of imgs) {
    const k = img.getAttribute('alt').trim()[0];
    if (!KANA[k] || entries[k]) continue;
    const start = img.closest('figure') || img.closest('p') || img;
    const sound = [];
    const mnemonic = [];
    let afterAudio = false;
    for (let el = start.nextElementSibling; el; el = el.nextElementSibling) {
      if (el.matches('figure, h1, h2, h3, h4, hr, ol, ul') || el.querySelector('img[alt*="mnemonic" i]')) break;
      if (el.classList.contains('article-audio-sentence')) { afterAudio = true; continue; }
      if (el.tagName !== 'P') continue;
      const strong = el.querySelector(':scope > strong');
      if (strong && strong.textContent.trim() === el.textContent.trim()) break; // "…Tasks" heading
      (afterAudio ? mnemonic : sound).push(clean(el).trim());
    }
    const src = img.getAttribute('src') || '';
    const file = files.get(baseName(src).normalize('NFC'));
    let image = null;
    if (file) image = await shrink(file);
    else if (/^https?:/.test(src)) image = src;
    entries[k] = {
      sound: sound.map((p) => `<p>${p}</p>`).join(''),
      mnemonic: mnemonic.map((p) => `<p>${p}</p>`).join(''),
      image,
    };
    onProgress(++n, imgs.length);
  }

  const result = { importedAt: new Date().toISOString(), entries, audio };
  const stats = {
    mnemonics: Object.values(entries).filter((e) => e.mnemonic).length,
    images: Object.values(entries).filter((e) => e.image).length,
    localImages: Object.values(entries).filter((e) => e.image instanceof Blob).length,
    audio: Object.keys(audio).length,
  };
  if (!stats.mnemonics && !stats.audio) throw new Error("Couldn't find any hiragana lessons in that file. Is it the saved “Learn Hiragana” guide page?");
  await savePack(result);
  return stats;
}

// ---------- backup / transfer between devices ----------
const blobToDataUrl = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
const dataUrlToBlob = async (u) => (await fetch(u)).blob();

export async function exportBackup(includePack) {
  const out = { app: 'hiragana-trainer', exportedAt: new Date().toISOString(), state };
  if (includePack && pack) {
    const entries = {};
    for (const [k, e] of Object.entries(pack.entries)) {
      entries[k] = { ...e, image: e.image instanceof Blob ? await blobToDataUrl(e.image) : e.image };
    }
    out.pack = { ...pack, entries };
  }
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `hiragana-${includePack ? 'backup-with-tofugu' : 'progress'}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export async function importBackup(file) {
  const data = JSON.parse(await file.text());
  if (data.app !== 'hiragana-trainer' || !data.state) throw new Error("That file isn't a backup from this app.");
  replaceState(data.state);
  if (data.pack) {
    const entries = {};
    for (const [k, e] of Object.entries(data.pack.entries || {})) {
      entries[k] = { ...e, image: typeof e.image === 'string' && e.image.startsWith('data:') ? await dataUrlToBlob(e.image) : e.image };
    }
    await savePack({ ...data.pack, entries });
  }
  return { withPack: !!data.pack };
}
