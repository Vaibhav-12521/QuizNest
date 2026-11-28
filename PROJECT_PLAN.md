# MCS3014 – Teachers Assessment 1: Project Plan

## 1. What the assignment asks for (summary)

Build a **small multi-page front-end web app** (HTML5 + CSS3 + JavaScript, no Bootstrap for layout,
jQuery allowed only for the jQuery part), then test it for **responsiveness, accessibility (WCAG/ARIA)
and XSS security**, and write a **1000–1500 word PDF report** with code snippets, captioned
screenshots and test results. Submit the PDF plus a zipped source folder or a GitHub link.

| Marks | Criteria |
|---|---|
| 4 | Working mandatory components (HTML5, CSS3, JS/DOM, AJAX, Web Storage, jQuery) |
| 2 | Responsive design + accessibility (with Lighthouse/WAVE before & after scores) |
| 1.5 | Form validation + XSS security testing |
| 1.5 | Report quality |
| 1 | Originality + viva/demo |

Note: the sheet says issued 09/10/2026 with a deadline of 30/09/2026, so the deadline comes
before the issue date. Check the actual deadline with the faculty member.

---

## 2. Recommended theme: (c) Restaurant menu with cart

**Suggested project: "Rasoi Junction – Regional Thali & Street-Food Ordering App"**
(Change the name and cuisine to something personal, like your home-state food, to keep it original.
Every student needs a different theme or content set.)

### Why this theme scores best
- **AJAX fits naturally.** The menu is loaded from `data/menu.json` with `fetch()`.
- **Both Web Storage types fit naturally.** The cart goes in `localStorage` (it survives a reload).
  The checkout form draft and the selected category filter go in `sessionStorage`.
- **Lots of dynamic DOM work.** Menu cards are built, the cart updates live, and totals are recalculated.
- **There is a real table.** The cart/order summary is an HTML `<table>`.
- **The form needs 6 or more input types.** The checkout/sign-up form covers that and a password field.
- **The demo is easy.** In the viva you can add items, reload, show the cart is still there, and run the XSS test.

---

## 3. Pages (multi-page)

| Page | File | Purpose |
|---|---|---|
| Home | `index.html` | Hero section, about the kitchen, promo **video**, opening-hours **table**, **SVG** logo |
| Menu | `menu.html` | Menu loaded with AJAX, search box, category filter, "Add to cart" |
| Cart | `cart.html` | Cart **table** (qty +/-, remove, totals), saved in localStorage |
| Checkout / Sign-up | `checkout.html` | Validated form: name, email, phone, password, date, time, number of guests, radio, checkbox, select, textarea |
| Feedback (optional) | `feedback.html` | Reviews shown with `textContent`, used for the XSS demo |

---

## 4. Mapping each mandatory component to a feature

| Component | How you implement it in this project |
|---|---|
| **Semantic HTML5** | `header`, `nav`, `main`, `section`, `article` (one per dish card), `footer`; opening-hours table + cart table; checkout form with `text`, `email`, `tel`, `password`, `date`, `time`, `number`, `radio`, `checkbox`, `select`; an SVG logo **and** a `<video>` or `<audio>` element |
| **CSS3 layout** | **Grid** for the menu cards (`repeat(auto-fill, minmax(220px,1fr))`); **Flexbox** for the navbar, footer and cart rows; media queries at `max-width: 600px` (mobile) and `min-width: 601px and max-width: 1024px` (tablet), with desktop as the default; DevTools box-model screenshot of a menu card |
| **JS, DOM & BOM** | Functions such as `renderMenu()`, `addToCart()` and `updateTotals()`; `createElement`/`appendChild` to build cards; event listeners. BOM: `window.innerWidth` / `resize`, `location.href` (redirect after checkout), `history.back()` ("Continue shopping" button), `navigator.onLine` (offline banner) |
| **Form validation** | Custom JS with `novalidate` on the form. Show red error messages under each field for empty fields, email regex, 10-digit phone regex, and password strength (8+ chars, upper, lower, digit, symbol) with a live strength meter. Wrap the submit logic in `try { … } catch (e) { … }` |
| **AJAX** | `fetch('data/menu.json')`, then render the cards. `.catch()` shows "Menu could not load – Retry" with a retry button. Test this by renaming the JSON file (screenshot for the report) |
| **Web Storage** | `localStorage`: cart and dark/light theme. `sessionStorage`: checkout form draft (auto-saved on input) and the last filter. Include a Cookies vs Web Storage comparison table in the report |
| **jQuery** | (1) `$('.faq-q').click()` with `slideToggle()` for the FAQ accordion; (2) `fadeIn()`/`fadeOut()` for the "Added to cart" toast; (3) DOM traversal `$(this).closest('article').find('.price')`; (4) a `.hover()` highlight effect |
| **Accessibility** | `aria-label` on icon buttons, `aria-live="polite"` on the cart count and error messages, `alt` on every image, a skip-to-content link, visible `:focus` outlines, every control usable with Tab and Enter, contrast of at least 4.5:1. Run **Lighthouse** before and after the fixes and record both scores |
| **Client-side security** | `sanitize()` function (escape `< > & " '` and trim). Render all user input (search term, review text, name in the confirmation) with **`textContent`**, never `innerHTML`. Demo: type `<img src=x onerror=alert('XSS')>` into the feedback box. With `innerHTML` the alert fires (before); with `textContent` it shows as plain text (after) |

---

## 5. Folder structure (already created)

