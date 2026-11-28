<?php
require dirname(__DIR__) . '/includes/bootstrap.php';
require_admin();

$books = new Book();
$uploader = new CoverUpload(APP_ROOT . '/uploads/covers', rules()['cover_max_bytes']);
$categories = (new Category())->all();

$id = isset($_GET['id']) ? (int) $_GET['id'] : null;
$existing = $id ? $books->find($id) : null;
if ($id && !$existing) {
    flash('error', 'That book was not found.');
    redirect('admin/books.php');
}

$errors = [];
$old = $existing ?? ['isbn' => '', 'title' => '', 'author' => '', 'category_id' => '', 'published_year' => '', 'total_copies' => '1'];

if (is_post()) {
    require_csrf();
    $old = array_merge($old, array_intersect_key($_POST, array_flip(['isbn', 'title', 'author', 'category_id', 'published_year', 'total_copies'])));

    $cover = null;
    try {
        $errors = $books->validate($_POST, $id);
        if (!$errors) {
            $cover = $uploader->save($_FILES['cover'] ?? null);
            if ($existing) {
                $books->update($id, $_POST, $cover);
                if ($cover) {
                    $uploader->remove($existing['cover_file']);
                }
                flash('success', 'Saved changes to "' . trim($_POST['title']) . '".');
            } else {
                $newId = $books->create($_POST, $cover);
                flash('success', 'Added "' . trim($_POST['title']) . '" to the catalogue.');
            }
            redirect('admin/books.php');
        }
    } catch (ValidationException $e) {
        $errors = $e->errors();
        $uploader->remove($cover);
    } catch (Throwable $e) {
        $uploader->remove($cover);
        throw $e;
    }
}

$pageTitle = $existing ? 'Edit book' : 'Add a book';
$maxBytes = (int) rules()['cover_max_bytes'];
require APP_ROOT . '/includes/header.php';
?>
<p><a href="<?= e(url('admin/books.php')) ?>">Back to all books</a></p>
<section class="card narrow lined">
  <span class="tape" aria-hidden="true"></span>
  <h1><?= e($pageTitle) ?></h1>

  <?php if ($errors): ?>
    <p class="flash flash-error" role="alert">Please fix the fields marked below.</p>
  <?php endif; ?>

  <form method="post" enctype="multipart/form-data" action="<?= e(url('admin/book-form.php' . ($id ? '?id=' . $id : ''))) ?>" novalidate>
    <?= csrf_field() ?>
    <input type="hidden" name="MAX_FILE_SIZE" value="<?= $maxBytes ?>">

    <div class="field">
      <label for="title">Title</label>
      <input type="text" id="title" name="title" maxlength="150" value="<?= e($old['title']) ?>"<?= invalid_attr($errors, 'title') ?>>
      <?= field_error($errors, 'title') ?>
    </div>
    <div class="field">
      <label for="author">Author</label>
      <input type="text" id="author" name="author" maxlength="120" value="<?= e($old['author']) ?>"<?= invalid_attr($errors, 'author') ?>>
      <?= field_error($errors, 'author') ?>
    </div>
    <div class="grid-2">
      <div class="field">
        <label for="isbn">ISBN</label>
        <input type="text" id="isbn" name="isbn" maxlength="17" inputmode="numeric" value="<?= e($old['isbn']) ?>"<?= invalid_attr($errors, 'isbn') ?>>
        <?= field_error($errors, 'isbn') ?>
      </div>
      <div class="field">
        <label for="category_id">Category</label>
        <select id="category_id" name="category_id"<?= invalid_attr($errors, 'category_id') ?>>
          <option value="">Choose...</option>
          <?php foreach ($categories as $c): ?>
            <option value="<?= (int) $c['id'] ?>"<?= (string) $old['category_id'] === (string) $c['id'] ? ' selected' : '' ?>><?= e($c['name']) ?></option>
          <?php endforeach; ?>
        </select>
        <?= field_error($errors, 'category_id') ?>
      </div>
      <div class="field">
        <label for="published_year">Year (optional)</label>
        <input type="number" id="published_year" name="published_year" min="1900" max="<?= date('Y') ?>" value="<?= e($old['published_year']) ?>"<?= invalid_attr($errors, 'published_year') ?>>
        <?= field_error($errors, 'published_year') ?>
      </div>
      <div class="field">
        <label for="total_copies">Copies</label>
        <input type="number" id="total_copies" name="total_copies" min="1" max="50" value="<?= e($old['total_copies']) ?>"<?= invalid_attr($errors, 'total_copies') ?>>
        <?= field_error($errors, 'total_copies') ?>
      </div>
    </div>
    <div class="field">
      <label for="cover">Cover image <?= $existing ? '(leave empty to keep the current one)' : '(optional)' ?></label>
      <input type="file" id="cover" name="cover" accept="image/jpeg,image/png,image/webp"<?= invalid_attr($errors, 'cover') ?>>
      <p class="hint">JPG, PNG or WebP, up to <?= round($maxBytes / 1048576, 1) ?> MB.</p>
      <?= field_error($errors, 'cover') ?>
      <?php if ($existing && $existing['cover_file']): ?>
        <div class="current-cover"><img class="cover" src="<?= e(cover_url($existing['cover_file'])) ?>" alt="Current cover"></div>
      <?php endif; ?>
    </div>
    <div class="actions">
      <button type="submit" class="btn"><?= $existing ? 'Save changes' : 'Add book' ?></button>
      <a href="<?= e(url('admin/books.php')) ?>">Cancel</a>
    </div>
  </form>
</section>
<?php require APP_ROOT . '/includes/footer.php'; ?>
