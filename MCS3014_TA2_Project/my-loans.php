<?php
require __DIR__ . '/includes/bootstrap.php';

$user = require_login();
if ($user['role'] === 'admin') {
    redirect('admin/loans.php');
}

$loans = (new Loan(rules()))->forUser($user['id']);
$open = array_filter($loans, fn ($l) => $l['returned_at'] === null);
$finesDue = array_sum(array_map(fn ($l) => $l['fine_so_far'] ?? 0, $open));
$finesPaid = array_sum(array_map(fn ($l) => (float) $l['fine'], $loans));

$pageTitle = 'My loans';
require __DIR__ . '/includes/header.php';
?>
<div class="page-head">
  <div>
    <h1>My loans</h1>
    <p class="hint"><?= count($open) ?> of <?= (int) rules()['max_active_loans'] ?> books borrowed right now.</p>
  </div>
  <?php if ($finesDue > 0): ?>
    <p class="sticky pink">Late fine so far: <strong><?= e(money($finesDue)) ?></strong></p>
  <?php endif; ?>
</div>

<section class="card">
  <?php if (!$loans): ?>
    <p class="empty">You have not borrowed anything yet. <a href="<?= e(url('index.php')) ?>">Browse the catalogue</a>.</p>
  <?php else: ?>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Book</th><th>Borrowed</th><th>Due</th><th>Returned</th><th>Status</th><th>Fine</th></tr>
        </thead>
        <tbody>
          <?php foreach ($loans as $l): ?>
            <tr>
              <td><a href="<?= e(url('book.php?id=' . (int) $l['book_id'])) ?>"><?= e($l['title']) ?></a></td>
              <td><?= e(nice_date($l['issued_at'])) ?></td>
              <td><?= e(nice_date($l['due_date'])) ?></td>
              <td><?= $l['returned_at'] ? e(nice_date($l['returned_at'])) : '' ?></td>
              <td><span class="status status-<?= e(strtolower(str_replace(' ', '-', $l['status']))) ?>"><?= e($l['status']) ?><?= $l['days_late'] ? ', ' . (int) $l['days_late'] . 'd late' : '' ?></span></td>
              <td><?= $l['returned_at'] ? e(money($l['fine'])) : ($l['fine_so_far'] ? e(money($l['fine_so_far'])) . ' so far' : '') ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
    <?php if ($finesPaid > 0): ?>
      <p class="hint" style="margin-top:1rem">Fines on returned books: <?= e(money($finesPaid)) ?></p>
    <?php endif; ?>
  <?php endif; ?>
</section>
<?php require __DIR__ . '/includes/footer.php'; ?>