```
MCS3014_TA1_Project/
├── index.html
├── menu.html
├── cart.html
├── checkout.html
├── feedback.html            (optional)
├── css/
│   └── style.css            (variables, grid, flex, media queries, dark theme)
├── js/
│   ├── main.js              (theme toggle, nav, BOM usage, cart count)
│   ├── menu.js              (fetch + render + search/filter)
│   ├── cart.js              (localStorage cart logic, table rendering)
│   ├── validation.js        (form validation, try-catch, sessionStorage draft)
│   ├── security.js          (sanitize(), XSS demo)
│   └── jquery-features.js   (accordion, toast, traversal)
├── data/
│   └── menu.json            (15–20 dishes: id, name, category, price, veg, image, alt)
├── assets/
│   ├── images/
│   └── media/               (short promo video or audio)
└── report/
    ├── screenshots/
    └── Report.pdf
```

---

## 6. Suggested `menu.json` shape

```json
[
  { "id": 1, "name": "Rajasthani Dal Baati", "category": "Thali", "price": 220,
    "veg": true, "image": "assets/images/dal-baati.jpg",
    "alt": "Three baked baatis with dal and churma in a brass plate" }
]
```

---

## 7. Report outline (1000–1500 words)

1. **Introduction**: theme, objectives, tools (VS Code, Chrome DevTools, Lighthouse, WAVE, Live Server)
2. **Design**: mobile and desktop wireframes (hand-drawn or Figma), folder structure, colour palette (with contrast ratios), fonts
3. **Implementation**: one subsection per component, each with a code snippet and a captioned screenshot
4. **Responsive testing**: screenshots at 375px, 768px and 1366px
5. **Accessibility audit**: Lighthouse/WAVE score before and after, plus a table of issues and fixes
6. **Security testing**: XSS payload, result before and after (screenshots)
7. **Challenges, learning outcomes, improvements**: for example, a backend in PHP or Node, or payment integration
8. **Conclusion & references**: T1, T3, R1, R2, MDN Web Docs, W3C WCAG 2.1, jQuery docs, and **any AI tool used (this is mandatory)**

---

## 8. Build order (about 5–6 days)

1. Day 1: HTML skeleton for all pages and `menu.json`
2. Day 2: CSS (Grid, Flex, media queries, theme variables)
3. Day 3: AJAX menu, search/filter, cart with localStorage
4. Day 4: Checkout validation, sessionStorage draft, jQuery features
5. Day 5: Accessibility pass (Lighthouse before, then fixes, then after) and XSS demo
6. Day 6: Screenshots and report write-up

### Viva tips
Be ready to explain:
- `textContent` vs `innerHTML`
- `localStorage` vs `sessionStorage` vs cookies
- Flexbox vs Grid
- How `fetch` handles errors (a 404 does **not** reject; you must check `response.ok`)
- What `aria-live` does

---

---

## 9. EASY + STRONG option: (e) Quiz & Feedback App (about 2–3 days)

**Suggested project: "QuizNest – Web Tech Quiz"**, a quiz on HTML, CSS and JS topics (fits the subject well).

**Why it's quick:** only 3 pages, the logic is simple (show question, check answer, add score), and there is no cart or price maths.

| Page | Contents |
|---|---|
| `index.html` | Sign-up form (name, email, phone, password, date of birth, level `select`, topic `radio`, terms `checkbox`), an **SVG** logo, and a "How to play" section |
| `quiz.html` | Questions loaded from `data/questions.json`, a timer, a progress bar, Next/Previous buttons |
| `result.html` | Score, a **leaderboard table**, a feedback form (`textarea` plus star rating) used for the XSS demo |

| Component | How it's covered |
|---|---|
| Semantic HTML5 | header/nav/main/section/article (one article per question)/footer, leaderboard table, sign-up form with 8 input types, SVG logo |
| CSS3 | **Grid** for the answer options (2×2 on desktop, 1 column on mobile); **Flexbox** for the nav, buttons and score card; 2 media queries |
| JS / DOM / BOM | `renderQuestion()`, `checkAnswer()`, `showResult()`; options built with `createElement`; `window.setInterval` for the timer; `location.href` to move to the result page; `navigator.userAgent` or `onLine` |
| Validation | Sign-up form: empty fields, email and phone regex, password strength meter, try-catch |
| AJAX | `fetch('data/questions.json')`, with a "Couldn't load questions – Retry" message if it fails |
| Web Storage | **localStorage**: leaderboard and dark mode. **sessionStorage**: current question index and answers (a reload resumes the quiz) and the user name |
| jQuery | `fadeIn()` for each new question, `slideToggle()` on the "Show answers review" list, `.closest()`/`.siblings()` to highlight the right or wrong option |
| Accessibility | Options are real `<button>`s (keyboard-friendly), `aria-live` on the timer and score, `role="progressbar"` with `aria-valuenow`, focus outlines |
| Security | The user's name and feedback are shown with `textContent`, plus a `sanitize()` function. XSS demo in the feedback box |

**Build order:** Day 1 HTML, JSON and CSS. Day 2 quiz logic, storage, validation and jQuery. Day 3 Lighthouse fixes, XSS demo, screenshots and report.

---

## 10. EASIEST option: (d) Personal Portfolio with Contact Form (about 2 days)

Pages: `index.html` (about you, skills **SVG** chart, education **table**), `projects.html`
(project cards loaded from `projects.json` with a tag filter), `contact.html`.
- **localStorage:** theme. **sessionStorage:** contact form draft.
- **jQuery:** skills accordion, project card fade-in, back-to-top button.

**Weakness:** a password field doesn't fit naturally. You would need a "Create account to download résumé"
form to justify it, and the app has less "functionality" to show in the viva. It's easier to build but scores a bit lower on originality.

---

### Alternatives if this theme is taken
- **(a) Workshop registration portal**: the password field is very natural here (account sign-up)
- **(e) Quiz app**: questions loaded from JSON and high scores saved in localStorage; the table requirement is weaker
