<?php
require __DIR__ . '/includes/bootstrap.php';

$id = (int) ($_GET['id'] ?? 0);
$books = new Book();
$book = $books->findWithCategory($id);

if (!$book) {
    http_response_code(404);
    $pageTitle = 'Not found';
    $errorMessage = 'That book is not in the catalogue.';
    require APP_ROOT . '/includes/error.php';
    exit;
}

$user = current_user();

if (is_post()) {
    $user = require_login();
    require_csrf();
    if ($user['role'] !== 'student') {
        flash('error', 'Librarians issue books from the Issue & return page.');
    } else {
        try {
            $loan = (new Loan(rules()))->issue($id, $user['id']);
            flash('success', 'Borrowed "' . $loan['title'] . '". Please return it by ' . nice_date($loan['due_date']) . '.');
            redirect('my-loans.php');
        } catch (LoanException $e) {
            flash('error', $e->getMessage());
        }
    }
    redirect('book.php?id=' . $id);
}

$pageTitle = $book['title'];
require __DIR__ . '/includes/header.php';
?>
<p><a href="<?= e(url('index.php')) ?>">Back to catalogue</a></p>
<article class="card detail">
  <div>
    <?php if ($book['cover_file']): ?>
      <img class="cover" src="<?= e(cover_url($book['cover_file'])) ?>" alt="Cover of <?= e($book['title']) ?>">
    <?php else: ?>
      <div class="cover cover-blank"><?= e($book['title']) ?></div>
    <?php endif; ?>
  </div>
  <div>
    <h1><?= e($book['title']) ?></h1>
    <p class="by"><?= e($book['author']) ?></p>
    <dl class="facts">
      <dt>Category</dt><dd><?= e($book['category']) ?></dd>
      <dt>ISBN</dt><dd><?= e($book['isbn']) ?></dd>
      <dt>Published</dt><dd><?= $book['published_year'] ? (int) $book['published_year'] : 'Not recorded' ?></dd>
      <dt>Copies</dt><dd><?= (int) $book['available_copies'] ?> of <?= (int) $book['total_copies'] ?> on the shelf</dd>
    </dl>

    <?php if (!$user): ?>
      <a class="btn" href="<?= e(url('login.php')) ?>">Log in to borrow</a>
    <?php elseif ($user['role'] === 'student'): ?>
      <form method="post" action="<?= e(url('book.php?id=' . $id)) ?>">
        <?= csrf_field() ?>
        <button type="submit" class="btn btn-mint"<?= (int) $book['available_copies'] < 1 ? ' disabled' : '' ?>>
          <?= (int) $book['available_copies'] > 0 ? 'Borrow for ' . (int) rules()['loan_days'] . ' days' : 'No copies left' ?>
        </button>
      </form>
    <?php else: ?>
      <div class="actions">
        <a class="btn" href="<?= e(url('admin/book-form.php?id=' . $id)) ?>">Edit this book</a>
        <a class="btn btn-ghost" href="<?= e(url('admin/loans.php?book=' . $id)) ?>">Issue it</a>
      </div>
    <?php endif; ?>
  </div>
</article>
<?php require __DIR__ . '/includes/footer.php'; ?>
