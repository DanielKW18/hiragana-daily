// Quiz engine: question generation + the interactive quiz screen.
import { KANA, LOOKALIKES, DEFAULT_MNEMONICS } from './data.js';
import { isCorrect, toRomaji, normalize, answerRegex } from './romaji.js';
import { state, save, addTime, packEntry, packImage } from './store.js';
import { grade } from './srs.js';
import { play } from './audio.js';
import { h, mount, shuffle, progressBar, showKanaModal } from './ui.js';

// ---------- question generation ----------
const vowelOf = (k) => KANA[k].r.slice(-1);

function similarKana(k, pool) {
  const info = KANA[k];
  const look = LOOKALIKES.filter((g) => g.includes(k)).flat().filter((x) => x !== k && KANA[x]);
  const sameSet = Object.keys(KANA).filter((x) => x !== k && KANA[x].set === info.set);
  const related = sameSet.filter((x) => KANA[x].row === info.row || vowelOf(x) === vowelOf(k));
  const poolSet = new Set(pool);
  const ordered = [
    ...shuffle(look.filter((x) => poolSet.has(x))).slice(0, 2),
    ...shuffle(look).slice(0, 1),
    ...shuffle(pool.filter((x) => x !== k)),
    ...shuffle(related),
    ...shuffle(sameSet),
  ];
  return [...new Set(ordered)];
}

function pickOptions(k, pool, by) {
  const correct = by(k);
  const seen = new Set([KANA[k].r]);
  const opts = [];
  for (const c of similarKana(k, pool)) {
    if (opts.length >= 3) break;
    if (seen.has(KANA[c].r)) continue; // avoid two options with the same reading (e.g. じ/ぢ)
    seen.add(KANA[c].r);
    opts.push(by(c));
  }
  const all = shuffle([correct, ...opts]);
  return { options: all, answer: all.indexOf(correct) };
}

function wordOptions(word, pool) {
  const others = shuffle(pool.filter((w) => w !== word));
  const close = others.filter((w) => Math.abs(w.length - word.length) <= 1);
  const opts = [...new Set([...close, ...others])].slice(0, 3);
  const all = shuffle([word, ...opts]);
  return { options: all, answer: all.indexOf(word) };
}

// type: 'type' | 'choice' | 'reverse' | 'listen' | 'word' | 'listenWord'
export function makeQuestion(type, target, pool = [], extra = {}) {
  const q = { type, target, ...extra };
  if (type === 'choice') Object.assign(q, pickOptions(target, pool, (k) => KANA[k].r));
  if (type === 'reverse' || type === 'listen') Object.assign(q, pickOptions(target, pool, (k) => k));
  if (type === 'listenWord') Object.assign(q, wordOptions(target, pool));
  q.kana = KANA[target] ? target : null; // single kana questions feed the review schedule
  return q;
}

// ---------- quiz screen ----------
let keyHandler = null;
export function clearKeys() { if (keyHandler) document.removeEventListener('keydown', keyHandler); keyHandler = null; }
function setKeys(fn) { clearKeys(); keyHandler = fn; document.addEventListener('keydown', fn); }

/**
 * opts: {
 *   title, questions, endless (fn returning next question) ,
 *   retryWrong (re-queue missed questions, default true), gradeLearned (update SRS, default true),
 *   onFinish(result) -> called with results; should render the next screen (default: results screen with finishActions)
 *   finishActions(result) -> [{label, onClick, primary}], onExit()
 * }
 */
