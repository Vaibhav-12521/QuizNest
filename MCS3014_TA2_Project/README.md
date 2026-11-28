# DeptLib: Computer Department Library

MCS3014 Teachers Assessment 2. A library system for the computer department, built with PHP 8, MySQL (MariaDB) and PDO, running on XAMPP.

- **Students** register, search the catalogue, borrow books and see their loans and fines.
- **The librarian (admin)** adds, edits and deletes books with cover images, issues books to students and marks them returned.
- **Loans:** each loan lasts 14 days. Returning late costs Rs 2 per day, and a student can hold at most 3 books at a time.

## Setup on XAMPP

1. Install XAMPP with PHP 8.1 or newer. Start **Apache** and **MySQL** from the XAMPP Control Panel.
2. Copy this folder to `C:\xampp\htdocs\MCS3014_TA2_Project`.
3. Open http://localhost/phpmyadmin, go to the **Import** tab and import `database/deptlib.sql`. This creates the `deptlib` database with sample data.
   - You can also run it from a command prompt: `C:\xampp\mysql\bin\mysql -u root < database\deptlib.sql`
4. Open http://localhost/MCS3014_TA2_Project/

`config.php` uses the default XAMPP login (`root` with no password, port 3306). If yours is different, create a `config.local.php` with only the values that differ:

```php
<?php
return ['db' => ['pass' => 'your-password']];
```

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Librarian | admin@deptlib.local | Admin@123 |
| Student | ravi@deptlib.local | Student@123 |
| Student | priya@deptlib.local | Student@123 |

## Folder structure

```
MCS3014_TA2_Project/
  index.php            catalogue with live search (AJAX)
  book.php             book details, borrow form
  my-loans.php         student's loans and fines
  login.php  register.php  logout.php
  admin/books.php      list and delete books
  admin/book-form.php  add / edit a book, cover upload
  admin/loans.php      issue and return (transactions)
  api/books.php        GET list / one, POST create
  api/loans.php        GET my loans, POST borrow
  src/                 classes: Database, Model, User, Book, Category, Loan, CoverUpload, exceptions
  includes/            bootstrap, helpers, header, footer, error page
  assets/              css, js, font
  uploads/covers/      uploaded cover images (scripts blocked by .htaccess)
  database/deptlib.sql CREATE TABLE and sample INSERTs
```

## Database design

```mermaid
erDiagram
    USERS ||--o{ LOANS : borrows
    BOOKS ||--o{ LOANS : "is lent in"
    CATEGORIES ||--o{ BOOKS : groups
    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar roll_no UK
        varchar password_hash
        enum role
        datetime created_at
    }
    CATEGORIES {
        int id PK
        varchar name UK
    }
    BOOKS {
        int id PK
        varchar isbn UK
        varchar title
        varchar author
        int category_id FK
        smallint published_year
        tinyint total_copies
        tinyint available_copies
        varchar cover_file
        datetime created_at
    }
    LOANS {
        int id PK
        int book_id FK
        int user_id FK
        datetime issued_at
        date due_date
        datetime returned_at
        decimal fine
    }
```

**Why this is in 3NF:**

- **1NF:** every column holds one value. Categories are a separate table instead of a list inside `books`.
- **2NF:** every table has a single-column primary key, so no column can depend on only part of a key.
- **3NF:** no non-key column depends on another non-key column.
  - The category name lives only in `categories`. `books` stores `category_id`.
  - Student details live only in `users`. `loans` stores `user_id`.
  - A loan's status (on loan, overdue, returned) is not stored, because it can be worked out from `returned_at` and `due_date`.
- **Foreign keys:**
  - Deleting a book deletes its loan history. The app blocks this while the book is out on loan.
  - A category that still has books cannot be deleted.

## How each requirement is covered

| Requirement | Where |
|---|---|
| At least 2 classes with inheritance | `src/Model.php` is an abstract base class with `find`, `count` and `delete`. `User`, `Book`, `Category` and `Loan` extend it. `Book::delete` overrides the parent and calls `parent::delete`. `ValidationException` extends `Exception`. |
| Exception handling | `try`/`catch` in every form handler, around the transactions in `Loan`, and a global handler in `includes/bootstrap.php`. |
| PDO prepared statements | Every query with user input uses `prepare` + `execute`. `ATTR_EMULATE_PREPARES` is off (`src/Database.php`). |
| Full CRUD on books | Create and update: `admin/book-form.php`. Read: `index.php`, `book.php`, `admin/books.php`. Delete: `admin/books.php`. |
| Transaction | `Loan::issue()` and `Loan::returnBook()`: `beginTransaction`, `SELECT ... FOR UPDATE`, insert/update, `commit`, and `rollBack` on any error. |
| Password hashing | `password_hash()` in `User::register`, `password_verify()` in `User::authenticate`. |
| Sessions | `session_start()` in bootstrap with HttpOnly and SameSite cookies. `session_regenerate_id(true)` on login. Logout clears `$_SESSION`, expires the cookie and calls `session_destroy()`. |
| Roles | `require_login()` and `require_admin()` in `includes/helpers.php`. Students get a 403 page on admin pages. |
| Form processing | Server-side validation in `User` and `Book`. Sticky values and per-field errors on the register and book forms. Success and error flash messages. |
| `$_GET`, `$_POST`, `$_SERVER` | `$_GET` for search, category and ids. `$_POST` for all forms. `$_SERVER['REQUEST_METHOD']`, `PHP_SELF`, `REQUEST_URI`, `HTTP_X_CSRF_TOKEN` and `SCRIPT_NAME`. |
| File upload | `src/CoverUpload.php`. It checks the upload error code, enforces a 2 MB limit, checks the real MIME type with `finfo`, confirms it is an image with `getimagesize`, gives it a random name like `cover_<20 hex>.png`, saves it with `move_uploaded_file` and shows it in the catalogue. |
| Cookie | "Remember my email" on the login page sets `deptlib_email` for 30 days with `httponly` and `samesite=Lax`. |
| REST API + AJAX | `api/books.php` and `api/loans.php`, used by `assets/js/app.js` with `fetch()`. |
| Security | See the security tests below. |
| Git | At least 5 commits. Run `git log --oneline` for the screenshot. |

