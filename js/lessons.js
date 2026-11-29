// Chapter screens: lesson cards -> practice -> chapter quiz. Also builds review sessions.
import { CHAPTERS, KANA, WORDS, chapterById } from './data.js';
import { state, save, chapterState, isUnlocked, learnedKana, availableWords, markDone, packAudio } from './store.js';
import { enroll, dueKana, item } from './srs.js';
import { play, hasDeviceVoice } from './audio.js';
import { toRomaji, kanaNeeded } from './romaji.js';
import { makeQuestion, runQuiz, showResults } from './quiz.js';
import { h, mount, kanaCard, shuffle, sample, soundBtn, progressBar, go } from './ui.js';

const audioOK = () => state.settings.audioSource !== 'off'
  && (hasDeviceVoice() || (state.settings.audioSource === 'auto' && !!packAudio('あ') && navigator.onLine));

// ---------------- chapter overview ----------------
export function chapterScreen(id) {
  const ch = chapterById(id);
  if (!ch) return go('#/chapters');
  const cs = chapterState(ch.id);
  const unlocked = isUnlocked(ch);
  const cards = buildCards(ch);
  const learnDone = ch.test || cs.cardsSeen >= cards.length;
  const practiceDone = ch.test || cs.practiced;

  const step = (n, title, desc, done, active, onClick, btnLabel) => h('div', { class: `step ${done ? 'done' : ''} ${active ? 'active' : ''}` },
    h('div', { class: 'step-num' }, done ? '✓' : n),
    h('div', { class: 'step-body' }, h('div', { class: 'step-title' }, title), h('div', { class: 'muted small' }, desc)),
    h('button', { class: `btn ${active ? 'primary' : ''} small`, disabled: !unlocked, onclick: onClick }, btnLabel));

  const steps = ch.test
    ? [step(1, 'Test', `Pass mark ${state.settings.passMark}%${cs.best ? ` · best ${cs.best}%` : ''}`, cs.status === 'passed', unlocked && cs.status !== 'passed', () => startChapterQuiz(ch), cs.best ? 'Retake' : 'Start')]
    : [
      step(1, 'Learn', `${cards.length} cards`, learnDone, unlocked && !learnDone, () => startCards(ch), learnDone ? 'Review' : cs.cardsSeen ? 'Continue' : 'Start'),
      step(2, 'Practice', 'Low-pressure warm-up', practiceDone, unlocked && learnDone && !practiceDone, () => startPractice(ch), practiceDone ? 'Again' : 'Start'),
      step(3, 'Chapter quiz', `Pass mark ${state.settings.passMark}%${cs.best ? ` · best ${cs.best}%` : ''}`, cs.status === 'passed', unlocked && learnDone && practiceDone && cs.status !== 'passed', () => startChapterQuiz(ch), cs.best ? 'Retake' : 'Start'),
    ];

  mount(h('section', { class: 'chapter' },
    h('a', { href: '#/chapters', class: 'back-link' }, '← All chapters'),
    h('div', { class: 'chapter-head' },
      h('div', { class: 'muted small' }, `Chapter ${ch.index + 1} of ${CHAPTERS.length}`),
      h('h1', {}, ch.title),
      h('div', { class: 'chapter-jp kana' }, ch.jp)),
    !unlocked ? h('div', { class: 'notice' }, `🔒 Pass “${CHAPTERS[ch.index - 1].title}” to unlock this chapter.`) : null,
    h('div', { class: 'card', html: ch.intro }),
    h('div', { class: 'steps card' }, steps),
    ch.kana.length ? h('div', { class: 'kana-strip' }, ch.kana.map((k) => h('span', { class: 'kana' }, k))) : null,
    h('a', { class: 'ext-link', href: ch.tofugu, target: '_blank', rel: 'noopener' }, 'Read this section on Tofugu ↗'),
    state.settings.unlockAll ? adminTools(ch) : null));
}

function adminTools(ch) {
  const cs = chapterState(ch.id);
  return h('div', { class: 'card admin-tools' },
    h('div', { class: 'small' }, h('b', {}, 'Admin'), ' · status: ', cs.status, cs.best ? ` · best ${cs.best}%` : ''),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn small', disabled: cs.status === 'passed', onclick: () => {
        Object.assign(cs, { status: 'passed', cardsSeen: buildCards(ch).length, practiced: true });
        enroll(ch.kana);
        save();
        chapterScreen(ch.id);
      } }, 'Mark as passed'),
      h('button', { class: 'btn small ghost', onclick: () => {
        if (!confirm(`Reset “${ch.title}” to not started? Its kana stay in your reviews.`)) return;
        Object.assign(cs, { status: 'new', best: 0, cardsSeen: 0, practiced: false });
        save();
        chapterScreen(ch.id);
      } }, 'Reset chapter')));
}

