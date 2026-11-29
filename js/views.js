// Tab screens: Today, Chapters, Practice, Chart.
import { CHAPTERS, KANA, KANA_ORDER, ROW_GROUPS, ROW_LABELS, kanaOfRow, KANA_QUIZ_URL } from './data.js';
import { state, save, chapterState, isUnlocked, learnedKana, availableWords, dayLog, streak, pack, ALL_KANA_COUNT, today } from './store.js';
import { dueKana, weakKana, masteryClass, MASTERY_LABELS, item } from './srs.js';
import { startDailySession, startDrill, buildCards, audioOK } from './lessons.js';
import { makeQuestion, runQuiz } from './quiz.js';
import { toRomaji } from './romaji.js';
import { h, mount, progressBar, showKanaModal, shuffle, sample, go } from './ui.js';


// ---------------- Today ----------------
export function todayScreen() {
  const due = dueKana();
  const dueCount = Math.min(due.length, state.settings.reviewCap);
  const ch = CHAPTERS.find((c) => chapterState(c.id).status !== 'passed' && isUnlocked(c));
  const log = dayLog();
  const mins = Math.floor(log.secs / 60);
  const goal = state.settings.dailyGoalMin;
  const learned = learnedKana().length;
  const passed = CHAPTERS.filter((c) => chapterState(c.id).status === 'passed').length;
  const weak = weakKana(6);
  const s = streak();

  let chStep = null;
  if (ch) {
    const cs = chapterState(ch.id);
    const cards = buildCards(ch);
    const what = ch.test ? 'Test' : cs.cardsSeen < cards.length ? (cs.cardsSeen ? 'Continue learning' : 'Learn') : !cs.practiced ? 'Practise' : 'Quiz';
    chStep = { what, ch };
  }

  const started = log.secs > 20 || log.done;
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  mount(h('section', { class: 'today' },
    h('div', { class: 'today-head' },
      h('div', {}, h('div', { class: 'muted small' }, dateStr), h('h1', {}, h('span', { class: 'kana' }, '今日'), ' Today')),
      h('div', { class: 'stats' },
        h('div', { class: 'stat', title: 'Day streak' }, h('b', {}, `${s}`), h('span', {}, s === 1 ? 'day streak' : 'day streak')),
        h('div', { class: 'stat', title: 'Minutes today' }, h('b', {}, `${mins}/${goal}`), h('span', {}, 'min today')))),
    progressBar(Math.min(1, mins / goal), 'Daily goal'),

    h('div', { class: 'card session' },
      h('h2', {}, log.done && !dueCount ? "Today's session ✓" : "Today's session"),
      h('ol', { class: 'session-steps' },
        h('li', { class: dueCount ? '' : 'done' },
          h('b', {}, 'Review'), ' · ',
          dueCount ? `${dueCount} kana due` + (due.length > dueCount ? ` (${due.length - dueCount} more tomorrow)` : '') : learned ? 'nothing due, nice!' : 'starts after your first chapter'),
        h('li', {},
          h('b', {}, 'Learn'), ' · ',
          chStep ? h('span', {}, `${chStep.what}: `, h('a', { href: `#/chapter/${ch.id}` }, `Ch. ${ch.index + 1} ${ch.title}`), ' ', h('span', { class: 'kana' }, ch.jp)) : 'all chapters complete 🎉')),
      h('button', { class: 'btn primary big', onclick: startDailySession }, started ? 'Continue session →' : 'Start today\'s session →'),
      h('div', { class: 'muted small center' }, 'About 10–20 minutes: review first, then new material.')),

    weak.length ? h('div', { class: 'card' },
      h('h3', {}, 'Weak spots'),
      h('div', { class: 'chips' }, weak.map((k) => h('button', { class: `chip kana ${masteryClass(k)}`, onclick: () => showKanaModal(k) }, k))),
      h('button', { class: 'btn small', onclick: () => startDrill(weak) }, 'Drill these')) : null,

    h('div', { class: 'card overview' },
      h('div', { class: 'ov' }, h('b', {}, `${learned}`), h('span', { class: 'muted' }, ` / ${ALL_KANA_COUNT} kana learned`)),
      progressBar(learned / ALL_KANA_COUNT, 'Kana learned'),
      h('div', { class: 'ov' }, h('b', {}, `${passed}`), h('span', { class: 'muted' }, ` / ${CHAPTERS.length} chapters passed`)),
      progressBar(passed / CHAPTERS.length, 'Chapters passed'),
      h('div', { class: 'ov muted small' }, `${availableWords().length} words you can read`)),

    !pack ? h('a', { class: 'card tip', href: '#/settings' },
      h('b', {}, 'Tip: bring in your Tofugu mnemonics'),
      h('div', { class: 'small muted' }, 'Import your saved copy of the Tofugu guide to see their pictures and mnemonics in every lesson.')) : null,
    weekStrip()));
}

