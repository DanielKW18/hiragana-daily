// Settings: Tofugu import, backup/transfer, preferences.
import { TOFUGU_URL } from './data.js';
import { state, save, pack, clearPack, resetProgress } from './store.js';
import { importTofugu, exportBackup, importBackup } from './importer.js';
import { play, hasDeviceVoice, deviceVoiceName } from './audio.js';
import { h, mount, toast, applyFont, go } from './ui.js';

export function settingsScreen() {
  const S = state.settings;
  const set = (k, v) => { S[k] = v; save(); };

  // ----- Tofugu import -----
  const htmlInput = h('input', { type: 'file', accept: '.html,.htm,text/html', id: 'imp-html' });
  const dirInput = h('input', { type: 'file', id: 'imp-dir', multiple: true, webkitdirectory: true });
  const imgInput = h('input', { type: 'file', id: 'imp-imgs', multiple: true, accept: 'image/*' });
  const status = h('div', { class: 'small muted', role: 'status' });
  const importBtn = h('button', { class: 'btn primary', onclick: async () => {
    const html = htmlInput.files[0];
    if (!html) return toast('Choose the saved .html page first');
    const images = [...dirInput.files, ...imgInput.files].filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f.name));
    importBtn.disabled = true;
    try {
      const st = await importTofugu(html, images, (i, n) => { status.textContent = `Importing… ${i}/${n}`; });
      status.textContent = '';
      toast(`Imported ${st.mnemonics} mnemonics, ${st.images} pictures, ${st.audio} audio clips`);
      settingsScreen();
    } catch (e) {
      status.textContent = e.message;
      importBtn.disabled = false;
    }
  } }, 'Import');

  const packInfo = pack ? (() => {
    const e = Object.values(pack.entries || {});
    return h('div', { class: 'notice ok' },
      `✓ Tofugu content on this device: ${e.filter((x) => x.mnemonic).length} mnemonics, ${e.filter((x) => x.image).length} pictures, ${Object.keys(pack.audio || {}).length} audio links. `,
      h('span', { class: 'muted small' }, `Imported ${new Date(pack.importedAt).toLocaleDateString()}.`));
  })() : null;

  const tofugu = h('div', { class: 'card' },
    h('h2', {}, 'Tofugu mnemonics & pictures'),
    packInfo,
    h('p', { class: 'small' }, 'Bring your own copy of the ', h('a', { href: TOFUGU_URL, target: '_blank', rel: 'noopener' }, 'Learn Hiragana guide'),
      ' into the lessons. It is read here in your browser and stored only on this device.'),
    h('ol', { class: 'small import-steps' },
      h('li', {}, 'In your browser, open the guide and use ', h('b', {}, 'Save page as… → "Webpage, Complete"'), '. This gives you an .html file plus a "…_files" folder.'),
      h('li', {}, h('label', { for: 'imp-html' }, h('b', {}, 'Choose the saved page (.html): ')), htmlInput),
      h('li', {}, h('label', { for: 'imp-dir' }, h('b', {}, 'Choose its "_files" folder (for the pictures): ')), dirInput,
        h('div', { class: 'muted' }, 'On a phone, use "select pictures" instead: ', imgInput)),
      h('li', {}, importBtn, ' ', status)),
    h('p', { class: 'small muted' }, 'Tip: import on your laptop, then use "Backup with Tofugu content" below to move everything to your phone in one file.'),
    pack ? h('button', { class: 'btn small ghost', onclick: async () => { if (confirm('Remove the imported Tofugu content from this device?')) { await clearPack(); settingsScreen(); } } }, 'Remove imported content') : null);

  // ----- backup -----
  const restoreInput = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: async () => {
    const f = restoreInput.files[0];
    if (!f) return;
    if (!confirm('Replace the progress on this device with the backup?')) return;
    try {
      const r = await importBackup(f);
      toast(r.withPack ? 'Progress and Tofugu content restored' : 'Progress restored');
      applyFont();
      settingsScreen();
    } catch (e) { toast(e.message, 4000); }
  } });
  const backup = h('div', { class: 'card' },
    h('h2', {}, 'Backup & move between devices'),
    h('p', { class: 'small muted' }, 'Progress is saved in this browser. To continue on another device, export here and import the file there.'),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn', onclick: () => exportBackup(false) }, 'Export progress'),
      h('button', { class: 'btn', disabled: !pack, onclick: () => exportBackup(true) }, 'Backup with Tofugu content'),
      h('button', { class: 'btn', onclick: () => restoreInput.click() }, 'Import a backup…'), restoreInput));

  // ----- preferences -----
  const num = (key, label, min, max, step = 1, suffix = '') => {
    const out = h('span', { class: 'muted' }, `${S[key]}${suffix}`);
    return h('label', { class: 'pref' }, h('span', {}, label),
      h('span', { class: 'pref-ctl' }, h('input', { type: 'range', min, max, step, value: S[key], oninput: (e) => { set(key, Number(e.target.value)); out.textContent = `${S[key]}${suffix}`; } }), out));
  };
  const select = (key, label, options, after) => h('label', { class: 'pref' }, h('span', {}, label),
    h('select', { onchange: (e) => { set(key, e.target.value); after?.(); } }, options.map(([v, l]) => h('option', { value: v, selected: S[key] === v }, l))));
  const check = (key, label) => h('label', { class: 'pref' }, h('span', {}, label),
    h('input', { type: 'checkbox', checked: S[key], onchange: (e) => set(key, e.target.checked) }));

  const voiceInfo = hasDeviceVoice() ? `Device voice: ${deviceVoiceName()}` : 'No Japanese voice found on this device. Install one in your system speech settings, or import Tofugu audio (needs internet).';

  const prefs = h('div', { class: 'card prefs' },
    h('h2', {}, 'Preferences'),
    num('dailyGoalMin', 'Daily goal', 5, 30, 5, ' min'),
    num('reviewCap', 'Max reviews per day', 10, 60, 5),
    num('passMark', 'Chapter pass mark', 60, 100, 5, '%'),
    select('audioSource', 'Audio', [['auto', 'Tofugu audio, else device voice'], ['device', 'Device voice only'], ['off', 'Off']]),
    num('speechRate', 'Device voice speed', 0.5, 1.2, 0.1),
    h('div', { class: 'pref' }, h('span', { class: 'small muted' }, voiceInfo), h('button', { class: 'btn small', onclick: () => play('あいうえお') }, '🔊 Test')),
    check('autoPlay', 'Play sound on lesson cards'),
    select('kanaFont', 'Kana font', [['gothic', 'Clean (gothic)'], ['textbook', 'Handwritten (textbook)'], ['mincho', 'Brush (mincho)']], applyFont),
    h('div', { class: 'font-preview kana' }, 'あいうえお きさふ'));

  const admin = h('div', { class: `card ${S.unlockAll ? 'admin-on' : ''}` },
    h('h2', {}, 'Admin mode'),
    h('p', { class: 'small muted' }, 'Opens every chapter, lesson, practice and quiz without passing the earlier ones, and adds "Mark as passed" / "Reset chapter" buttons on each chapter. Your progress and reviews keep working as normal.'),
    h('label', { class: 'pref' }, h('span', {}, h('b', {}, 'Admin mode')),
      h('input', { type: 'checkbox', checked: S.unlockAll, onchange: (e) => {
        set('unlockAll', e.target.checked);
        document.body.classList.toggle('admin', e.target.checked);
        toast(e.target.checked ? 'Admin mode on: all lessons unlocked' : 'Admin mode off');
        settingsScreen();
      } })));

  const danger = h('div', { class: 'card' },
    h('h2', {}, 'Reset'),
    h('button', { class: 'btn danger', onclick: () => { if (confirm('Erase all progress, streaks and notes on this device? This cannot be undone.')) { resetProgress(); toast('Progress reset'); go('#/'); } } }, 'Reset all progress'));

  const about = h('div', { class: 'card small muted' },
    h('p', {}, 'Course order and quiz style follow Tofugu\'s ', h('a', { href: TOFUGU_URL, target: '_blank', rel: 'noopener' }, 'Learn Hiragana'), ' guide and ',
      h('a', { href: 'https://kana-quiz.tofugu.com/', target: '_blank', rel: 'noopener' }, 'Kana Quiz'), '. Imported mnemonics, pictures and audio belong to Tofugu and stay on your device.'),
    h('p', {}, 'Install: on iPhone tap Share → "Add to Home Screen". On Android/Chrome/Edge use the install icon or menu → "Install app". Works offline once installed.'));

  mount(h('section', { class: 'settings' }, h('h1', {}, 'Settings'), tofugu, backup, prefs, admin, danger, about));
}
