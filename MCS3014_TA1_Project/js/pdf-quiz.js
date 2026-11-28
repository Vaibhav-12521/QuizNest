(function () {
  'use strict';

  const MAX_MB = 15;
  const MAX_PAGES = 40;
  const MAX_QUESTIONS = 20;

  const STOP = new Set((
    'a an the and or but if then else when while of to in on at by for with from into onto over under about as ' +
    'is are was were be been being this that these those it its their there here which who whom whose what where ' +
    'why how not no yes can could should would will shall may might must do does did done has have had having than ' +
    'so such very also more most less least many much each every some any all both either neither one two three four ' +
    'five six seven eight nine ten first second other others another same own only just even still yet too out up ' +
    'down off again once our ours your yours his her hers him she he they them we you me my mine us use used using ' +
    'make made like well within without between because however therefore thus while where after before during ' +
    'since until upon page figure table chapter section example examples called known based given following'
  ).split(' '));

  const state = { status: 'idle', questions: [], fileName: '', message: '' };

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'js/vendor/pdf.min.js';
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error('The PDF reader could not be loaded.'));
      document.head.appendChild(script);
    });
  }

  async function extractText(file) {
    const pdfjs = await loadPdfJs();
    const data = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data }).promise;
    const pages = Math.min(pdf.numPages, MAX_PAGES);
    let text = '';
    for (let i = 1; i <= pages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('') + '\n';
    }
    return { text, pages: pdf.numPages };
  }

  function splitSentences(text) {
    const flat = text
      .replace(/-\n(?=[a-z])/g, '')
      .replace(/[•●▪]/g, '. ')
      .replace(/\s+/g, ' ');
    return (flat.match(/[^.!?]+[.!?]+/g) || [])
      .map(s => s.trim())
      .filter(s => {
        const words = s.split(' ').length;
        return words >= 7 && words <= 40 && s.length <= 240 && !/https?:|www\./i.test(s) && /[a-z]/.test(s);
      });
  }

  function words(sentence) {
    return sentence.match(/[A-Za-z][A-Za-z0-9+#]*(?:[-'][A-Za-z0-9]+)*/g) || [];
  }

  function isTerm(word) {
    return word.length >= 4 && !STOP.has(word.toLowerCase()) && !/^\d+$/.test(word);
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function sameRoot(a, b) {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    const n = Math.min(x.length, y.length, 5);
    return x.slice(0, n) === y.slice(0, n);
  }

  function buildQuestions(text) {
    const sentences = splitSentences(text);
    const freq = new Map();
    const pool = new Map();

    sentences.forEach(s => words(s).forEach(w => {
      const key = w.toLowerCase();
      freq.set(key, (freq.get(key) || 0) + 1);
      if (isTerm(w) && !pool.has(key)) pool.set(key, w);
    }));
    const terms = [...pool.values()];

    function score(word, index) {
      let points = Math.min(word.length, 12);
      const f = freq.get(word.toLowerCase());
      if (f >= 2 && f <= 8) points += 4;
      if (index > 0 && /^[A-Z]/.test(word)) points += 3;
      if (/[0-9+#-]/.test(word) || /[a-z][A-Z]/.test(word)) points += 2;
      return points;
    }

    function distractorsFor(answer, sentence) {
      const lower = sentence.toLowerCase();
      const capital = /^[A-Z]/.test(answer);
      return shuffle(terms)
        .filter(t => !sameRoot(t, answer) && !lower.includes(t.toLowerCase()))
        .filter(t => /^[A-Z]/.test(t) === capital)
        .sort((a, b) => Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length))
        .slice(0, 12)
        .reduce((picked, t) => {
          if (picked.length < 3 && !picked.some(p => sameRoot(p, t))) picked.push(t);
          return picked;
        }, []);
    }

    const used = new Set();
    const made = [];
    sentences.forEach(sentence => {
      const list = words(sentence);
      let best = null;
      let bestScore = 0;
      list.forEach((w, i) => {
        if (!isTerm(w) || used.has(w.toLowerCase())) return;
        const s = score(w, i);
        if (s > bestScore) { best = w; bestScore = s; }
      });
      if (!best) return;

      const pattern = new RegExp('(^|[^A-Za-z0-9])' + escapeRe(best) + '(?=$|[^A-Za-z0-9])', 'g');
      const blanked = sentence.replace(pattern, '$1_____');
      if (blanked === sentence || blanked.toLowerCase().includes(best.toLowerCase())) return;

      const wrong = distractorsFor(best, sentence);
      if (wrong.length < 3) return;

      const options = shuffle([best, ...wrong]);
      used.add(best.toLowerCase());
      made.push({
        question: blanked,
        options,
        answer: options.indexOf(best),
        explanation: 'From your PDF: "' + sentence + '"'
      });
    });

    let chosen = made;
    if (made.length > MAX_QUESTIONS) {
      const step = made.length / MAX_QUESTIONS;
      chosen = Array.from({ length: MAX_QUESTIONS }, (_, i) => made[Math.floor(i * step)]);
    }
    return chosen.map((q, i) => Object.assign({ id: 1000 + i, topic: 'pdf' }, q));
  }

  async function readFile(file) {
    if (!file) throw new Error('Choose a PDF file.');
    const looksPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!looksPdf) throw new Error('That file is not a PDF.');
    if (file.size > MAX_MB * 1024 * 1024) throw new Error('That PDF is over ' + MAX_MB + ' MB. Try a smaller one.');

    const { text, pages } = await extractText(file);
    if (text.replace(/\s/g, '').length < 200) {
      throw new Error('No readable text found. Scanned PDFs (photos of pages) will not work.');
    }
    const questions = buildQuestions(text);
    if (questions.length < 4) {
      throw new Error('Could not make enough questions from this PDF. Try one with more full sentences.');
    }
    return { questions, pages };
  }

  function initUpload() {
    const field = document.getElementById('pdfField');
    const input = document.getElementById('pdfFile');
    const zone = document.getElementById('dropzone');
    const status = document.getElementById('pdfStatus');
    const form = document.getElementById('signupForm');
    if (!field || !input || !form) return;

    function toggleField() {
      const picked = form.querySelector('input[name="topic"]:checked');
      field.hidden = !(picked && picked.value === 'pdf');
    }

    async function handle(file) {
      state.status = 'reading';
      state.questions = [];
      state.fileName = file ? file.name : '';
      state.message = '';
      zone.classList.remove('is-ready', 'is-error');
      zone.classList.add('is-busy');
      status.textContent = 'Reading ' + (file ? file.name : 'file') + '...';
      try {
        const { questions, pages } = await readFile(file);
        state.status = 'ready';
        state.questions = questions;
        status.textContent = file.name + ': ' + pages + (pages === 1 ? ' page' : ' pages') +
          ', ' + questions.length + ' questions ready.';
        zone.classList.add('is-ready');
      } catch (err) {
        console.error(err);
        state.status = 'error';
        state.message = err.message || 'Something went wrong reading that PDF.';
        status.textContent = '';
        zone.classList.add('is-error');
      } finally {
        zone.classList.remove('is-busy');
        input.dispatchEvent(new CustomEvent('pdfread', { bubbles: true }));
      }
    }

    form.addEventListener('change', e => {
      if (e.target.name === 'topic') toggleField();
    });
    input.addEventListener('change', () => {
      if (input.files && input.files[0]) handle(input.files[0]);
    });

    ['dragenter', 'dragover'].forEach(type => zone.addEventListener(type, e => {
      e.preventDefault();
      zone.classList.add('is-over');
    }));
    ['dragleave', 'drop'].forEach(type => zone.addEventListener(type, () => zone.classList.remove('is-over')));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handle(file);
    });

    toggleField();
  }

  window.PdfQuiz = { state, buildQuestions, readFile };
  document.addEventListener('DOMContentLoaded', initUpload);
})();