export function runQuiz(opts) {
  const { title, endless, retryWrong = true, gradeLearned = true } = opts;
  const queue = endless ? [endless()] : [...opts.questions].filter(Boolean);
  if (!queue.length || !queue[0]) {
    mount(h('section', { class: 'card center' }, h('p', {}, 'Nothing to quiz yet. Learn a few more kana first.'),
      h('button', { class: 'btn', onclick: () => opts.onExit?.() }, 'Back')));
    return;
  }
  const baseCount = queue.length;
  let i = 0;
  let firstTries = 0;
  let firstCorrect = 0;
  const firstResult = new Map(); // target -> bool (first attempt in this session)
  const missed = new Set();
  const graded = new Set();
  let last = Date.now();
  let locked = false;

  const tick = () => { const now = Date.now(); addTime(Math.min(30, (now - last) / 1000)); last = now; };

  const scoreEl = h('span', { class: 'quiz-score' });
  const barWrap = h('div', { class: 'quiz-bar' });
  const stage = h('div', { class: 'quiz-stage' });
  const header = h('div', { class: 'quiz-header' },
    h('button', { class: 'icon-btn', 'aria-label': 'Leave quiz', title: 'Leave', onclick: () => { clearKeys(); window.speechSynthesis?.cancel(); opts.onExit?.(); } }, '✕'),
    h('div', { class: 'quiz-title' }, title),
    endless ? h('button', { class: 'btn small', onclick: () => finish() }, 'Finish') : scoreEl);
  mount(h('section', { class: 'quiz' }, header, barWrap, stage));

  function updateTop() {
    if (endless) {
      barWrap.replaceChildren(h('div', { class: 'muted small center' }, `${firstCorrect} / ${firstTries} correct`));
    } else {
      const done = Math.min(i, queue.length);
      barWrap.replaceChildren(progressBar(done / queue.length, 'Quiz progress'));
      scoreEl.textContent = `${done}/${queue.length}`;
    }
  }

  function record(q, correct) {
    const key = q.type + ':' + q.target;
    if (!q.retry && !firstResult.has(key)) {
      firstResult.set(key, correct);
      firstTries++;
      if (correct) firstCorrect++;
    }
    if (!correct) missed.add(q.target);
    if (q.kana && gradeLearned && !graded.has(q.kana) && state.srs[q.kana]?.lvl > 0) {
      graded.add(q.kana);
      grade(q.kana, correct);
    }
    if (!q.kana && q.target && /word/i.test(q.type)) {
      const w = (state.words[q.target] ||= { right: 0, wrong: 0 });
      correct ? w.right++ : w.wrong++;
      save();
    }
    if (q.onAnswer) q.onAnswer(correct);
    tick();
  }

  function next() {
    if (!locked) return; // guards against double-advance (Enter + click)
    locked = false;
    i++;
    if (endless) queue.push(endless());
    if (i >= queue.length) return finish();
    show();
  }

  function answered(q, correct, given) {
    if (locked) return;
    locked = true;
    record(q, correct);
    if (!correct && retryWrong && !endless) {
      const pos = Math.min(queue.length, i + 3 + Math.floor(Math.random() * 3));
      queue.splice(pos, 0, { ...q, retry: true, ...(q.options ? reshuffle(q) : {}) });
    }
    if (correct) {
      stage.classList.add('flash-ok');
      const isWord = !q.kana;
      if (isWord && q.meaning) stage.querySelector('.q-feedback')?.replaceChildren(h('div', { class: 'ok-text' }, `✓ ${toRomaji(q.target)} = ${q.meaning}`));
      setTimeout(() => { stage.classList.remove('flash-ok'); next(); }, isWord ? 1100 : q.type === 'type' ? 350 : 550);
    } else {
      showWrong(q, given);
    }
  }

  function reshuffle(q) {
    const correct = q.options[q.answer];
    const options = shuffle(q.options);
    return { options, answer: options.indexOf(correct) };
  }

  function showWrong(q, given) {
    const fb = stage.querySelector('.q-feedback');
    const target = q.target;
    const isKana = !!KANA[target];
    const entry = isKana ? packEntry(target) : null;
    const img = isKana ? packImage(target) : null;
    const answerText = isKana ? KANA[target].alts.join(' / ') : toRomaji(target);
    const cont = h('button', { class: 'btn primary', onclick: () => next() }, 'Continue ⏎');
    fb.replaceChildren(h('div', { class: 'wrong-panel' },
      h('div', { class: 'wrong-head' },
        h('span', { class: 'kana wrong-kana' }, target),
        h('span', {}, ' = ', h('b', {}, answerText)),
        q.meaning ? h('span', { class: 'muted' }, ` (${q.meaning})`) : null,
        given ? h('span', { class: 'given' }, `you: ${given}`) : null),
      img ? h('img', { class: 'wrong-img', src: img, alt: '' }) : null,
      isKana ? h('div', { class: 'small', html: entry?.mnemonic || DEFAULT_MNEMONICS[target] || '' }) : null,
      cont));
    play(target);
    setTimeout(() => { cont.focus({ preventScroll: true }); cont.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
  }

  function show() {
    updateTop();
    const q = queue[i];
    const fb = h('div', { class: 'q-feedback' });
    let promptEl;
    let answerEl;

    if (q.type === 'type' || q.type === 'word') {
      promptEl = h('div', { class: `prompt kana ${q.target.length > 3 ? 'long' : ''}` }, q.target);
      const input = h('input', {
        class: 'answer-input', type: 'text', inputmode: 'latin', autocomplete: 'off', autocapitalize: 'off',
        autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: 'type the romaji', 'aria-label': 'Romaji answer',
      });
      input.addEventListener('input', () => {
        if (locked) return;
        if (isCorrect(q.target, input.value)) { input.classList.add('ok'); answered(q, true); }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        e.stopPropagation();
        if (locked) { if (stage.querySelector('.wrong-panel')) next(); return; }
        if (!normalize(input.value)) return;
        const ok = isCorrect(q.target, input.value);
        input.classList.add(ok ? 'ok' : 'bad');
        answered(q, ok, input.value);
      });
      const dunno = h('button', { class: 'btn ghost small', onclick: () => { if (!locked) { input.classList.add('bad'); answered(q, false, ''); } } }, "I don't know");
      answerEl = h('div', { class: 'type-row' }, input, dunno);
      setTimeout(() => input.focus(), 30);
      setKeys((e) => { if (e.key === 'Enter' && locked && stage.querySelector('.wrong-panel')) { e.preventDefault(); next(); } });
    } else {
      if (q.type === 'choice') promptEl = h('div', { class: 'prompt kana' }, q.target);
      else if (q.type === 'reverse') promptEl = h('div', { class: 'prompt romaji' }, KANA[q.target].r);
      else {
        promptEl = h('button', { class: 'prompt listen-btn', 'aria-label': 'Play the sound again', onclick: () => play(q.target) }, '🔊', h('span', { class: 'small muted' }, 'tap to replay'));
        setTimeout(() => play(q.target), 150);
      }
      const isKanaOpts = q.type !== 'choice';
      const btns = q.options.map((opt, idx) => h('button', {
        class: `choice ${isKanaOpts ? 'kana' : 'romaji'}`,
        onclick: () => choose(idx),
      }, h('span', { class: 'key-hint' }, idx + 1), opt));
      const choose = (idx) => {
        if (locked) return;
        const ok = idx === q.answer;
        btns[idx].classList.add(ok ? 'ok' : 'bad');
        btns[q.answer].classList.add('ok');
        answered(q, ok, ok ? '' : q.options[idx]);
      };
      answerEl = h('div', { class: `choices ${isKanaOpts ? 'kana-choices' : ''}` }, btns);
      setKeys((e) => {
        if (e.target instanceof HTMLTextAreaElement) return;
        if (!locked && /^[1-4]$/.test(e.key)) choose(Number(e.key) - 1);
        else if (e.key === 'Enter' && locked && stage.querySelector('.wrong-panel')) { e.preventDefault(); next(); }
        else if ((e.key === ' ' || e.key === 'r') && /listen/.test(q.type)) { e.preventDefault(); play(q.target); }
      });
    }

    const typeLabel = { type: 'Type the romaji', word: 'Read the word', choice: 'Which sound?', reverse: 'Which kana?', listen: 'Which kana did you hear?', listenWord: 'Which word did you hear?' }[q.type];
    stage.replaceChildren(h('div', { class: 'q-label muted' }, typeLabel, q.retry ? ' · again' : ''), promptEl, answerEl, fb);
  }

  function finish() {
    clearKeys();
    const result = {
      total: firstTries,
      correct: firstCorrect,
      score: firstTries ? Math.round((firstCorrect / firstTries) * 100) : 0,
      missed: [...missed],
      firstResult,
    };
    if (opts.onFinish) opts.onFinish(result);
    else showResults(result, opts);
  }

  show();
}

export function showResults(result, { title, finishActions, message } = {}) {
  const actions = finishActions ? finishActions(result) : [];
  mount(h('section', { class: 'results card' },
    h('div', { class: 'muted small' }, title || 'Results'),
    h('div', { class: `big-score ${result.passed === false ? 'fail' : ''}` }, `${result.score}%`),
    h('div', { class: 'muted' }, `${result.correct} of ${result.total} right first time`),
    message ? h('p', { class: 'result-msg', html: message }) : null,
    result.missed.length ? h('div', {},
      h('h3', {}, 'To look at again'),
      h('div', { class: 'missed-list' }, result.missed.map((t) => KANA[t]
        ? h('button', { class: 'missed kana', onclick: () => showKanaModal(t) }, t, h('small', {}, KANA[t].r))
        : h('span', { class: 'missed kana word' }, t, h('small', {}, toRomaji(t)))))) : null,
    h('div', { class: 'actions' }, actions.map((a) => h('button', { class: `btn ${a.primary ? 'primary' : ''}`, onclick: a.onClick }, a.label)))));
}

export { answerRegex };
