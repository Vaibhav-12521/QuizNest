/* =========================================================
   quiz.js – quiz page
   - AJAX: questions loaded from data/questions.json with fetch()
     (no page reload, failed requests show a Retry panel)
   - DOM: question and option buttons created with createElement
   - BOM: window.setInterval (timer), window.confirm, location, history
   - sessionStorage: current question, answers and time left,
     so a page refresh resumes the quiz
   - localStorage: leaderboard
   ========================================================= */

(function () {
  'use strict';

  const PLAYER_KEY = 'qn-player';
  const STATE_KEY = 'qn-quiz-state';
  const RESULT_KEY = 'qn-last-result';
  const BOARD_KEY = 'qn-leaderboard';
  const SECONDS_PER_QUESTION = 30;

  const $id = id => document.getElementById(id);
  const panels = ['loadingPanel', 'errorPanel', 'noPlayerPanel', 'quizPanel'];

  let player = null;
  let questions = [];
  let state = null;
  let timerId = null;

  function showPanel(name) {
    panels.forEach(p => { $id(p).hidden = p !== name; });
  }

  /* ---------- AJAX ---------- */
  function loadQuestions() {
    return fetch('data/questions.json', { cache: 'no-store' })
      .then(response => {
        // fetch() only rejects on network errors, so check the status ourselves
        if (!response.ok) throw new Error(`The server answered with status ${response.status}.`);
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data) || data.length === 0) throw new Error('The question file is empty.');
        return data;
      });
  }

  function showLoadError(err) {
    console.error('Question load failed:', err);
    $id('errorMessage').textContent = err && err.message ? err.message : 'Unknown error.';
    // Opening the HTML file directly (file://) blocks fetch() in most browsers
    $id('errorHint').hidden = window.location.protocol !== 'file:';
    showPanel('errorPanel');
    $id('retryBtn').focus();
  }

  /* ---------- Setup ---------- */
  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function setup(allQuestions) {
    const saved = Store.get(STATE_KEY, null, SESSION());
    const canResume = saved && saved.topic === player.topic && Array.isArray(saved.ids) &&
      saved.ids.every(id => allQuestions.some(q => q.id === id));

    if (canResume) {
      state = saved;
      showToast('Welcome back! You are continuing where you left off.');
    } else {
      const pool = player.topic === 'mixed'
        ? allQuestions
        : allQuestions.filter(q => q.topic === player.topic);
      const count = Math.min(player.count, pool.length);
      const picked = shuffle(pool).slice(0, count);
      state = {
        topic: player.topic,
        ids: picked.map(q => q.id),
        answers: {},
        index: 0,
        timeLeft: count * SECONDS_PER_QUESTION
      };
      saveState();
    }

    questions = state.ids.map(id => allQuestions.find(q => q.id === id));

    $id('quizTitle').textContent = `${TOPIC_NAMES[player.topic] || 'Web'} quiz`;
    $id('playerLine').textContent = `Player: ${player.name} · ${questions.length} questions`;
    $id('progress').setAttribute('aria-valuemax', String(questions.length));

    showPanel('quizPanel');
    render();
    startTimer();
  }

  function saveState() {
    Store.set(STATE_KEY, state, SESSION());
  }

  /* ---------- Rendering (dynamic DOM) ---------- */
  function render() {
    const q = questions[state.index];
    const total = questions.length;
    const chosen = state.answers[q.id];

    $id('qNumber').textContent = `Question ${state.index + 1} of ${total}`;
    $id('qText').textContent = q.question;          // textContent: question text may contain "<main>"

    const optionsBox = $id('options');
    optionsBox.replaceChildren();                    // remove the old buttons
    q.options.forEach((text, i) => {
      const btn = el('button', {
        className: 'option' + (chosen === i ? ' is-selected' : ''),
        attrs: { type: 'button', role: 'radio', 'aria-checked': String(chosen === i), 'data-index': String(i) }
      }, [
        el('span', { className: 'key', text: String(i + 1), attrs: { 'aria-hidden': 'true' } }),
        el('span', { text })
      ]);
      btn.addEventListener('click', () => selectAnswer(i, btn));
      optionsBox.appendChild(btn);
    });

    $id('answerStatus').textContent = chosen === undefined ? 'Not answered yet' : 'Answer saved';
    $id('prevBtn').disabled = state.index === 0;
    $id('nextBtn').textContent = state.index === total - 1 ? 'Finish quiz' : 'Next →';

    // Progress bar animates transform (scaleX), not width
    $id('progressBar').style.transform = `scaleX(${(state.index + 1) / total})`;
    $id('progress').setAttribute('aria-valuenow', String(state.index + 1));
    $id('srStatus').textContent = `Question ${state.index + 1} of ${total}`;
    renderMap();
  }

  /* Question map: one button per question, shows answered / current */
  function renderMap() {
    const map = $id('qMap');
    if (!map) return;
    if (map.children.length !== questions.length) {
      map.replaceChildren();
      questions.forEach((q, i) => {
        const dot = el('button', { className: 'q-dot', text: String(i + 1), attrs: { type: 'button' } });
        dot.addEventListener('click', () => jumpTo(i, true));
        map.appendChild(dot);
      });
    }
    questions.forEach((q, i) => {
      const dot = map.children[i];
      const answered = state.answers[q.id] !== undefined;
      dot.classList.toggle('is-answered', answered);
      if (i === state.index) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
      dot.setAttribute('aria-label', `Question ${i + 1}, ${answered ? 'answered' : 'not answered'}`);
    });
  }

  function selectAnswer(optionIndex, button) {
    const q = questions[state.index];
    state.answers[q.id] = optionIndex;
    saveState();
    window.QNjq.highlightOption(button);   // jQuery DOM traversal
    renderMap();
  }

  function jumpTo(index, animate) {
    if (index === state.index || index < 0 || index >= questions.length) return;
    state.index = index;
    saveState();
    window.QNjq.swapQuestion($id('questionCard'), render, animate);
  }

  function go(delta, animate) {
    const next = state.index + delta;
    if (next < 0) return;
    if (next >= questions.length) { finish(false); return; }
    jumpTo(next, animate);
  }

  /* ---------- Timer (BOM: window.setInterval) ---------- */
  function updateTimer() {
    $id('timeLeft').textContent = formatTime(state.timeLeft);
    $id('timer').classList.toggle('low', state.timeLeft <= 15);
    if (state.timeLeft === 30 || state.timeLeft === 10) {
      $id('srStatus').textContent = `${state.timeLeft} seconds left`;
    }
  }

  function startTimer() {
    updateTimer();
    timerId = window.setInterval(() => {
      state.timeLeft -= 1;
      saveState();
      updateTimer();
      if (state.timeLeft <= 0) finish(true);
    }, 1000);
  }

  /* ---------- Finish ---------- */
  let finished = false;

  async function finish(timeUp) {
    if (finished) return;
    if (!timeUp) {
      const unanswered = questions.filter(q => state.answers[q.id] === undefined).length;
      if (unanswered > 0) {
        const ok = await confirmDialog({
          title: 'Finish the quiz?',
          message: `You have ${unanswered} unanswered ${unanswered === 1 ? 'question' : 'questions'}. They will be marked wrong.`,
          confirmText: 'Finish anyway',
          cancelText: 'Keep going'
        });
        if (!ok) return;
      }
    }
    if (finished) return;   // the timer may have finished it while the dialog was open
    finished = true;
    window.clearInterval(timerId);

    try {
      const details = questions.map(q => ({
        question: q.question,
        options: q.options,
        answer: q.answer,
        chosen: state.answers[q.id] === undefined ? null : state.answers[q.id],
        explanation: q.explanation
      }));
      const score = details.filter(d => d.chosen === d.answer).length;
      const total = details.length;
      const timeTaken = total * SECONDS_PER_QUESTION - Math.max(0, state.timeLeft);
      const entryId = Date.now();

      const result = {
        entryId,
        name: player.name,
        topic: player.topic,
        score,
        total,
        timeTaken,
        timeUp,
        date: new Date().toISOString(),
        details
      };
      Store.set(RESULT_KEY, result, SESSION());

      // Leaderboard: best percentage first, then fastest time; keep top 10
      const board = Store.get(BOARD_KEY, [], LOCAL());
      board.push({ id: entryId, name: player.name, topic: player.topic, score, total,
        pct: Math.round((score / total) * 100), timeTaken, date: result.date });
      board.sort((a, b) => b.pct - a.pct || a.timeTaken - b.timeTaken);
      Store.set(BOARD_KEY, board.slice(0, 10), LOCAL());

      Store.remove(STATE_KEY, SESSION());
      window.location.href = 'result.html';
    } catch (err) {
      finished = false;
      console.error('Could not save the result:', err);
      showToast('Your result could not be saved. Please try again.');
    }
  }

  /* ---------- Events ---------- */
  $id('prevBtn').addEventListener('click', () => go(-1, true));
  $id('nextBtn').addEventListener('click', () => go(1, true));

  $id('quitBtn').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Quit the quiz?',
      message: 'Your answers and remaining time will be lost.',
      confirmText: 'Quit',
      cancelText: 'Stay',
      danger: true
    });
    if (!ok) return;
    window.clearInterval(timerId);
    Store.remove(STATE_KEY, SESSION());
    // BOM: history – go back to the previous page if there is one
    if (window.history.length > 1) window.history.back();
    else window.location.href = 'index.html';
  });

  $id('retryBtn').addEventListener('click', start);

  // Keyboard shortcuts – no animation for keyboard actions
  document.addEventListener('keydown', e => {
    if ($id('quizPanel').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;   // a confirm dialog has focus
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;

    if (/^[1-4]$/.test(e.key)) {
      const btn = $id('options').children[Number(e.key) - 1];
      if (btn) { selectAnswer(Number(e.key) - 1, btn); btn.focus(); }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1, false);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1, false);
    }
  });

  /* ---------- Start ---------- */
  function start() {
    player = Store.get(PLAYER_KEY, null, SESSION());
    if (!player) { showPanel('noPlayerPanel'); return; }

    showPanel('loadingPanel');
    loadQuestions().then(setup).catch(showLoadError);
  }

  start();
})();