// ---------------- lesson cards ----------------
function baseOf(k) { return k.normalize('NFD')[0]; }

function buildCards(ch) {
  const cards = [{ type: 'intro' }];
  if (ch.test) return cards;
  if (ch.smallTsu) ch.pairs.forEach((p) => cards.push({ type: 'pair', pair: p }));
  else if (ch.rowCards) ch.rows.forEach((r) => cards.push({ type: 'row', row: r }));
  else ch.kana.forEach((k) => cards.push({ type: 'kana', k }));
  return cards;
}

function renderCard(ch, card) {
  if (card.type === 'intro') {
    return h('div', { class: 'card lesson-intro' },
      h('div', { class: 'chapter-jp kana' }, ch.jp),
      h('h2', {}, ch.title),
      h('div', { html: ch.intro }),
      h('a', { class: 'ext-link', href: ch.tofugu, target: '_blank', rel: 'noopener' }, 'Read the full lesson on Tofugu ↗'));
  }
  if (card.type === 'kana') return kanaCard(card.k);
  if (card.type === 'row') {
    const ks = ch.kana.filter((k) => KANA[k].row === card.row);
    const isCombo = KANA[ks[0]].set === 'combo';
    return h('div', { class: 'card row-card' },
      h('h2', {}, isCombo ? `${ks[0][0]} + small ゃゅょ` : `${baseOf(ks[0])} row + ${ks[0].normalize('NFD')[1] === '゚' ? '゜' : '゛'}`),
      h('div', { class: 'row-grid' }, ks.map((k) => h('div', { class: 'row-item' },
        h('div', { class: 'row-from kana' }, isCombo ? `${k[0]}+${k[1]}` : baseOf(k)),
        h('div', { class: 'row-arrow' }, '↓'),
        h('div', { class: 'row-to kana' }, k),
        h('div', { class: 'row-romaji' }, KANA[k].r),
        soundBtn(k)))),
      isCombo ? h('p', { class: 'muted small' }, `Say it as one quick syllable: ${KANA[ks[0]].r}, not ${KANA[ks[0][0]].r}-ya.`) : null);
  }
  if (card.type === 'pair') {
    const [a, b] = card.pair;
    const side = (w) => h('div', { class: 'pair-side' }, h('div', { class: 'kana pair-word' }, w), h('div', { class: 'row-romaji' }, toRomaji(w)), soundBtn(w));
    return h('div', { class: 'card pair-card' }, h('h2', {}, 'Hear the pause'), h('div', { class: 'pair' }, side(a), h('div', { class: 'vs' }, 'vs'), side(b)),
      h('p', { class: 'muted small' }, 'With っ, hold the silence for one beat before the next consonant.'));
  }
  return h('div');
}

export function startCards(ch, start = 0) {
  const cards = buildCards(ch);
  const cs = chapterState(ch.id);
  if (cs.status === 'new') cs.status = 'learning';
  let i = Math.min(start, cards.length - 1);
  let keyFn;

  const show = () => {
    cs.cardsSeen = Math.max(cs.cardsSeen, i + 1);
    save();
    const card = cards[i];
    const last = i === cards.length - 1;
    const nav = h('div', { class: 'card-nav' },
      h('button', { class: 'btn', disabled: i === 0, onclick: () => { i--; show(); } }, '← Back'),
      h('div', { class: 'dots' }, cards.map((_, j) => h('span', { class: `cdot ${j === i ? 'on' : j < i ? 'seen' : ''}` }))),
      last
        ? h('button', { class: 'btn primary', onclick: done }, ch.test ? 'Start test →' : 'Practice →')
        : h('button', { class: 'btn primary', onclick: () => { i++; show(); } }, 'Next →'));
    mount(h('section', { class: 'lesson' },
      h('div', { class: 'quiz-header' },
        h('button', { class: 'icon-btn', 'aria-label': 'Close lesson', onclick: () => { cleanup(); go(`#/chapter/${ch.id}`); } }, '✕'),
        h('div', { class: 'quiz-title' }, `${ch.title} · ${i + 1}/${cards.length}`), h('span')),
      renderCard(ch, card), nav));
    if (card.type === 'kana' && state.settings.autoPlay) setTimeout(() => play(card.k), 250);
  };
  const cleanup = () => document.removeEventListener('keydown', keyFn);
  const done = () => { cleanup(); ch.test ? startChapterQuiz(ch) : startPractice(ch); };
  keyFn = (e) => {
    if (e.target.closest?.('textarea,input')) return;
    if (e.key === 'ArrowRight') { if (i < cards.length - 1) { i++; show(); } else done(); }
    if (e.key === 'ArrowLeft' && i > 0) { i--; show(); }
  };
  document.addEventListener('keydown', keyFn);
  window.addEventListener('hashchange', cleanup, { once: true });
  show();
}

