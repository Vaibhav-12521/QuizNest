(function () {
  'use strict';

  const form = document.getElementById('signupForm');
  if (!form) return;

  const DRAFT_KEY = 'qn-signup-draft';
  const statusEl = document.getElementById('formStatus');
  let submitted = false;

  const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,39}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
  const PHONE_RE = /^[6-9]\d{9}$/;

  function checkPassword(pw) {
    return {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      lower: /[a-z]/.test(pw),
      digit: /\d/.test(pw),
      symbol: /[^A-Za-z0-9]/.test(pw)
    };
  }

  function renderStrength(pw) {
    const rules = checkPassword(pw);
    const score = Object.values(rules).filter(Boolean).length;

    document.querySelectorAll('#pwRules li').forEach(li => {
      li.classList.toggle('ok', rules[li.dataset.rule]);
    });

    const levels = [
      { label: 'none', segs: 0, color: 'var(--red-ink)' },
      { label: 'Very weak', segs: 1, color: 'var(--red-ink)' },
      { label: 'Weak', segs: 1, color: 'var(--red-ink)' },
      { label: 'Fair', segs: 2, color: 'var(--yellow)' },
      { label: 'Good', segs: 3, color: 'var(--orange)' },
      { label: 'Strong', segs: 4, color: 'var(--mint)' }
    ];
    const level = pw.length === 0 ? levels[0] : levels[score];

    document.querySelectorAll('.strength span').forEach((seg, i) => {
      seg.classList.toggle('on', i < level.segs);
      seg.style.setProperty('--seg-color', level.color);
    });
    document.getElementById('strengthLabel').textContent = `Strength: ${level.label}`;
    return score;
  }

  const validators = {
    fullName(value) {
      const v = sanitizeText(value, 40);
      if (!v) return 'Please enter your name.';
      if (!NAME_RE.test(v)) return 'Use letters, spaces, dots or hyphens only (2 to 40 characters).';
      return '';
    },
    email(value) {
      const v = value.trim();
      if (!v) return 'Please enter your email.';
      if (!EMAIL_RE.test(v)) return 'Enter a valid email, like name@example.com.';
      return '';
    },
    phone(value) {
      const v = value.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '');
      if (!v) return 'Please enter your mobile number.';
      if (!PHONE_RE.test(v)) return 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';
      return '';
    },
    password(value) {
      if (!value) return 'Please create a password.';
      const rules = checkPassword(value);
      const missing = [];
      if (!rules.length) missing.push('8+ characters');
      if (!rules.upper) missing.push('an uppercase letter');
      if (!rules.lower) missing.push('a lowercase letter');
      if (!rules.digit) missing.push('a number');
      if (!rules.symbol) missing.push('a symbol');
      return missing.length ? `Password is too weak. Add ${missing.join(', ')}.` : '';
    },
    topic() {
      return form.querySelector('input[name="topic"]:checked') ? '' : 'Please pick a topic.';
    },
    pdfFile() {
      const picked = form.querySelector('input[name="topic"]:checked');
      if (!picked || picked.value !== 'pdf') return '';
      const pdf = window.PdfQuiz ? window.PdfQuiz.state : null;
      if (!pdf || pdf.status === 'idle') return 'Choose a PDF to make your quiz from.';
      if (pdf.status === 'reading') return 'Still reading your PDF, give it a second.';
      if (pdf.status === 'error') return pdf.message;
      return '';
    },
    questionCount(value) {
      const n = Number(value);
      if (value === '' || !Number.isInteger(n)) throw new Error('Question count is not a number');
      if (n < 5 || n > 10) return 'Choose from 5 to 10 questions.';
      return '';
    }
  };

  function setError(name, message) {
    const errorEl = document.getElementById(`err-${name}`);
    if (errorEl) errorEl.textContent = message;

    const inputs = name === 'topic'
      ? form.querySelectorAll('input[name="topic"]')
      : [document.getElementById(name)];
    inputs.forEach(input => {
      if (!input) return;
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    });
  }

  function getValue(name) {
    if (name === 'topic' || name === 'pdfFile') return '';
    return document.getElementById(name).value;
  }

  function validateField(name) {
    const message = validators[name](getValue(name));
    setError(name, message);
    return message;
  }

  function validateAll() {
    const invalid = [];
    Object.keys(validators).forEach(name => {
      if (validateField(name)) invalid.push(name);
    });
    return invalid;
  }

  function saveDraft() {
    const draft = {
      fullName: form.fullName.value,
      email: form.email.value,
      phone: form.phone.value,
      questionCount: form.questionCount.value,
      topic: (form.querySelector('input[name="topic"]:checked') || {}).value || ''

    };
    Store.set(DRAFT_KEY, draft, SESSION());
  }

  function restoreDraft() {
    const draft = Store.get(DRAFT_KEY, null, SESSION());
    if (!draft) return;
    ['fullName', 'email', 'phone', 'questionCount'].forEach(name => {
      if (draft[name]) form[name].value = draft[name];
    });
    if (draft.topic) {
      const radio = form.querySelector(`input[name="topic"][value="${CSS.escape(draft.topic)}"]`);
      if (radio) radio.checked = true;
    }
    updateCount();
    const notice = document.getElementById('draftNotice');
    const typed = draft.fullName || draft.email || draft.phone || draft.topic;
    if (notice && typed) notice.hidden = false;
  }

  function updateCount() {
    const range = form.questionCount;
    document.getElementById('countOut').textContent = range.value;
    range.setAttribute('aria-valuetext', `${range.value} questions`);
  }

  form.addEventListener('focusout', e => {
    const name = e.target.name;
    if (name && validators[name] && e.target.value !== '') {
      try { validateField(name); } catch (err) { setError(name, 'This value could not be checked.'); }
    }
  });

  form.addEventListener('input', e => {
    const name = e.target.name;
    if (name === 'password') renderStrength(e.target.value);
    if (name === 'questionCount') updateCount();
    if (submitted && validators[name]) {
      try { validateField(name); } catch (err) { }
    }
    if (submitted && name === 'topic') validateField('pdfFile');
    saveDraft();
  });
  form.addEventListener('change', saveDraft);

  form.addEventListener('pdfread', () => {
    const message = validateField('pdfFile');
    if (!message && statusEl.classList.contains('is-error')) {
      statusEl.textContent = '';
      statusEl.className = 'form-status';
    }
  });

  document.getElementById('revealPassword').addEventListener('click', function () {
    const pw = document.getElementById('password');
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
    this.setAttribute('aria-pressed', String(show));
  });

  form.addEventListener('reset', () => {
    submitted = false;
    Object.keys(validators).forEach(name => setError(name, ''));
    Store.remove(DRAFT_KEY, SESSION());
    statusEl.textContent = '';
    statusEl.className = 'form-status';
    document.getElementById('draftNotice').hidden = true;
    if (window.PdfQuiz) Object.assign(window.PdfQuiz.state, { status: 'idle', questions: [], fileName: '', message: '' });
    document.getElementById('pdfStatus').textContent = '';
    document.getElementById('dropzone').classList.remove('is-ready', 'is-error');
    document.getElementById('pdfField').hidden = true;
    setTimeout(() => { renderStrength(''); updateCount(); }, 0);
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    submitted = true;
    statusEl.className = 'form-status';

    try {
      const invalid = validateAll();
      if (invalid.length) {
        statusEl.textContent = `Please fix ${invalid.length} ${invalid.length === 1 ? 'field' : 'fields'} above.`;
        statusEl.classList.add('is-error');
        const first = invalid[0] === 'topic'
          ? form.querySelector('input[name="topic"]')
          : document.getElementById(invalid[0]);
        if (first) first.focus();
        return;
      }

      const player = {
        name: sanitizeText(form.fullName.value, 40),
        email: form.email.value.trim().toLowerCase(),
        topic: form.querySelector('input[name="topic"]:checked').value,
        count: Number(form.questionCount.value)
      };

      if (player.topic === 'pdf') {
        player.pdfName = sanitizeText(window.PdfQuiz.state.fileName, 80);
        if (!Store.set('qn-pdf-questions', window.PdfQuiz.state.questions, SESSION())) {
          throw new Error('Could not save the PDF questions');
        }
      }

      if (!Store.set('qn-player', player, SESSION())) {
        throw new Error('sessionStorage is not available');
      }
      Store.remove('qn-quiz-state', SESSION());
      Store.remove(DRAFT_KEY, SESSION());

      statusEl.textContent = `Welcome, ${player.name}! Loading your quiz...`;
      statusEl.classList.add('is-ok');

      window.location.href = 'quiz.html';
    } catch (err) {
      console.error('Sign-up failed:', err);
      statusEl.textContent = 'Something went wrong while saving your details. Please check that storage is enabled and try again.';
      statusEl.classList.add('is-error');
    }
  });

  restoreDraft();
  updateCount();
  renderStrength('');
})();
