# QuizNest – Web Tech Quiz (MCS3014 · Teachers Assessment 1)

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
| `index.html` | Home page, topics table, sign-up form (9 input types), FAQ, SVG logo and illustration |
| `quiz.html` | Timed quiz loaded with AJAX |
| `result.html` | Score, answer review, leaderboard table, feedback form, XSS demo |
| `css/style.css` | Design tokens, dark theme, Flexbox and Grid, 2 media queries, reduced motion |
| `js/common.js` | Storage wrapper, `sanitizeText()`, `el()` DOM helper, theme, navigation, BOM |
| `js/validation.js` | Sign-up validation, password strength, try-catch, sessionStorage draft |
| `js/quiz.js` | `fetch()` call, rendering, timer, keyboard shortcuts, resume, leaderboard save |
| `js/result.js` | Result rendering, leaderboard, feedback, innerHTML vs textContent demo |
| `js/jquery-features.js` | All jQuery features (5) |
| `data/questions.json` | 24 questions (8 HTML, 8 CSS, 8 JS) |

## Where each requirement is implemented (use this for the report)

| Requirement | Where |
|---|---|
| Semantic tags | `header`, `nav`, `main`, `section`, `article`, `footer` on all pages |
| Table | Topics table in `index.html`; leaderboard in `result.html` |
| 6+ input types | text, email, tel, password, date, select, number, radio, checkbox (sign-up form) |
| SVG | Logo plus hero illustration (`index.html`); score ring (`result.html`) |
| Flexbox | `.nav-bar`, `.btn-row`, `.quiz-top`, `.result-hero`, `.site-footer` |
| Grid | `.hero`, `.feature-grid`, `.form-layout`, `.options` (2×2 to 1 column), `.layout-2` |
| Media queries | `style.css` section 16: mobile `max-width: 600px`, tablet `601px–1024px` |
| DOM creation | `el()` in `common.js`; `render()` in `quiz.js`; `renderBoard()` in `result.js` |
| BOM objects | `window` (setInterval, confirm, resize, matchMedia), `location` (href, pathname, protocol), `history.back()`, `navigator` (onLine, language, cookieEnabled) |
| Validation | `validation.js`: empty fields, email regex, phone regex, password strength, date, range |
| try-catch | Sign-up submit, feedback submit, quiz finish, Storage wrapper |
| AJAX | `loadQuestions()` in `quiz.js`: checks `response.ok`, shows Retry panel on failure |
| localStorage | Theme (`qn-theme`), leaderboard (`qn-leaderboard`), feedback (`qn-feedback`) |
| sessionStorage | Player (`qn-player`), quiz progress (`qn-quiz-state`), form draft, last result |
| jQuery | `slideToggle` (FAQ, review), `fadeTo` (question swap), `closest`/`siblings`/`find` (option highlight), `fadeIn`/`fadeOut` (toast) |
| ARIA | `aria-live`, `aria-invalid`, `aria-describedby`, `aria-expanded`, `role="progressbar"`, `role="radiogroup"`, skip link |
| Keyboard | Keys 1–4 and arrow keys in the quiz, Esc closes the mobile menu, visible `:focus-visible` outlines |
| XSS | `result.html`: **Insert test payload**, then **Preview with innerHTML** (alert fires), then **Preview with textContent** (shown as text) |

## Testing checklist (take screenshots for the report)

1. Submit the empty form: 8 error messages appear.
2. Enter a bad email, a bad phone number and the password `abc`: format errors appear and the strength meter shows "Very weak".
3. Fill the form correctly: you are redirected to the quiz page.
4. Refresh mid-quiz: you resume on the same question with the same time left.
5. Rename `data/questions.json` temporarily: the error panel and Retry button appear.
6. DevTools → Application tab: show the localStorage and sessionStorage keys.
7. DevTools → Elements → Computed: take a box-model screenshot of `.question-card`.
8. DevTools device toolbar: take screenshots at 375px, 768px and 1366px.
9. Lighthouse → Accessibility: record the score, fix issues, then record it again (see note below).
10. Run the XSS test, taking before and after screenshots.

**Lighthouse "before" score:** the app is already built to be accessible, so you need a genuine "before" to compare against. One option is to temporarily remove an `alt` or `aria-label`, or lower a text colour's contrast. Run Lighthouse, restore it, then run Lighthouse again. Explain what you did honestly in the report.

## Cookies vs Web Storage (for the report)

| | Cookies | localStorage | sessionStorage |
|---|---|---|---|
| Size | About 4 KB | About 5–10 MB | About 5–10 MB |
| Sent to server | With every request | Never | Never |
| Lifetime | Until expiry date | Until cleared | Until the tab closes |
| Access | JS and server | JS only (same origin) | JS only (same tab) |
| Used here for | — | Theme, leaderboard, feedback | Player, quiz progress, draft |

## Design notes

The UI follows Emil Kowalski's design-engineering guidelines (github.com/emilkowalski/skills):

- Custom `ease-out` curves, with UI motion kept under 300ms.
- Only `transform` and `opacity` are animated. For example, the progress bar uses `scaleX`, not `width`.
- Buttons scale to `scale(0.97)` when pressed.
- Hover effects only apply on mouse and trackpad devices (`@media (hover: hover)`).
- Keyboard navigation in the quiz is not animated.
- `prefers-reduced-motion` is respected.
- Timer and score digits use tabular numbers so they don't jitter.
- Cards use a soft shadow ring instead of a solid border.
- Inputs use a 16px font so iPhones don't zoom in on focus.

## Acknowledgement

The assignment requires any AI tool to be acknowledged in the references. Parts of this code were generated with Claude (Anthropic) and reviewed by the student. jQuery 3.7.1 is © OpenJS Foundation (MIT licence).