function weekStrip() {
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = today(d);
    const log = state.days[key];
    days.push(h('div', { class: `wday ${log?.done ? 'done' : ''} ${i === 0 ? 'now' : ''}`, title: `${key}${log ? ` · ${Math.round(log.secs / 60)} min` : ''}` },
      d.toLocaleDateString(undefined, { weekday: 'narrow' })));
  }
  return h('div', { class: 'card' }, h('h3', {}, 'Last 2 weeks'), h('div', { class: 'week' }, days));
}

// ---------------- Chapters ----------------
export function chaptersScreen() {
  mount(h('section', {},
    h('h1', {}, 'Chapters'),
    h('p', { class: 'muted' }, 'Follows Tofugu\'s Learn Hiragana guide. Each chapter ends with a quiz that unlocks the next.'),
    h('div', { class: 'chapter-list' }, CHAPTERS.map((ch) => {
      const cs = chapterState(ch.id);
      const unlocked = isUnlocked(ch);
      const status = cs.status === 'passed' ? 'passed' : !unlocked ? 'locked' : cs.status === 'new' ? 'available' : 'learning';
      const icon = { passed: '✓', locked: '🔒', available: '', learning: '…' }[status];
      return h('a', { class: `chapter-row ${status} ${ch.test ? 'test' : ''}`, href: `#/chapter/${ch.id}` },
        h('div', { class: 'ch-num' }, icon || ch.index + 1),
        h('div', { class: 'ch-body' },
          h('div', { class: 'ch-title' }, ch.title),
          h('div', { class: 'muted small' }, cs.best ? `Best ${cs.best}%` : ch.test ? 'Test' : `${ch.kana.length || ch.pairs?.length || 0} ${ch.kana.length ? 'kana' : 'pairs'}`)),
        h('div', { class: 'ch-jp kana' }, ch.jp));
    }))));
}

// ---------------- Practice (kana-quiz style) ----------------
const practiceSel = { rows: null, mode: 'mixed' };

export function practiceScreen() {
  const learned = new Set(learnedKana());
  const rowLearned = (r) => kanaOfRow(r).some((k) => learned.has(k));
  if (!practiceSel.rows) practiceSel.rows = new Set(ROW_GROUPS.flatMap((g) => g.rows).filter(rowLearned));
  const sel = practiceSel.rows;

  const countEl = h('span');
  const startBtn = h('button', { class: 'btn primary big', onclick: () => startFreePractice() }, 'Start');
  const refresh = () => {
    const n = [...sel].flatMap(kanaOfRow).length;
    const wordsMode = practiceSel.mode === 'words';
    countEl.textContent = wordsMode ? `${availableWords().length} words available` : `${n} kana selected`;
    startBtn.disabled = wordsMode ? availableWords().length < 4 : n < 2;
  };

  const rowBtn = (r) => {
    const b = h('button', { class: `row-toggle ${sel.has(r) ? 'on' : ''} ${rowLearned(r) ? '' : 'unlearned'}`, 'aria-pressed': sel.has(r) ? 'true' : 'false', onclick: () => {
      sel.has(r) ? sel.delete(r) : sel.add(r);
      b.classList.toggle('on', sel.has(r)); b.setAttribute('aria-pressed', sel.has(r)); refresh();
    } }, h('span', { class: 'kana' }, kanaOfRow(r).join('')), h('small', {}, ROW_LABELS[r].split(' ').slice(1).join(' ')));
    return b;
  };

  const modes = [['mixed', 'Mixed'], ['type', 'Type romaji'], ['choice', 'Multiple choice'], ['reverse', 'Pick the kana'], ['listen', 'Listen & pick'], ['words', 'Read words']];
  const modeBtns = modes.map(([m, label]) => h('button', { class: `seg ${practiceSel.mode === m ? 'on' : ''}`, disabled: m === 'listen' && !audioOK(), onclick: () => {
    practiceSel.mode = m; modeBtns.forEach((b) => b.classList.toggle('on', b.dataset.m === m)); refresh();
  }, 'data-m': m }, label));

  mount(h('section', { class: 'practice' },
    h('h1', {}, 'Free practice'),
    h('p', { class: 'muted' }, 'Pick any rows and a quiz style, then go for as long as you like. Kana you have already learned still count towards your reviews.'),
    h('div', { class: 'card' },
      h('h3', {}, 'Quiz style'),
      h('div', { class: 'segs' }, modeBtns)),
    h('div', { class: 'card' },
      h('div', { class: 'row-head' }, h('h3', {}, 'Rows'),
        h('div', {},
          h('button', { class: 'btn small ghost', onclick: () => { practiceSel.rows = new Set(ROW_GROUPS.flatMap((g) => g.rows).filter(rowLearned)); practiceScreen(); } }, 'Learned'),
          h('button', { class: 'btn small ghost', onclick: () => { practiceSel.rows = new Set(ROW_GROUPS.flatMap((g) => g.rows)); practiceScreen(); } }, 'All'),
          h('button', { class: 'btn small ghost', onclick: () => { practiceSel.rows = new Set(); practiceScreen(); } }, 'None'))),
      ROW_GROUPS.map((g) => h('div', { class: 'row-group' }, h('div', { class: 'muted small' }, g.title), h('div', { class: 'row-toggles' }, g.rows.map(rowBtn))))),
    h('div', { class: 'sticky-start' }, countEl, startBtn),
    h('p', { class: 'muted small center' }, 'Want the original? ', h('a', { href: KANA_QUIZ_URL, target: '_blank', rel: 'noopener' }, 'Tofugu Kana Quiz ↗'))));
  refresh();
}

