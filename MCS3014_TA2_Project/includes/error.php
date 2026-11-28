<?php
require APP_ROOT . '/includes/header.php';
?>
<section class="card narrow">
  <h1><?= e($pageTitle ?? 'Error') ?></h1>
  <p><?= e($errorMessage ?? 'Something went wrong.') ?></p>
  <p><a class="btn btn-ghost" href="<?= e(url('index.php')) ?>">Back to the catalogue</a></p>
</section>
<?php
require APP_ROOT . '/includes/footer.php';
