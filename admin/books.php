<?php
require dirname(__DIR__) . '/includes/bootstrap.php';
require_admin();

$books = new Book();

if (is_post()) {
    require_csrf();
    $id = (int) ($_POST['id'] ?? 0);
    $book = $books->find($id);
    if (!$book) {
        flash('error', 'That book no longer exists.');
    } else {
        try {
            $books->delete($id);
            (new CoverUpload(APP_ROOT . '/uploads/covers', rules()['cover_max_bytes']))->remove($book['cover_file']);
            flash('success', 'Deleted "' . $book['title'] . '".');
        } catch (LoanException $e) {
            flash('error', $e->getMessage());
        }
    }
    redirect('admin/books.php');
}

$list = $books->search();

$pageTitle = 'Manage books';
require APP_ROOT . '/includes/header.php';
?>
<div class="page-head">
  <div>
    <h1>Manage books</h1>
    <p class="hint"><?= count($list) ?> titles, <?= array_sum(array_column($list, 'total_copies')) ?> copies in total.</p>
  </div>
  <a class="btn" href="<?= e(url('admin/book-form.php')) ?>">Add a book</a>
</div>

<section class="card">
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Cover</th><th>Title</th><th>Author</th><th>Category</th><th>ISBN</th><th>On shelf</th><th></th></tr>
      </thead>
      <tbody>
        <?php foreach ($list as $b): ?>
          <tr>
            <td>
              <?php if ($b['cover_file']): ?>
                <img class="thumb" src="<?= e(cover_url($b['cover_file'])) ?>" alt="">
              <?php endif; ?>
            </td>
            <td><a href="<?= e(url('book.php?id=' . (int) $b['id'])) ?>"><?= e($b['title']) ?></a></td>
            <td><?= e($b['author']) ?></td>
            <td><?= e($b['category']) ?></td>
            <td><?= e($b['isbn']) ?></td>
            <td><?= (int) $b['available_copies'] ?> / <?= (int) $b['total_copies'] ?></td>
            <td>
              <div class="row-actions">
                <a class="btn btn-sm btn-ghost" href="<?= e(url('admin/book-form.php?id=' . (int) $b['id'])) ?>">Edit</a>
                <form method="post" action="<?= e(url('admin/books.php')) ?>" data-confirm="Delete &quot;<?= e($b['title']) ?>&quot;? Its loan history goes too.">
                  <?= csrf_field() ?>
                  <input type="hidden" name="id" value="<?= (int) $b['id'] ?>">
                  <button type="submit" class="btn btn-sm btn-danger">Delete</button>
                </form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</section>
<?php require APP_ROOT . '/includes/footer.php'; ?>
