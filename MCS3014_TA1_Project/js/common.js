const Store = {
  get(key, fallback = null, area = window.localStorage) {
    try {
      const raw = area.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.warn('Storage read failed for', key, err);
      return fallback;
    }
  },
  set(key, value, area = window.localStorage) {
    try {
      area.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn('Storage write failed for', key, err);
      return false;
    }
  },
  remove(key, area = window.localStorage) {
    try { area.removeItem(key); } catch (err) { }
  }
};
const LOCAL = () => window.localStorage;
const SESSION = () => window.sessionStorage;

function sanitizeText(value, maxLength = 300) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function escapeHTML(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, ch => map[ch]);
}

function el(tag, options = {}, children = []) {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = options.text;
  if (options.attrs) {
    Object.entries(options.attrs).forEach(([name, val]) => node.setAttribute(name, val));
  }
  children.forEach(child => node.appendChild(child));
  return node;
}

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function formatDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const TOPIC_NAMES = { html: 'HTML5', css: 'CSS3', js: 'JavaScript', mixed: 'Mixed', pdf: 'PDF' };

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  if (window.QNjq) window.QNjq.flashToast(toast);
}

const THEME_COLORS = { light: '#efe4cc', dark: '#262220' };

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);

  const btn = document.getElementById('themeToggle');
  if (btn) {
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    btn.setAttribute('aria-label', label);
    btn.setAttribute('data-tooltip', theme === 'dark' ? 'Light mode' : 'Dark mode');
  }
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function initTheme() {
  const saved = Store.get('qn-theme', null, LOCAL());
  applyTheme(saved === 'dark' ? 'dark' : 'light');

  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    Store.set('qn-theme', next, LOCAL());

    if (!document.startViewTransition || prefersReducedMotion()) {
      applyTheme(next);
      return;
    }
    const root = document.documentElement;
    root.classList.add('theme-switching');
    const transition = document.startViewTransition(() => applyTheme(next));
    transition.finished.finally(() => root.classList.remove('theme-switching'));
  });
}

function confirmDialog({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) {
  if (typeof HTMLDialogElement !== 'function') {
    return Promise.resolve(window.confirm(message));
  }
  return new Promise(resolve => {
    const titleId = 'dlg-title-' + Date.now();
    const msgId = 'dlg-msg-' + Date.now();
    const cancelBtn = el('button', { className: 'btn btn-ghost', text: cancelText, attrs: { type: 'button' } });
    const okBtn = el('button', { className: danger ? 'btn btn-danger' : 'btn', text: confirmText, attrs: { type: 'button' } });
    const dialog = el('dialog', {
      className: 'qn-dialog paper',
      attrs: { 'aria-labelledby': titleId, 'aria-describedby': msgId }
    }, [
      el('span', { className: 'tape', attrs: { 'aria-hidden': 'true' } }),
      el('div', { className: 'dialog-body' }, [
        el('h2', { text: title, attrs: { id: titleId } }),
        el('p', { text: message, attrs: { id: msgId } }),
        el('div', { className: 'dialog-actions' }, [cancelBtn, okBtn])
      ])
    ]);

    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      dialog.close();
      resolve(value);
      setTimeout(() => dialog.remove(), 300);
    };

    cancelBtn.addEventListener('click', () => finish(false));
    okBtn.addEventListener('click', () => finish(true));
    dialog.addEventListener('cancel', e => { e.preventDefault(); finish(false); });
    dialog.addEventListener('click', e => { if (e.target === dialog) finish(false); });

    document.body.appendChild(dialog);
    dialog.showModal();
    cancelBtn.focus();
  });
}

function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)) {
    items.forEach(item => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(item => observer.observe(item));
}

function initNav() {

  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
  });

  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (!toggle || !links) return;

  const setOpen = open => {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  toggle.addEventListener('click', e => {
    e.stopPropagation();
    setOpen(!links.classList.contains('open'));
  });

  document.addEventListener('click', e => {
    if (links.classList.contains('open') && !links.contains(e.target)) setOpen(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768 && links.classList.contains('open')) setOpen(false);
  });
}

function initOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (!banner) return;
  const update = () => banner.classList.toggle('show', !navigator.onLine);
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

function initFooter() {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const browser = document.getElementById('browserInfo');
  if (browser) {

    const lang = navigator.language || 'en';
    browser.textContent = `Language: ${lang}, cookies ${navigator.cookieEnabled ? 'on' : 'off'}`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  initOfflineBanner();
  initFooter();
  initReveal();
});
