/* =========================================================
   validation.js – custom validation for the sign-up form
   - Visible error messages for empty fields, email/phone format,
     password strength, date, number range, radio and checkbox
   - try...catch around submission
   - Form draft saved in sessionStorage (password is never saved)
   ========================================================= */

(function () {
  'use strict';

  const form = document.getElementById('signupForm');
  if (!form) return;

  const DRAFT_KEY = 'qn-signup-draft';
  const statusEl = document.getElementById('formStatus');
  let submitted = false;   // after the first submit, validate while typing

  /* ---------- Regular expressions ---------- */
  const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,39}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
  const PHONE_RE = /^[6-9]\d{9}$/;

  /* ---------- Password strength ---------- */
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
    const score = Object.values(rules).filter(Boolean).length;   // 0..5

    document.querySelectorAll('#pwRules li').forEach(li => {
      li.classList.toggle('ok', rules[li.dataset.rule]);
    });

    const levels = [
      { label: '–', segs: 0, color: 'var(--danger)' },
      { label: 'Very weak', segs: 1, color: 'var(--danger)' },
      { label: 'Weak', segs: 1, color: 'var(--danger)' },
      { label: 'Fair', segs: 2, color: 'var(--warn)' },
      { label: 'Good', segs: 3, color: 'var(--accent)' },
      { label: 'Strong', segs: 4, color: 'var(--success)' }
    ];
    const level = pw.length === 0 ? levels[0] : levels[score];

    document.querySelectorAll('.strength span').forEach((seg, i) => {
      seg.classList.toggle('on', i < level.segs);
      seg.style.setProperty('--seg-color', level.color);
    });
    document.getElementById('strengthLabel').textContent = `Strength: ${level.label}`;
    return score;
  }

  /* ---------- Field validators: return '' when valid ---------- */
  const validators = {
    fullName(value) {
      const v = sanitizeText(value, 40);
      if (!v) return 'Please enter your name.';
      if (!NAME_RE.test(v)) return 'Use letters, spaces, dots or hyphens only (2–40 characters).';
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
    dob(value) {
      if (!value) return 'Please choose your date of birth.';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) throw new Error('Date of birth could not be read');
      const today = new Date();
      if (date > today) return 'Date of birth cannot be in the future.';
      let age = today.getFullYear() - date.getFullYear();
      const m = today.getMonth() - date.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < date.getDate())) age--;
      if (age < 10 || age > 100) return 'You must be between 10 and 100 years old.';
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
    level(value) {
      return value ? '' : 'Please choose your level.';
    },
    questionCount(value) {
      if (value === '') return 'Please enter how many questions you want.';
      const n = Number(value);
      if (!Number.isInteger(n) || n < 5 || n > 10) return 'Choose a whole number from 5 to 10.';
      return '';
    },
    topic() {
      return form.querySelector('input[name="topic"]:checked') ? '' : 'Please pick a topic.';
    },
    terms() {
      return document.getElementById('terms').checked ? '' : 'Please accept to continue.';
    }
  };

  /* ---------- Show / clear a single error ---------- */
  function setError(name, message) {
    const errorEl = document.getElementById(`err-${name}`);
    if (errorEl) errorEl.textContent = message;   // textContent, never innerHTML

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
    if (name === 'topic' || name === 'terms') return '';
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

  /* ---------- Draft (sessionStorage) ---------- */
  function saveDraft() {
    const draft = {
      fullName: form.fullName.value,
      email: form.email.value,
      phone: form.phone.value,
      dob: form.dob.value,
      level: form.level.value,
      questionCount: form.questionCount.value,
      topic: (form.querySelector('input[name="topic"]:checked') || {}).value || '',
      terms: form.terms.checked
      // password is deliberately NOT stored
    };
    Store.set(DRAFT_KEY, draft, SESSION());
  }

  function restoreDraft() {
    const draft = Store.get(DRAFT_KEY, null, SESSION());
    if (!draft) return;
    ['fullName', 'email', 'phone', 'dob', 'level', 'questionCount'].forEach(name => {
      if (draft[name]) form[name].value = draft[name];
    });
    if (draft.topic) {
      const radio = form.querySelector(`input[name="topic"][value="${CSS.escape(draft.topic)}"]`);
      if (radio) radio.checked = true;
    }
    form.terms.checked = Boolean(draft.terms);
    const notice = document.getElementById('draftNotice');
    if (notice && Object.values(draft).some(Boolean)) notice.hidden = false;
  }

  /* ---------- Events ---------- */
  // Validate a field when the user leaves it
  form.addEventListener('focusout', e => {
    const name = e.target.name;
    if (name && validators[name] && e.target.value !== '') {
      try { validateField(name); } catch (err) { setError(name, 'This value could not be checked.'); }
    }
  });

  // Live updates while typing
  form.addEventListener('input', e => {
    const name = e.target.name;
    if (name === 'password') renderStrength(e.target.value);
    if (submitted && validators[name]) {
      try { validateField(name); } catch (err) { /* shown on submit */ }
    }
    saveDraft();
  });
  form.addEventListener('change', saveDraft);

  // Show / hide password
  document.getElementById('revealPassword').addEventListener('click', function () {
    const pw = document.getElementById('password');
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
    this.setAttribute('aria-pressed', String(show));
  });

  // Reset
  form.addEventListener('reset', () => {
    submitted = false;
    Object.keys(validators).forEach(name => setError(name, ''));
    Store.remove(DRAFT_KEY, SESSION());
    statusEl.textContent = '';
    statusEl.className = 'form-status';
    document.getElementById('draftNotice').hidden = true;
    setTimeout(() => renderStrength(''), 0);   // after the browser clears the fields
  });

  // Submit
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
        level: form.level.value,
        topic: form.querySelector('input[name="topic"]:checked').value,
        count: Number(form.questionCount.value)
      };

      if (!Store.set('qn-player', player, SESSION())) {
        throw new Error('sessionStorage is not available');
      }
      Store.remove('qn-quiz-state', SESSION());   // start a fresh quiz
      Store.remove(DRAFT_KEY, SESSION());

      statusEl.textContent = `Welcome, ${player.name}! Loading your quiz…`;
      statusEl.classList.add('is-ok');
      // BOM: location – go to the quiz page
      window.location.href = 'quiz.html';
    } catch (err) {
      console.error('Sign-up failed:', err);
      statusEl.textContent = 'Something went wrong while saving your details. Please check that storage is enabled and try again.';
      statusEl.classList.add('is-error');
    }
  });

  restoreDraft();
  renderStrength('');
})();
