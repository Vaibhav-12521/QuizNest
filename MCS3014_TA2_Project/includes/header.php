<?php
$user = current_user();
$here = basename($_SERVER['SCRIPT_NAME']);
$section = str_contains(str_replace('\\', '/', $_SERVER['SCRIPT_NAME']), '/admin/') ? 'admin' : 'site';
$nav = function (string $path, string $label) use ($here, $section): string {
    $inAdmin = str_starts_with($path, 'admin/');
    $active = basename($path) === $here && ($inAdmin === ($section === 'admin'));
    return '<a href="' . e(url($path)) . '"' . ($active ? ' aria-current="page"' : '') . '>' . e($label) . '</a>';
};
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="<?= e(csrf_token()) ?>">
  <title><?= e(($pageTitle ?? 'Library') . ' | DeptLib') ?></title>
  <link rel="preload" href="<?= e(url('assets/fonts/patrick-hand-latin.woff2')) ?>" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="<?= e(url('assets/css/style.css')) ?>">
</head>
<body>
  <svg class="svg-defs" aria-hidden="true" focusable="false">
    <filter id="torn" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="11" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="9" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="torn-fine" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="3" seed="4" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </svg>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <nav class="nav-bar paper" aria-label="Main">
      <a class="brand" href="<?= e(url('index.php')) ?>">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="6" y="6" width="12" height="28" rx="2" fill="#f2643c"/>
          <rect x="19" y="9" width="9" height="25" rx="2" fill="#6cc9a1"/>
          <rect x="27" y="7" width="9" height="28" rx="2" fill="#e9b949" transform="rotate(8 31 21)"/>
          <path d="M9 12h6M9 28h6M21 14h5" stroke="#2b2420" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <span>DeptLib</span>
      </a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="navLinks">Menu</button>
      <div class="nav-links" id="navLinks">
        <?= $nav('index.php', 'Catalogue') ?>
        <?php if ($user && $user['role'] === 'student'): ?>
          <?= $nav('my-loans.php', 'My loans') ?>
        <?php endif; ?>
        <?php if ($user && $user['role'] === 'admin'): ?>
          <?= $nav('admin/books.php', 'Manage books') ?>
          <?= $nav('admin/loans.php', 'Issue & return') ?>
        <?php endif; ?>
        <?php if ($user): ?>
          <span class="who">Hi, <?= e(explode(' ', $user['name'])[0]) ?><?= $user['role'] === 'admin' ? ' (admin)' : '' ?></span>
          <form method="post" action="<?= e(url('logout.php')) ?>" class="inline">
            <?= csrf_field() ?>
            <button type="submit" class="link-btn">Log out</button>
          </form>
        <?php else: ?>
          <?= $nav('login.php', 'Log in') ?>
          <?= $nav('register.php', 'Register') ?>
        <?php endif; ?>
      </div>
    </nav>
  </header>

  <main id="main">
    <?php foreach (take_flashes() as $f): ?>
      <p class="flash flash-<?= e($f['type']) ?>" role="status"><?= e($f['message']) ?></p>
    <?php endforeach; ?>
