<?php
require __DIR__ . '/includes/bootstrap.php';

$q = trim((string) ($_GET['q'] ?? ''));
$categoryId = (int) ($_GET['category'] ?? 0);

$books = (new Book())->search($q, $categoryId);
$categories = (new Category())->all();
$user = current_user();
$role = $user['role'] ?? 'guest';

$pageTitle = 'Catalogue';
require __DIR__ . '/includes/header.php';
?>
<div class="page-head">
  <div>
    <h1>Book catalogue</h1>
    <p class="hint">Computer Department Library. Search by title, author or ISBN.</p>
  </div>
  <?php if ($role === 'admin'): ?>
    <a class="btn" href="<?= e(url('admin/book-form.php')) ?>">Add a book</a>
  <?php endif; ?>
</div>

<form class="filters paper" method="get" action="<?= e(url('index.php')) ?>" role="search" id="searchForm">
  <div class="field">
    <label for="q">Search</label>
    <input type="search" id="q" name="q" value="<?= e($q) ?>" placeholder="e.g. Silberschatz or networks" autocomplete="off">
  </div>
  <div class="field">
    <label for="category">Category</label>
    <select id="category" name="category">
      <option value="0">All categories</option>
      <?php foreach ($categories as $c): ?>
        <option value="<?= (int) $c['id'] ?>"<?= $categoryId === (int) $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option>
      <?php endforeach; ?>
    </select>
  </div>
  <button type="submit" class="btn btn-ghost">Search</button>
</form>

<p class="result-count" id="resultCount" aria-live="polite"><?= count($books) ?> <?= count($books) === 1 ? 'book' : 'books' ?></p>

<div class="books" id="catalogue" data-role="<?= e($role) ?>" data-login="<?= e(url('login.php')) ?>" data-book="<?= e(url('book.php')) ?>" data-api="<?= e(url('api')) ?>">
  <?php foreach ($books as $b): ?>
    <article class="book card" data-id="<?= (int) $b['id'] ?>">
      <a href="<?= e(url('book.php?id=' . (int) $b['id'])) ?>" tabindex="-1" aria-hidden="true">
        <?php if ($b['cover_file']): ?>
          <img class="cover" src="<?= e(cover_url($b['cover_file'])) ?>" alt="" loading="lazy">
        <?php else: ?>
          <div class="cover cover-blank"><?= e($b['title']) ?></div>
        <?php endif; ?>
      </a>
      <h3><a href="<?= e(url('book.php?id=' . (int) $b['id'])) ?>"><?= e($b['title']) ?></a></h3>
      <p class="by"><?= e($b['author']) ?></p>
      <div class="meta">
        <span class="tag"><?= e($b['category']) ?></span>
        <span class="avail <?= (int) $b['available_copies'] > 0 ? 'some' : 'none' ?>" data-total="<?= (int) $b['total_copies'] ?>"><?= (int) $b['available_copies'] ?> of <?= (int) $b['total_copies'] ?> free</span>
      </div>
      <?php if ($role === 'student'): ?>
        <button type="button" class="btn btn-sm btn-mint" data-borrow="<?= (int) $b['id'] ?>"<?= (int) $b['available_copies'] < 1 ? ' disabled' : '' ?>>Borrow</button>
      <?php elseif ($role === 'guest'): ?>
        <a class="btn btn-sm btn-ghost" href="<?= e(url('login.php')) ?>">Log in to borrow</a>
      <?php endif; ?>
    </article>
  <?php endforeach; ?>
</div>
<?php if (!$books): ?>
  <p class="empty" id="noResults">No books match that search.</p>
<?php endif; ?>
<?php require __DIR__ . '/includes/footer.php'; ?>