// ---------------- practice (learning loop) ----------------
function optionPool(ch) { return [...new Set([...ch.kana, ...learnedKana().filter((k) => KANA[k].set === (KANA[ch.kana[0]]?.set || 'basic'))])]; }

export function startPractice(ch) {
  const pool = optionPool(ch);
  let qs = [];
  if (ch.smallTsu) {
    const words = smallTsuWords();
    qs = ch.pairs.map((p) => makeQuestion('listenWord', p[Math.round(Math.random())], p.concat(sample(words, 2)), {}))
      .concat(sample(words, 4).map((w) => makeQuestion('word', w, [], { meaning: meaning(w) })));
    if (!audioOK()) qs = qs.filter((q) => q.type !== 'listenWord');
  } else if (ch.kana.length <= 10) {
    for (const k of ch.kana) qs.push(makeQuestion('choice', k, pool), makeQuestion('reverse', k, pool));
    qs = shuffle(qs).concat(shuffle(ch.kana).map((k) => makeQuestion('type', k)));
  } else {
    qs = shuffle(ch.kana.map((k) => makeQuestion(Math.random() < 0.5 ? 'choice' : 'reverse', k, pool)));
  }
  runQuiz({
    title: `Practice · ${ch.title}`,
    questions: qs,
    gradeLearned: false,
    onExit: () => go(`#/chapter/${ch.id}`),
    onFinish: (r) => {
      chapterState(ch.id).practiced = true;
      markDone();
      showResults(r, {
        title: `Practice · ${ch.title}`,
        message: 'Warm-up done. Missed ones came back until you got them. Ready for the quiz?',
        finishActions: () => [
          { label: 'Take the chapter quiz →', primary: true, onClick: () => startChapterQuiz(ch) },
          { label: 'Practice again', onClick: () => startPractice(ch) },
          { label: 'Back to cards', onClick: () => startCards(ch, 1) },
        ],
      });
    },
  });
}

// ---------------- chapter quiz ----------------
const meaning = (w) => WORDS.find((x) => x[0] === w)?.[1] || '';
const smallTsuWords = () => {
  const all = WORDS.map((w) => w[0]).filter((w) => w.includes('っ'));
  const readable = all.filter((w) => kanaNeeded(w).every((k) => k === 'っ' || state.srs[k]?.lvl > 0));
  return readable.length >= 6 ? readable : all; // e.g. when chapters were unlocked early
};

function wordsWith(newKana, n) {
  const words = availableWords(newKana).map((w) => w[0]).filter((w) => kanaNeeded(w).some((k) => newKana.includes(k)));
  return sample(words, n);
}

function buildChapterQuiz(ch) {
  const learned = learnedKana();
  if (ch.id === 'basic-test') return shuffle(ch.kana).map((k) => makeQuestion('type', k));
  if (ch.final) {
    const all = ch.kana;
    const pool = [...all];
    const qs = sample(all, 30).map((k) => makeQuestion('type', k));
    sample(all, 8).forEach((k) => qs.push(makeQuestion(audioOK() && Math.random() < 0.5 ? 'listen' : 'reverse', k, pool)));
    sample(availableWords(['っ']).map((w) => w[0]), 10).forEach((w) => qs.push(makeQuestion('word', w, [], { meaning: meaning(w) })));
    return shuffle(qs);
  }
  if (ch.smallTsu) {
    const words = smallTsuWords();
    let qs = ch.pairs.map((p) => makeQuestion('listenWord', p[Math.round(Math.random())], p.concat(sample(words, 2))));
    if (!audioOK()) qs = [];
    return shuffle(qs.concat(sample(words, 10).map((w) => makeQuestion('word', w, [], { meaning: meaning(w) }))));
  }
  const pool = optionPool(ch);
  const qs = ch.kana.map((k) => makeQuestion('type', k));
  const second = ch.kana.length <= 10 ? ch.kana : sample(ch.kana, Math.ceil(ch.kana.length / 3));
  second.forEach((k) => qs.push(makeQuestion(audioOK() && Math.random() < 0.5 ? 'listen' : 'reverse', k, pool)));
  sample(learned.filter((k) => !ch.kana.includes(k)), 6).forEach((k) => qs.push(makeQuestion('type', k)));
  wordsWith(ch.kana, 3).forEach((w) => qs.push(makeQuestion('word', w, [], { meaning: meaning(w) })));
  return shuffle(qs);
}

