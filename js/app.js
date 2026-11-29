// Entry point: routing, navigation, startup.
import { loadPack, state } from './store.js';
import { applyFont } from './ui.js';
import { clearKeys } from './quiz.js';
import { todayScreen, chaptersScreen, practiceScreen, chartScreen } from './views.js';
import { chapterScreen } from './lessons.js';
import { settingsScreen } from './settings.js';

const routes = [
  [/^#?\/?$/, () => todayScreen(), 'today'],
  [/^#\/chapters$/, () => chaptersScreen(), 'chapters'],
  [/^#\/chapter\/([\w-]+)$/, (m) => chapterScreen(m[1]), 'chapters'],
  [/^#\/practice$/, () => practiceScreen(), 'practice'],
  [/^#\/chart$/, () => chartScreen(), 'chart'],
  [/^#\/settings$/, () => settingsScreen(), 'settings'],
];

function route() {
  clearKeys();
  window.speechSynthesis?.cancel();
  document.querySelectorAll('.modal-wrap').forEach((m) => m.remove());
  const hash = location.hash || '#/';
  for (const [re, fn, tab] of routes) {
    const m = hash.match(re);
    if (m) {
      document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tab));
      fn(m);
      return;
    }
  }
  location.hash = '#/';
}

async function start() {
  applyFont();
  document.body.classList.toggle('admin', !!state.settings.unlockAll);
  await loadPack();
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  navigator.storage?.persist?.().catch(() => {});
}

start();
