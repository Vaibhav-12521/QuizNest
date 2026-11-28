<?php
require __DIR__ . '/includes/bootstrap.php';

if (current_user()) {
    redirect('index.php');
}

$errors = [];
$old = ['name' => '', 'email' => '', 'roll_no' => ''];

if (is_post()) {
    require_csrf();
    $old = [
        'name' => trim($_POST['name'] ?? ''),
        'email' => trim($_POST['email'] ?? ''),
        'roll_no' => trim($_POST['roll_no'] ?? ''),
    ];

    try {
        (new User())->register($_POST);
        flash('success', 'Account created. You can log in now.');
        $_SESSION['last_email'] = strtolower($old['email']);
        redirect('login.php');
    } catch (ValidationException $e) {
        $errors = $e->errors();
    }
}

$pageTitle = 'Register';
require __DIR__ . '/includes/header.php';
?>
<section class="card narrow lined">
  <span class="tape" aria-hidden="true"></span>
  <h1>Student registration</h1>
  <p class="hint">Use your college roll number. Librarian accounts are set up by the department.</p>

  <?php if ($errors): ?>
    <p class="flash flash-error" role="alert">Please fix the fields marked below.</p>
  <?php endif; ?>

  <form method="post" action="<?= e($_SERVER['PHP_SELF']) ?>" novalidate>
    <?= csrf_field() ?>
    <div class="grid-2">
      <div class="field">
        <label for="name">Full name</label>
        <input type="text" id="name" name="name" maxlength="60" autocomplete="name" value="<?= e($old['name']) ?>"<?= invalid_attr($errors, 'name') ?>>
        <?= field_error($errors, 'name') ?>
      </div>
      <div class="field">
        <label for="roll_no">Roll number</label>
        <input type="text" id="roll_no" name="roll_no" maxlength="20" placeholder="MCA25001" value="<?= e($old['roll_no']) ?>"<?= invalid_attr($errors, 'roll_no') ?>>
        <?= field_error($errors, 'roll_no') ?>
      </div>
    </div>
    <div class="field">
      <label for="email">College email</label>
      <input type="email" id="email" name="email" maxlength="120" autocomplete="email" value="<?= e($old['email']) ?>"<?= invalid_attr($errors, 'email') ?>>
      <?= field_error($errors, 'email') ?>
    </div>
    <div class="grid-2">
      <div class="field">
        <label for="password">Password</label>
        <input type="password" id="password" name="password" autocomplete="new-password"<?= invalid_attr($errors, 'password') ?>>
        <?= field_error($errors, 'password') ?>
      </div>
      <div class="field">
        <label for="confirm">Confirm password</label>
        <input type="password" id="confirm" name="confirm" autocomplete="new-password"<?= invalid_attr($errors, 'confirm') ?>>
        <?= field_error($errors, 'confirm') ?>
      </div>
    </div>
    <p class="hint">8 or more characters with an uppercase letter, a lowercase letter and a number.</p>
    <div class="actions">
      <button type="submit" class="btn">Create account</button>
      <a href="<?= e(url('login.php')) ?>">I already have an account</a>
    </div>
  </form>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
