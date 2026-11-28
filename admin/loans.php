<?php
require dirname(__DIR__) . '/includes/bootstrap.php';
require_admin();

$loans = new Loan(rules());

if (is_post()) {
    require_csrf();
    $action = $_POST['action'] ?? '';
    try {
        if ($action === 'issue') {
            $bookId = (int) ($_POST['book_id'] ?? 0);
            $userId = (int) ($_POST['user_id'] ?? 0);
            $student = (new User())->find($userId);
            if (!$student || $student['role'] !== 'student') {
                throw new LoanException('Choose a student.');
            }
            $loan = $loans->issue($bookId, $userId);
            flash('success', 'Issued "' . $loan['title'] . '" to ' . $student['name'] . '. Due ' . nice_date($loan['due_date']) . '.');
        } elseif ($action === 'return') {
            $result = $loans->returnBook((int) ($_POST['loan_id'] ?? 0));
            flash('success', $result['days_late'] > 0
                ? 'Returned ' . $result['days_late'] . ' days late. Fine: ' . money($result['fine']) . '.'
                : 'Returned on time. No fine.');
        }
    } catch (LoanException $e) {
        flash('error', $e->getMessage());
    }
    redirect('admin/loans.php');
}

$open = $loans->open();
$returns = $loans->recentReturns();
$students = (new User())->students();
$available = array_filter((new Book())->search(), fn ($b) => (int) $b['available_copies'] > 0);
$preselect = (int) ($_GET['book'] ?? 0);

$pageTitle = 'Issue & return';
require APP_ROOT . '/includes/header.php';
?>
<div class="page-head">
  <h1>Issue &amp; return</h1>
  <p class="hint"><?= count($open) ?> books out, <?= count(array_filter($open, fn ($l) => $l['status'] === 'Overdue')) ?> overdue.</p>
</div>

<div class="split">
  <section class="card lined">
    <span class="tape" aria-hidden="true"></span>
    <h2>Issue a book</h2>
    <form method="post" action="<?= e(url('admin/loans.php')) ?>">
      <?= csrf_field() ?>
      <input type="hidden" name="action" value="issue">
      <div class="field">
        <label for="user_id">Student</label>
        <select id="user_id" name="user_id" required>
          <option value="">Choose a student...</option>
          <?php foreach ($students as $s): ?>
            <option value="<?= (int) $s['id'] ?>"><?= e($s['name']) ?> (<?= e($s['roll_no']) ?>)</option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="field">
        <label for="book_id">Book</label>
        <select id="book_id" name="book_id" required>
          <option value="">Choose a book...</option>
          <?php foreach ($available as $b): ?>
            <option value="<?= (int) $b['id'] ?>"<?= $preselect === (int) $b['id'] ? ' selected' : '' ?>><?= e($b['title']) ?> (<?= (int) $b['available_copies'] ?> free)</option>
          <?php endforeach; ?>
        </select>
      </div>
      <p class="hint">Due in <?= (int) rules()['loan_days'] ?> days. Late fine <?= e(money(rules()['fine_per_day'])) ?> per day.</p>
      <button type="submit" class="btn">Issue book</button>
    </form>
  </section>

  <div class="stack">
    <section class="card">
      <h2>Out on loan</h2>
      <?php if (!$open): ?>
        <p class="empty">Every book is on the shelf.</p>
      <?php else: ?>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Book</th><th>Student</th><th>Due</th><th>Status</th><th></th></tr></thead>
            <tbody>
              <?php foreach ($open as $l): ?>
                <tr>
                  <td><?= e($l['title']) ?></td>
                  <td><?= e($l['name']) ?><br><span class="hint"><?= e($l['roll_no']) ?></span></td>
                  <td><?= e(nice_date($l['due_date'])) ?></td>
                  <td>
                    <span class="status status-<?= e(strtolower(str_replace(' ', '-', $l['status']))) ?>"><?= e($l['status']) ?></span>
                    <?php if ($l['fine_so_far'] > 0): ?><br><span class="hint"><?= e(money($l['fine_so_far'])) ?> so far</span><?php endif; ?>
                  </td>
                  <td>
                    <form method="post" action="<?= e(url('admin/loans.php')) ?>">
                      <?= csrf_field() ?>
                      <input type="hidden" name="action" value="return">
                      <input type="hidden" name="loan_id" value="<?= (int) $l['id'] ?>">
                      <button type="submit" class="btn btn-sm btn-mint">Mark returned</button>
                    </form>
                  </td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    </section>

    <section class="card">
      <h2>Recently returned</h2>
      <?php if (!$returns): ?>
        <p class="empty">Nothing returned yet.</p>
      <?php else: ?>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Book</th><th>Student</th><th>Returned</th><th>Fine</th></tr></thead>
            <tbody>
              <?php foreach ($returns as $l): ?>
                <tr>
                  <td><?= e($l['title']) ?></td>
                  <td><?= e($l['name']) ?></td>
                  <td><?= e(nice_date($l['returned_at'])) ?></td>
                  <td><?= (float) $l['fine'] > 0 ? e(money($l['fine'])) : 'None' ?></td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    </section>
  </div>
</div>
<?php require APP_ROOT . '/includes/footer.php'; ?>
