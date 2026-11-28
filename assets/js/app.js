(function () {
  'use strict';

  const menuBtn = document.querySelector('.menu-btn');
  const navLinks = document.getElementById('navLinks');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  document.querySelectorAll('form[data-confirm]').forEach(form => {
    form.addEventListener('submit', e => {
      if (!window.confirm(form.dataset.confirm)) e.preventDefault();
    });
  });

  const toastEl = document.getElementById('toast');
  let toastTimer;
  function toast(message, bad) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('bad', Boolean(bad));
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastEl.hidden = true; }, 220);
    }, 3200);
  }

  const grid = document.getElementById('catalogue');
  if (!grid) return;

  const form = document.getElementById('searchForm');
  const qInput = document.getElementById('q');
  const catSelect = document.getElementById('category');
  const countEl = document.getElementById('resultCount');
  const csrf = document.querySelector('meta[name="csrf-token"]').content;
  const role = grid.dataset.role;
  const api = grid.dataset.api;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function setAvail(span, available, total) {
    span.dataset.total = total;
    span.textContent = `${available} of ${total} free`;
    span.className = 'avail ' + (available > 0 ? 'some' : 'none');
  }

  function card(book) {
    const article = make('article', 'book card');
    article.dataset.id = book.id;
    const detail = `${grid.dataset.book}?id=${book.id}`;

    const coverLink = make('a');
    coverLink.href = detail;
    coverLink.tabIndex = -1;
    coverLink.setAttribute('aria-hidden', 'true');
    if (book.cover_url) {
      const img = make('img', 'cover');
      img.src = book.cover_url;
      img.alt = '';
      img.loading = 'lazy';
      coverLink.append(img);
    } else {
      coverLink.append(make('div', 'cover cover-blank', book.title));
    }

    const title = make('h3');
    const titleLink = make('a', '', book.title);
    titleLink.href = detail;
    title.append(titleLink);

    const meta = make('div', 'meta');
    const avail = make('span');
    setAvail(avail, book.available_copies, book.total_copies);
    meta.append(make('span', 'tag', book.category), avail);

    article.append(coverLink, title, make('p', 'by', book.author), meta);

    if (role === 'student') {
      const btn = make('button', 'btn btn-sm btn-mint', 'Borrow');
      btn.type = 'button';
      btn.dataset.borrow = book.id;
      btn.disabled = book.available_copies < 1;
      article.append(btn);
    } else if (role === 'guest') {
      const login = make('a', 'btn btn-sm btn-ghost', 'Log in to borrow');
      login.href = grid.dataset.login;
      article.append(login);
    }
    return article;
  }

  function showEmpty(isEmpty) {
    let empty = document.getElementById('noResults');
    if (isEmpty && !empty) {
      empty = make('p', 'empty', 'No books match that search.');
      empty.id = 'noResults';
      grid.after(empty);
    } else if (!isEmpty && empty) {
      empty.remove();
    }
  }

  let controller = null;
  let typingTimer;

  async function search() {
    const params = new URLSearchParams();
    if (qInput.value.trim()) params.set('q', qInput.value.trim());
    if (catSelect.value !== '0') params.set('category', catSelect.value);

    if (controller) controller.abort();
    controller = new AbortController();
    countEl.textContent = 'Searching...';

    try {
      const res = await fetch(`${api}/books.php?${params}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Search failed.');

      grid.replaceChildren(...body.data.map(card));
      countEl.textContent = `${body.count} ${body.count === 1 ? 'book' : 'books'}`;
      showEmpty(body.count === 0);
      const query = params.toString();
      history.replaceState(null, '', query ? `?${query}` : location.pathname);
    } catch (err) {
      if (err.name === 'AbortError') return;
      countEl.textContent = 'Could not load books. Is the server running?';
    }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    search();
  });
  qInput.addEventListener('input', () => {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(search, 250);
  });
  catSelect.addEventListener('change', search);

  grid.addEventListener('click', async e => {
    const btn = e.target.closest('[data-borrow]');
    if (!btn) return;

    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Borrowing...';

    try {
      const res = await fetch(`${api}/loans.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf,
          Accept: 'application/json',
        },
        body: JSON.stringify({ book_id: Number(btn.dataset.borrow) }),
      });
      const body = await res.json();

      if (res.status === 401) {
        window.location.href = grid.dataset.login;
        return;
      }
      if (!res.ok) {
        toast(body.error || 'Could not borrow this book.', true);
        btn.textContent = label;
        btn.disabled = false;
        return;
      }

      const span = btn.closest('.book').querySelector('.avail');
      setAvail(span, body.data.available_copies, Number(span.dataset.total));
      btn.textContent = 'Borrowed';
      toast(`${body.data.title}. ${body.message}`);
    } catch (err) {
      toast('Network problem. Please try again.', true);
      btn.textContent = label;
      btn.disabled = false;
    }
  });
})();
