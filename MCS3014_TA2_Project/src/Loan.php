<?php
declare(strict_types=1);

class Loan extends Model
{
    private int $loanDays;
    private float $finePerDay;
    private int $maxActive;

    public function __construct(array $rules, ?PDO $db = null)
    {
        parent::__construct($db);
        $this->loanDays = (int) $rules['loan_days'];
        $this->finePerDay = (float) $rules['fine_per_day'];
        $this->maxActive = (int) $rules['max_active_loans'];
    }

    protected function table(): string
    {
        return 'loans';
    }

    public function issue(int $bookId, int $userId): array
    {
        $this->db->beginTransaction();
        try {
            $stmt = $this->db->prepare('SELECT id, title, available_copies FROM books WHERE id = ? FOR UPDATE');
            $stmt->execute([$bookId]);
            $book = $stmt->fetch();
            if (!$book) {
                throw new LoanException('Book not found.', 404);
            }
            if ((int) $book['available_copies'] < 1) {
                throw new LoanException('No copies of this book are available right now.', 409);
            }

            $stmt = $this->db->prepare('SELECT book_id FROM loans WHERE user_id = ? AND returned_at IS NULL FOR UPDATE');
            $stmt->execute([$userId]);
            $open = array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
            if (in_array($bookId, $open, true)) {
                throw new LoanException('This account already has a copy of this book.', 409);
            }
            if (count($open) >= $this->maxActive) {
                throw new LoanException("Only {$this->maxActive} books can be on loan to one account at a time.", 409);
            }

            $stmt = $this->db->prepare(
                'INSERT INTO loans (book_id, user_id, issued_at, due_date) VALUES (?, ?, NOW(), CURDATE() + INTERVAL ? DAY)'
            );
            $stmt->execute([$bookId, $userId, $this->loanDays]);
            $loanId = (int) $this->db->lastInsertId();

            $stmt = $this->db->prepare('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?');
            $stmt->execute([$bookId]);

            $this->db->commit();
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }

        $stmt = $this->db->prepare(
            'SELECT l.id, l.book_id, l.due_date, b.title, b.available_copies FROM loans l JOIN books b ON b.id = l.book_id WHERE l.id = ?'
        );
        $stmt->execute([$loanId]);
        return $stmt->fetch();
    }

    public function returnBook(int $loanId): array
    {
        $this->db->beginTransaction();
        try {
            $stmt = $this->db->prepare('SELECT id, book_id, due_date FROM loans WHERE id = ? AND returned_at IS NULL FOR UPDATE');
            $stmt->execute([$loanId]);
            $loan = $stmt->fetch();
            if (!$loan) {
                throw new LoanException('This loan was not found or is already returned.', 404);
            }

            $daysLate = max(0, (int) (new DateTime($loan['due_date']))->diff(new DateTime('today'))->format('%r%a'));
            $fine = $daysLate * $this->finePerDay;

            $stmt = $this->db->prepare('UPDATE loans SET returned_at = NOW(), fine = ? WHERE id = ?');
            $stmt->execute([$fine, $loanId]);

            $stmt = $this->db->prepare('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?');
            $stmt->execute([$loan['book_id']]);

            $this->db->commit();
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }

        return ['days_late' => $daysLate, 'fine' => $fine];
    }

    public function forUser(int $userId): array
    {
        $stmt = $this->db->prepare(
            'SELECT l.id, l.issued_at, l.due_date, l.returned_at, l.fine, b.id AS book_id, b.title, b.author
             FROM loans l JOIN books b ON b.id = l.book_id
             WHERE l.user_id = ?
             ORDER BY l.returned_at IS NULL DESC, l.issued_at DESC'
        );
        $stmt->execute([$userId]);
        return array_map([$this, 'withStatus'], $stmt->fetchAll());
    }

    public function open(): array
    {
        $rows = $this->db->query(
            'SELECT l.id, l.issued_at, l.due_date, l.returned_at, l.fine, b.title, u.name, u.roll_no
             FROM loans l JOIN books b ON b.id = l.book_id JOIN users u ON u.id = l.user_id
             WHERE l.returned_at IS NULL
             ORDER BY l.due_date'
        )->fetchAll();
        return array_map([$this, 'withStatus'], $rows);
    }

    public function recentReturns(int $limit = 10): array
    {
        $stmt = $this->db->prepare(
            'SELECT l.id, l.issued_at, l.due_date, l.returned_at, l.fine, b.title, u.name, u.roll_no
             FROM loans l JOIN books b ON b.id = l.book_id JOIN users u ON u.id = l.user_id
             WHERE l.returned_at IS NOT NULL
             ORDER BY l.returned_at DESC LIMIT ?'
        );
        $stmt->bindValue(1, $limit, PDO::PARAM_INT);
        $stmt->execute();
        return array_map([$this, 'withStatus'], $stmt->fetchAll());
    }

    private function withStatus(array $loan): array
    {
        if ($loan['returned_at'] !== null) {
            $loan['status'] = 'Returned';
            $loan['days_late'] = 0;
        } else {
            $late = (int) (new DateTime($loan['due_date']))->diff(new DateTime('today'))->format('%r%a');
            $loan['days_late'] = max(0, $late);
            $loan['status'] = $late > 0 ? 'Overdue' : 'On loan';
            $loan['fine_so_far'] = max(0, $late) * $this->finePerDay;
        }
        return $loan;
    }
}
