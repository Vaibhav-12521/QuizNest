<?php
require __DIR__ . '/includes/bootstrap.php';

if (current_user()) {
    redirect('index.php');
}

const REMEMBER_COOKIE = 'deptlib_email';

$error = '';
$email = $_SESSION['last_email'] ?? ($_COOKIE[REMEMBER_COOKIE] ?? '');
unset($_SESSION['last_email']);
$remember = isset($_COOKIE[REMEMBER_COOKIE]);

if (is_post()) {
    require_csrf();
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $remember = isset($_POST['remember']);

    if ($email === '' || $password === '') {
        $error = 'Enter your email and password.';
    } else {
        $user = (new User())->authenticate($email, $password);
        if (!$user) {
            $error = 'Email or password is wrong.';
        } else {
            session_regenerate_id(true);
            unset($_SESSION['csrf']);
            $_SESSION['user'] = [
                'id' => (int) $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'role' => $user['role'],
            ];

            $cookiePath = BASE_URL === '' ? '/' : BASE_URL . '/';
            if ($remember) {
                setcookie(REMEMBER_COOKIE, $user['email'], [
                    'expires' => time() + 60 * 60 * 24 * 30,
                    'path' => $cookiePath,
                    'httponly' => true,
                    'samesite' => 'Lax',
                    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
                ]);
            } elseif (isset($_COOKIE[REMEMBER_COOKIE])) {
                setcookie(REMEMBER_COOKIE, '', ['expires' => time() - 3600, 'path' => $cookiePath, 'httponly' => true, 'samesite' => 'Lax']);
            }

            flash('success', 'Welcome back, ' . explode(' ', $user['name'])[0] . '.');

            $next = $_SESSION['after_login'] ?? '';
            unset($_SESSION['after_login']);
            if (is_string($next) && str_starts_with($next, BASE_URL . '/') && !str_starts_with($next, '//') && !str_contains($next, 'logout.php')) {
                header('Location: ' . $next);
                exit;
            }
            redirect($user['role'] === 'admin' ? 'admin/books.php' : 'index.php');
        }
    }
}

$pageTitle = 'Log in';
require __DIR__ . '/includes/header.php';
?>
<section class="card narrow lined">
  <span class="tape" aria-hidden="true"></span>
  <h1>Log in</h1>
  <?php if (isset($_GET['bye'])): ?>
    <p class="flash flash-success" role="status">You have been logged out.</p>
  <?php endif; ?>
  <?php if ($error): ?>
    <p class="flash flash-error" role="alert"><?= e($error) ?></p>
  <?php endif; ?>

  <form method="post" action="<?= e($_SERVER['PHP_SELF']) ?>" novalidate>
    <?= csrf_field() ?>
    <div class="field">
      <label for="email">Email</label>
      <input type="email" id="email" name="email" autocomplete="username" value="<?= e($email) ?>">
    </div>
    <div class="field">
      <label for="password">Password</label>
      <input type="password" id="password" name="password" autocomplete="current-password">
    </div>
    <label class="check">
      <input type="checkbox" name="remember" value="1"<?= $remember ? ' checked' : '' ?>>
      Remember my email on this computer
    </label>
    <div class="actions">
      <button type="submit" class="btn">Log in</button>
      <a href="<?= e(url('register.php')) ?>">New student? Register</a>
    </div>
  </form>
  <p class="hint demo">Demo accounts: admin@deptlib.local / Admin@123 and ravi@deptlib.local / Student@123</p>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
