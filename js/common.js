/* =========================================================
   common.js – shared helpers used on every page
   - Web Storage wrapper (localStorage + sessionStorage)
   - Security helpers: sanitizeText(), escapeHTML()
   - DOM helper: el()
   - Theme toggle (localStorage), mobile nav, active link
   - BOM usage: window, location, navigator, history
   ========================================================= */

/* ---------- Web Storage wrapper ----------
   Storage can throw (private mode, quota full, blocked cookies),
   so every read/write is wrapped in try...catch. */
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
    try { area.removeItem(key); } catch (err) { /* ignore */ }
  }
};
const LOCAL = () => window.localStorage;
const SESSION = () => window.sessionStorage;

/* ---------- Client-side security ----------
   sanitizeText: normalises user input before it is stored or shown.
   - converts to string, removes control characters
   - removes angle brackets so no tag can ever be formed
   - collapses whitespace, trims, limits length
   The output is ALWAYS rendered with textContent, never innerHTML. */
function sanitizeText(value, maxLength = 300) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/* escapeHTML: converts special characters into HTML entities.
   Used only to explain the idea in the report; textContent does
   this escaping for us automatically. */
function escapeHTML(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, ch => map[ch]);
}

/* ---------- DOM helper ----------
   Creates an element safely. Text is always set with textContent. */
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

/* ---------- Formatting ---------- */
function formatTime(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function formatDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

const TOPIC_NAMES = { html: 'HTML5', css: 'CSS3', js: 'JavaScript', mixed: 'Mixed' };

/* ---------- Toast (shown/hidden with jQuery, see jquery-features.js) ---------- */
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  if (window.QNjq) window.QNjq.flashToast(toast);
}

/* ---------- Theme (localStorage) ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeToggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
}

function initTheme() {
  const saved = Store.get('qn-theme', null, LOCAL());
  // BOM: window.matchMedia reads the OS colour preference
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));

  const btn = document.getElementById('themeToggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      Store.set('qn-theme', next, LOCAL());
    });
  }
}

/* ---------- Navigation ---------- */
function initNav() {
  // BOM: location.pathname tells us which page is open
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
  });

  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Close the mobile menu with Escape (keyboard accessibility)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });

  // BOM: window resize – close the mobile menu when moving to a wider screen
  window.addEventListener('resize', () => {
    if (window.innerWidth > 600 && links.classList.contains('open')) {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ---------- Offline banner (BOM: navigator.onLine) ---------- */
function initOfflineBanner() {
  const banner = document.getElementById('offlineBanner');
  if (!banner) return;
  const update = () => banner.classList.toggle('show', !navigator.onLine);
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

/* ---------- Footer ---------- */
function initFooter() {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const browser = document.getElementById('browserInfo');
  if (browser) {
    // BOM: navigator gives information about the browser
    const lang = navigator.language || 'en';
    browser.textContent = `Language: ${lang} · ${navigator.cookieEnabled ? 'Cookies on' : 'Cookies off'}`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  initOfflineBanner();
  initFooter();
});