function startFreePractice() {
  const mode = practiceSel.mode;
  const pool = [...practiceSel.rows].flatMap(kanaOfRow);
  const recent = [];
  const words = availableWords();

  const weightOf = (k) => {
    const it = state.srs[k];
    if (!it || !it.lvl) return 3;
    return 1 + (8 - it.lvl) * 0.35 + it.wrong / (it.right + it.wrong + 1) * 3;
  };
  const pickKana = () => {
    const cands = pool.filter((k) => !recent.includes(k));
    const list = cands.length ? cands : pool;
    const total = list.reduce((a, k) => a + weightOf(k), 0);
    let r = Math.random() * total;
    for (const k of list) { r -= weightOf(k); if (r <= 0) return k; }
    return list[list.length - 1];
  };
  const next = () => {
    if (mode === 'words') {
      const [w, m] = sample(words.filter(([x]) => !recent.includes(x)), 1)[0] || sample(words, 1)[0];
      recent.push(w); if (recent.length > Math.min(8, words.length - 1)) recent.shift();
      return makeQuestion('word', w, [], { meaning: m });
    }
    const k = pickKana();
    recent.push(k); if (recent.length > Math.min(3, pool.length - 1)) recent.shift();
    let type = mode;
    if (mode === 'mixed') {
      const opts = ['type', 'type', 'choice', 'reverse'];
      if (audioOK()) opts.push('listen');
      type = opts[Math.floor(Math.random() * opts.length)];
    }
    return makeQuestion(type, k, pool.length >= 4 ? pool : KANA_ORDER.filter((x) => KANA[x].set === KANA[k].set));
  };
  runQuiz({
    title: mode === 'words' ? 'Word reading' : 'Free practice',
    endless: next,
    onExit: () => go('#/practice'),
    finishActions: () => [
      { label: 'Again', primary: true, onClick: () => startFreePractice() },
      { label: 'Back', onClick: () => go('#/practice') },
    ],
  });
}

// ---------------- Chart ----------------
export function chartScreen() {
  const vowels = ['a', 'i', 'u', 'e', 'o'];
  const cell = (k) => k
    ? h('button', { class: `cell ${masteryClass(k)}`, onclick: () => showKanaModal(k), title: MASTERY_LABELS[masteryClass(k)] },
      h('span', { class: 'kana' }, k), h('small', {}, KANA[k].r))
    : h('div', { class: 'cell empty' });

  const gridRow = (r) => {
    const ks = kanaOfRow(r);
    if (r === 'y') return [ks[0], null, ks[1], null, ks[2]];
    if (r === 'w') return [ks[0], null, null, null, ks[1]];
    return vowels.map((v, i) => ks[i] || null);
  };
  const table = (rows, cols = 5) => h('div', { class: `chart-grid cols-${cols}` }, rows.flatMap((r) => (cols === 5 ? gridRow(r) : kanaOfRow(r)).map(cell)));

  const legend = h('div', { class: 'legend' }, Object.entries(MASTERY_LABELS).map(([c, l]) => h('span', {}, h('span', { class: `dot ${c}` }), l)));

  mount(h('section', { class: 'chart' },
    h('h1', {}, 'Hiragana chart'),
    h('p', { class: 'muted' }, 'Tap any kana to see its card. Colours show how well you know each one.'),
    legend,
    h('h3', {}, 'Basic'), table(['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w']),
    h('div', { class: 'chart-grid cols-5' }, cell(null), cell(null), cell(null), cell(null), cell('ん')),
    h('h3', {}, 'Dakuten ゛ & Han-dakuten ゜'), table(['g', 'z', 'd', 'b', 'p']),
    h('h3', {}, 'Combination'), table(['ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'dy', 'by', 'py'], 3)));
}