## API documentation

All responses are JSON. Errors look like `{"error": "message"}`.

| Method | URL | Who | Success | Errors |
|---|---|---|---|---|
| GET | `api/books.php?q=java&category=1` | anyone | 200 list | 400 search too long |
| GET | `api/books.php?id=4` | anyone | 200 one book | 404 |
| POST | `api/books.php` | librarian | 201 + `Location` header | 401, 403, 422 |
| GET | `api/loans.php` | logged in | 200 your loans | 401 |
| POST | `api/loans.php` | student | 201 | 400, 401, 403, 404, 409, 422 |
| other methods | either URL | | | 405 with an `Allow: GET, POST` header |

POST requests need the session cookie and an `X-CSRF-Token` header. The token is in `<meta name="csrf-token">` on every page.

**GET list**

```
GET /MCS3014_TA2_Project/api/books.php?q=data
```
```json
{
  "count": 1,
  "data": [{
    "id": 4, "isbn": "9780073523323", "title": "Database System Concepts",
    "author": "Silberschatz, Korth, Sudarshan", "category": "Databases",
    "published_year": 2010, "total_copies": 4, "available_copies": 3, "cover_url": null
  }]
}
```

**POST borrow**

```
POST /MCS3014_TA2_Project/api/loans.php
Content-Type: application/json
X-CSRF-Token: <token>

{"book_id": 2}
```
```json
201 Created
{"data": {"loan_id": 5, "book_id": 2, "title": "Clean Code", "due_date": "2026-12-12", "available_copies": 1},
 "message": "Borrowed. Due back 12 Dec 2026."}
```

Borrowing the same book again returns `409 {"error": "This account already has a copy of this book."}`.

**POST create book (librarian)**

```
POST /MCS3014_TA2_Project/api/books.php
Content-Type: application/json
X-CSRF-Token: <token>

{"isbn": "9780131103627", "title": "The C Programming Language", "author": "Kernighan, Ritchie",
 "category_id": 1, "published_year": 1988, "total_copies": 2}
```

The response is `201` with the new book and a `Location: .../api/books.php?id=11` header. Missing fields return `422` with an `errors` object listing each field.

## Security tests (run only on your own local copy)

| Attack | Where | Result | What stops it |
|---|---|---|---|
| `' OR 1=1 -- ` as email and `' OR '1'='1` as password | login.php | "Email or password is wrong." | Prepared statement in `User::findByEmail`; the input is only ever data, never SQL |
| `' OR 1=1 --` in the search box | index.php, api/books.php | Searches for that text and finds 0 books | Bound `LIKE` parameters in `Book::search` |
| `<script>alert(1)</script>` as a name | register.php | Shown as text in the sticky field, nothing runs | `e()` (htmlspecialchars with ENT_QUOTES) on every output |
| `<img src=x onerror=alert("xss")>` as a book title | admin/book-form.php | Saved, but shows as plain text in the catalogue and in API-rendered cards | `e()` in PHP; `textContent` in `app.js` |
| Form posted without the hidden `csrf` field, or with a wrong one | any form | 403 "Request blocked" | `require_csrf()` with `hash_equals` |
| API POST without `X-CSRF-Token` | api/loans.php | `403 Missing or invalid CSRF token.` | `csrf_valid()` check in the API |
| PHP file renamed to `evil.png` and uploaded as a cover | admin/book-form.php | "Only JPG, PNG or WebP images are allowed." | `finfo` MIME check + `getimagesize`; random file name; `uploads/.htaccess` blocks scripts |
| Student opens `admin/books.php` | | 403 "Admins only" | `require_admin()` |
| Student posts to `api/books.php` | | `403` | Role check in the API |
| Logged-out user opens `my-loans.php` | | Redirected to login | `require_login()` |
| Session fixation | login | Session id changes after login | `session_regenerate_id(true)` |

**Sample curl command for the CSRF test** (copy the session cookie from your browser's DevTools):

```
curl -i -X POST -H "Content-Type: application/json" -b "deptlib_session=<id>" -d "{\"book_id\":2}" http://localhost/MCS3014_TA2_Project/api/loans.php
```

**Other protections:**

- `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy` headers are sent on every response.
- `.htaccess` files block direct access to `src/`, `includes/`, `database/` and the config files.

## Sessions vs cookies

| | Session | Cookie |
|---|---|---|
| Stored | On the server (PHP session files) | In the browser |
| Browser keeps | Only a random id (`deptlib_session`) | The value itself |
| Lifetime here | Until logout or the browser closes | 30 days (`deptlib_email`) |
| Used for | Who is logged in, role, CSRF token, flash messages | Pre-filling the email on the login page |
| Safe for secrets | Yes | No, so only the email is stored, never the password |

Both cookies are `HttpOnly`, so JavaScript cannot read them, and `SameSite=Lax`.

## Acknowledgements

- PHP Manual (PDO, password_hash, sessions, file uploads)
- OWASP Top 10 and the OWASP cheat sheets for CSRF, XSS and SQL injection
- Patrick Hand font, SIL Open Font License
- Visual style based on the paper cutout style from github.com/illodev/drawn-by-code
- Parts of this code were written with help from Claude (Anthropic)