export function startChapterQuiz(ch) {
  const pass = state.settings.passMark;
  runQuiz({
    title: `${ch.test ? '' : 'Quiz · '}${ch.title}`,
    questions: buildChapterQuiz(ch),
    onExit: () => go(`#/chapter/${ch.id}`),
    onFinish: (r) => {
      const cs = chapterState(ch.id);
      cs.best = Math.max(cs.best, r.score);
      r.passed = r.score >= pass;
      const nextCh = CHAPTERS[ch.index + 1];
      if (r.passed) {
        cs.status = 'passed';
        enroll(ch.kana);
      }
      save();
      markDone();
      showResults(r, {
        title: `${ch.title}`,
        message: r.passed
          ? (nextCh ? `<b>Chapter passed!</b> These kana are now in your daily reviews. Next up: <b>${nextCh.title}</b>.` : '<b>You finished the course!</b> Keep doing your daily reviews to make it stick.')
          : `You need <b>${pass}%</b> to pass. Look over the ones you missed, then try again. You've got this.`,
        finishActions: () => r.passed
          ? [nextCh ? { label: `Next: ${nextCh.title} →`, primary: true, onClick: () => go(`#/chapter/${nextCh.id}`) } : null,
            { label: 'Back to Today', primary: !nextCh, onClick: () => go('#/') }].filter(Boolean)
          : [{ label: 'Retry quiz', primary: true, onClick: () => startChapterQuiz(ch) },
            ...(ch.test ? [] : [{ label: 'Review cards', onClick: () => startCards(ch, 1) }]),
            { label: 'Back', onClick: () => go(`#/chapter/${ch.id}`) }],
      });
    },
  });
}

// ---------------- daily review ----------------
export function reviewQuestions(kanaList, { words = 4 } = {}) {
  const learned = learnedKana();
  const qs = kanaList.map((k) => {
    const lvl = item(k).lvl;
    const pool = learned.filter((x) => KANA[x].set === KANA[k].set);
    const listen = audioOK();
    let type;
    if (lvl <= 2) type = Math.random() < 0.5 ? 'choice' : 'reverse';
    else if (lvl <= 4) type = listen && Math.random() < 0.35 ? 'listen' : 'type';
    else type = listen && Math.random() < 0.2 ? 'listen' : Math.random() < 0.15 ? 'reverse' : 'type';
    return makeQuestion(type, k, pool.length >= 4 ? pool : learned);
  });
  const avail = availableWords().map((w) => w[0]);
  const weighted = avail.sort((a, b) => ((state.words[b]?.wrong || 0) - (state.words[b]?.right || 0) * 0.3) - ((state.words[a]?.wrong || 0) - (state.words[a]?.right || 0) * 0.3) + (Math.random() - 0.5) * 2);
  weighted.slice(0, words).forEach((w) => qs.push(makeQuestion('word', w, [], { meaning: meaning(w) })));
  return shuffle(qs);
}

export function startDailySession() {
  const due = dueKana().slice(0, state.settings.reviewCap);
  if (!due.length) return afterReview(null);
  runQuiz({
    title: `Daily review · ${due.length} kana`,
    questions: reviewQuestions(due),
    onExit: () => go('#/'),
    onFinish: (r) => { markDone(); afterReview(r); },
  });
}

function afterReview(r) {
  const ch = CHAPTERS.find((c) => chapterState(c.id).status !== 'passed' && isUnlocked(c));
  const nextStep = ch ? (() => {
    const cs = chapterState(ch.id);
    const cards = buildCards(ch);
    if (!ch.test && cs.cardsSeen < cards.length) return { label: `Learn: ${ch.title} →`, fn: () => startCards(ch, Math.max(0, cs.cardsSeen - 1)) };
    if (!ch.test && !cs.practiced) return { label: `Practise: ${ch.title} →`, fn: () => startPractice(ch) };
    return { label: `Quiz: ${ch.title} →`, fn: () => startChapterQuiz(ch) };
  })() : null;

  if (!r) {
    if (nextStep) return nextStep.fn();
    return go('#/practice');
  }
  showResults(r, {
    title: 'Daily review',
    message: nextStep ? `Review done. Next in today's session: <b>${ch.title}</b>.` : 'Review done. You have finished all chapters, so try some free practice or word reading.',
    finishActions: () => [
      nextStep ? { label: nextStep.label, primary: true, onClick: nextStep.fn } : { label: 'Free practice →', primary: true, onClick: () => go('#/practice') },
      { label: 'Done for today', onClick: () => go('#/') },
    ],
  });
}

export function startDrill(kanaList, title = 'Weak spots drill') {
  const learned = learnedKana();
  const qs = shuffle(kanaList.flatMap((k) => [makeQuestion('type', k), makeQuestion(Math.random() < 0.5 ? 'choice' : 'reverse', k, learned)]));
  runQuiz({ title, questions: qs, onExit: () => go('#/'), finishActions: () => [{ label: 'Back to Today', primary: true, onClick: () => go('#/') }] });
}

export { buildCards, audioOK, progressBar };
