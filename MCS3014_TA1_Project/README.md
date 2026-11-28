# QuizNest, Web Tech Quiz (MCS3014 · Teachers Assessment 1)

A multi-page front-end quiz app built with HTML5, CSS3, JavaScript and jQuery. It uses no CSS framework.

## How to run

`fetch()` does not work when a page is opened directly as `file://`, so run the app from a local server:

- **VS Code:** right-click `index.html` and choose **Open with Live Server**.
- **Python:** run `python -m http.server 5500` in this folder, then open http://localhost:5500
- **Node:** run `npx serve .`

If you open the file directly anyway, the quiz page shows a friendly "couldn't load questions" panel with a hint. This also demonstrates the graceful-failure requirement.

## Files

| File | Purpose |
|---|---|
| `index.html` | Hero with a short sign-up form (6 input types), topics table, FAQ sticky notes, SVG logo and paper collage |
| `quiz.html` | Timed quiz loaded with AJAX |
| `result.html` | Score, answer review, leaderboard table, feedback form, XSS demo |
| `css/style.css` | Design tokens, dark theme, Flexbox and Grid, 2 media queries, reduced motion |
| `js/common.js` | Storage wrapper, `sanitizeText()`, `el()` DOM helper, theme, navigation, BOM |
| `js/validation.js` | Sign-up validation, password strength, try-catch, sessionStorage draft |
| `js/quiz.js` | `fetch()` call, rendering, timer, keyboard shortcuts, resume, leaderboard save |
| `js/result.js` | Result rendering, leaderboard, feedback, innerHTML vs textContent demo |
| `js/jquery-features.js` | All jQuery features (5) |
| `js/pdf-quiz.js` | Reads an uploaded PDF with pdf.js and turns its sentences into fill in the blank questions |
| `data/questions.json` | 24 questions (8 HTML, 8 CSS, 8 JS) |
| `js/vendor/` | jQuery 3.7.1 and pdf.js 3.11.174 (kept locally so the app works offline) |

## Where each requirement is implemented (use this for the report)

| Requirement | Where |
|---|---|
| Semantic tags | `header`, `nav`, `main`, `section`, `article`, `footer` on all pages |
| Table | Topics table in `index.html`; leaderboard in `result.html` |
| 6+ input types | text, email, tel, password, radio, range and file (sign-up form); radio and textarea in the feedback form |
| SVG | Logo, paper collage and torn-paper SVG filters (`index.html`); score ring (`result.html`) |
| Flexbox | `.nav-bar`, `.btn-row`, `.quiz-top`, `.result-hero`, `.site-footer` |
| Grid | `.hero`, `.feature-grid`, `.form-layout`, `.options` (2×2 to 1 column), `.layout-2` |
| Media queries | `style.css` section 16: mobile `max-width: 600px`, tablet `601px-1024px` |
| DOM creation | `el()` in `common.js`; `render()` in `quiz.js`; `renderBoard()` in `result.js` |
| BOM objects | `window` (setInterval, confirm, resize, matchMedia), `location` (href, pathname, protocol), `history.back()`, `navigator` (onLine, language, cookieEnabled) |
| Validation | `validation.js`: empty fields, email regex, phone regex, password strength, topic, question range |
| try-catch | Sign-up submit, feedback submit, quiz finish, Storage wrapper |
| AJAX | `loadQuestions()` in `quiz.js`: checks `response.ok`, shows Retry panel on failure |
| localStorage | Theme (`qn-theme`), leaderboard (`qn-leaderboard`), feedback (`qn-feedback`) |
| sessionStorage | Player (`qn-player`), quiz progress (`qn-quiz-state`), form draft, last result |
| jQuery | `slideToggle` (FAQ, review), `fadeTo` (question swap), `closest`/`siblings`/`find` (option highlight), `fadeIn`/`fadeOut` (toast) |
| ARIA | `aria-live`, `aria-invalid`, `aria-describedby`, `aria-expanded`, `role="progressbar"`, `role="radiogroup"`, skip link |
| Keyboard | Keys 1-4 and arrow keys in the quiz, Esc closes the mobile menu, visible `:focus-visible` outlines |
| XSS | `result.html`: **Insert test payload**, then **Preview with innerHTML** (alert fires), then **Preview with textContent** (shown as text) |

