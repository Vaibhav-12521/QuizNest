/* =========================================================
   result.js – result page
   - Reads the last result from sessionStorage
   - Leaderboard table from localStorage (built with createElement)
   - Feedback form: validation, sanitisation, localStorage
   - XSS demonstration: innerHTML (unsafe) vs textContent (safe)
   ========================================================= */

(function () {
  'use strict';

  const RESULT_KEY = 'qn-last-result';
  const BOARD_KEY = 'qn-leaderboard';
  const FEEDBACK_KEY = 'qn-feedback';
  const $id = id => document.getElementById(id);

  const result = Store.get(RESULT_KEY, null, SESSION());

  /* ---------- Score ---------- */
  function renderResult() {
    if (!result) {
      $id('noResult').hidden = false;
      return;
    }
    $id('resultSection').hidden = false;

    const pct = Math.round((result.score / result.total) * 100);
    const title = pct >= 80 ? 'Excellent work!' : pct >= 50 ? 'Good effort!' : 'Keep practising!';

    $id('resultEyebrow').textContent = `${TOPIC_NAMES[result.topic] || ''} quiz result`;
    $id('resultTitle').textContent = `${title}`;
    $id('resultSummary').textContent =
      `${result.name}, you answered ${result.score} of ${result.total} questions correctly` +
      (result.timeUp ? ' before the time ran out.' : '.');
    $id('ringLabel').textContent = `${result.score}/${result.total}`;

    const stats = $id('resultStats');
    [`${pct}%`, `Time ${formatTime(result.timeTaken)}`, TOPIC_NAMES[result.topic] || result.topic]
      .forEach(text => stats.appendChild(el('span', { className: 'pill num', text })));

    // Animate the ring once, on the next frame so the transition runs
    const circumference = 2 * Math.PI * 60;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $id('ringValue').style.strokeDashoffset = String(circumference * (1 - result.score / result.total));
    }));

    renderReview();
  }

  function renderReview() {
    const list = $id('reviewList');
    result.details.forEach((d, i) => {
      const correct = d.chosen === d.answer;
      const li = el('li');
      li.appendChild(el('p', { text: `${i + 1}. ${d.question}`, attrs: { style: 'font-weight:600;margin:0 0 0.25rem' } }));
      li.appendChild(el('p', {
        className: 'verdict ' + (correct ? 'ok' : 'bad'),
        text: correct ? '✔ Correct' : (d.chosen === null ? '✖ Not answered' : '✖ Incorrect'),
        attrs: { style: 'margin:0' }
      }));
      if (!correct && d.chosen !== null) {
        li.appendChild(el('p', { className: 'muted', text: `Your answer: ${d.options[d.chosen]}`, attrs: { style: 'margin:0' } }));
      }
      li.appendChild(el('p', { text: `Correct answer: ${d.options[d.answer]}`, attrs: { style: 'margin:0' } }));
      li.appendChild(el('p', { className: 'muted', text: d.explanation, attrs: { style: 'margin:0.25rem 0 0' } }));
      list.appendChild(li);
    });
  }

  $id('retakeBtn').addEventListener('click', () => {
    Store.remove('qn-quiz-state', SESSION());
    const hasPlayer = Store.get('qn-player', null, SESSION());
    window.location.href = hasPlayer ? 'quiz.html' : 'index.html#signup';
  });

  /* ---------- Leaderboard ---------- */
  function renderBoard() {
    const body = $id('boardBody');
    body.replaceChildren();
    const board = Store.get(BOARD_KEY, [], LOCAL());

    if (board.length === 0) {
      const row = el('tr', {}, [el('td', { text: 'No scores yet. Be the first!', attrs: { colspan: '6', class: 'muted' } })]);
      body.appendChild(row);
      return;
    }

    board.forEach((entry, i) => {
      const row = el('tr', { className: result && entry.id === result.entryId ? 'is-you' : '' }, [
        el('td', { text: String(i + 1) }),
        el('td', { className: 'name-cell', text: entry.name, attrs: { title: entry.name } }),  // user data → textContent
        el('td', { text: TOPIC_NAMES[entry.topic] || entry.topic }),
        el('td', { text: `${entry.score}/${entry.total} (${entry.pct}%)` }),
        el('td', { text: formatTime(entry.timeTaken) }),
        el('td', { text: formatDate(entry.date) })
      ]);
      body.appendChild(row);
    });
  }

  $id('clearBoard').addEventListener('click', () => {
    if (!window.confirm('Clear the whole leaderboard on this device?')) return;
    Store.remove(BOARD_KEY, LOCAL());
    renderBoard();
    showToast('Leaderboard cleared');
  });

  /* ---------- Feedback ---------- */
  const fbForm = $id('feedbackForm');
  const comment = $id('fbComment');

  function setError(id, message) {
    $id(`err-${id}`).textContent = message;
    const inputs = id === 'rating' ? fbForm.querySelectorAll('input[name="rating"]') : [$id(id)];
    inputs.forEach(input => message ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'));
  }

  function renderFeedback() {
    const list = $id('feedbackList');
    list.replaceChildren();
    const items = Store.get(FEEDBACK_KEY, [], LOCAL());
    if (items.length === 0) {
      list.appendChild(el('li', { className: 'muted', text: 'No feedback yet.' }));
      return;
    }
    items.slice().reverse().forEach(item => {
      list.appendChild(el('li', {}, [
        el('p', { className: 'meta', text: `${item.name} · ${'★'.repeat(item.rating)}${'☆'.repeat(5 - item.rating)} · ${formatDate(item.date)}` }),
        el('p', { text: item.comment, attrs: { style: 'margin:0' } })     // safe: textContent
      ]));
    });
  }

  comment.addEventListener('input', () => {
    $id('fbCount').textContent = `${comment.value.length} / 300`;
  });

  fbForm.addEventListener('submit', e => {
    e.preventDefault();
    const status = $id('fbStatus');
    status.className = 'form-status';

    try {
      const name = sanitizeText($id('fbName').value, 40);
      const ratingInput = fbForm.querySelector('input[name="rating"]:checked');
      const text = sanitizeText(comment.value, 300);
      let ok = true;

      setError('fbName', name ? '' : 'Please enter your name.');
      if (!name) ok = false;
      setError('rating', ratingInput ? '' : 'Please choose a rating.');
      if (!ratingInput) ok = false;
      if (!text) { setError('fbComment', 'Please write a short comment.'); ok = false; }
      else if (text.length < 5) { setError('fbComment', 'Comment must be at least 5 characters.'); ok = false; }
      else setError('fbComment', '');

      if (!ok) {
        status.textContent = 'Please fix the highlighted fields.';
        status.classList.add('is-error');
        return;
      }

      const items = Store.get(FEEDBACK_KEY, [], LOCAL());
      items.push({ name, rating: Number(ratingInput.value), comment: text, date: new Date().toISOString() });
      Store.set(FEEDBACK_KEY, items.slice(-20), LOCAL());

      fbForm.reset();
      $id('fbName').value = name;
      $id('fbCount').textContent = '0 / 300';
      renderFeedback();
      status.textContent = 'Thanks! Your feedback was saved.';
      status.classList.add('is-ok');
    } catch (err) {
      console.error('Feedback failed:', err);
      status.textContent = 'Sorry, your feedback could not be saved.';
      status.classList.add('is-error');
    }
  });

  /* ---------- XSS demonstration (own page, local testing only) ---------- */
  const PAYLOAD = `<img src=x onerror="alert('XSS')">`;
  const previewOut = $id('previewOut');

  $id('insertPayload').addEventListener('click', () => {
    comment.value = PAYLOAD;
    comment.dispatchEvent(new Event('input'));
    comment.focus();
  });

  // BEFORE: the vulnerable way – the browser parses the text as HTML,
  // creates the <img>, the image fails to load and onerror runs the script.
  $id('previewUnsafe').addEventListener('click', () => {
    $id('previewLabel').textContent = 'Preview output – innerHTML (UNSAFE, the payload runs):';
    previewOut.innerHTML = comment.value;
    $id('sanitizedOut').textContent = '';
  });

  // AFTER: the safe way – textContent shows the characters as plain text,
  // and sanitizeText() removes < and > before anything is stored.
  $id('previewSafe').addEventListener('click', () => {
    $id('previewLabel').textContent = 'Preview output – textContent (SAFE, shown as plain text):';
    previewOut.textContent = comment.value;
    $id('sanitizedOut').textContent = `After sanitizeText() it is stored as: ${sanitizeText(comment.value)}`;
  });

  /* ---------- Init ---------- */
  const player = Store.get('qn-player', null, SESSION());
  if (player) $id('fbName').value = player.name;
  else if (result) $id('fbName').value = result.name;

  renderResult();
  renderBoard();
  renderFeedback();
})();