## Testing checklist (take screenshots for the report)

1. Submit the empty form: 5 error messages appear (name, email, mobile, password, topic).
2. Enter a bad email, a bad phone number and the password `abc`: format errors appear and the strength meter shows "Very weak".
3. Fill the form correctly: you are redirected to the quiz page.
4. Refresh mid-quiz: you resume on the same question with the same time left.
5. Rename `data/questions.json` temporarily: the error panel and Retry button appear.
6. DevTools to Application tab: show the localStorage and sessionStorage keys.
7. DevTools to Elements to Computed: take a box-model screenshot of `.question-card`.
8. DevTools device toolbar: take screenshots at 375px, 768px and 1366px.
9. Lighthouse to Accessibility: record the score, fix issues, then record it again (see note below).
10. Run the XSS test, taking before and after screenshots.

**Lighthouse "before" score:** the app is already built to be accessible, so you need a genuine "before" to compare against. One option is to temporarily remove an `alt` or `aria-label`, or lower a text colour's contrast. Run Lighthouse, restore it, then run Lighthouse again. Explain what you did honestly in the report.

## Cookies vs Web Storage (for the report)

| | Cookies | localStorage | sessionStorage |
|---|---|---|---|
| Size | About 4 KB | About 5-10 MB | About 5-10 MB |
| Sent to server | With every request | Never | Never |
| Lifetime | Until expiry date | Until cleared | Until the tab closes |
| Access | JS and server | JS only (same origin) | JS only (same tab) |
| Used here for | , | Theme, leaderboard, feedback | Player, quiz progress, draft |

## PDF quiz

Pick **My PDF** as the topic and upload a PDF (or drag it onto the box).

1. pdf.js reads the text of up to 40 pages. This all happens in the browser, and the file is never uploaded anywhere.
2. The text is split into sentences. For each sentence the app picks one key term, using word length, how often the word appears, and whether it is capitalised or technical.
3. The key term is replaced with a blank. The three wrong options are other key terms from the same PDF with a similar length.
4. Up to 20 questions are kept, spread across the whole document. They are stored in sessionStorage and used by the normal quiz page, so the timer, question map, review and leaderboard all work the same way.

Scanned PDFs have no text layer, so the app shows an error for them. Very short PDFs also show an error if fewer than 4 questions can be made.

## Design notes

The look is based on the paper cutout style from github.com/illodev/drawn-by-code. All the colours and sizes are CSS variables at the top of `css/style.css`.

- Cards, buttons and notes are torn paper. They have a white edge and a small shadow that always falls down and to the right. The torn edge comes from two SVG filters (`#torn` and `#torn-fine`).
- The colours are warm ink `#2b2420` (instead of pure black), cream paper, orange `#f2643c`, mint `#6cc9a1` and yellow.
  - Light mode is the default, with a cream wallpaper background.
  - Dark mode uses a charcoal background, and the paper pieces stay the same.
- Patrick Hand is used for headings and labels. It is stored in `assets/fonts`, so it works offline.
- Animations only use transform and opacity, and they are turned off when the user has reduced motion switched on.
- Breakpoints: 320, 481, 600, 768, 1024, 1440 and 1920 px.

## Acknowledgement

The assignment requires any AI tool to be acknowledged in the references. Parts of this code were written with help from Claude (Anthropic). jQuery 3.7.1 is by the OpenJS Foundation (MIT licence). pdf.js 3.11.174 is by Mozilla (Apache 2.0 licence). Patrick Hand font is under the SIL Open Font License. The visual style is based on github.com/illodev/drawn-by-code.
