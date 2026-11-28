<?php
declare(strict_types=1);

class Book extends Model
{
    protected function table(): string
    {
        return 'books';
    }

    public function search(string $q = '', int $categoryId = 0): array
    {
        $sql = 'SELECT b.*, c.name AS category FROM books b JOIN categories c ON c.id = b.category_id WHERE 1 = 1';
        $params = [];

        if ($q !== '') {
            $sql .= ' AND (b.title LIKE :q1 OR b.author LIKE :q2 OR b.isbn LIKE :q3)';
            $like = '%' . $q . '%';
            $params['q1'] = $like;
            $params['q2'] = $like;
            $params['q3'] = $like;
        }
        if ($categoryId > 0) {
            $sql .= ' AND b.category_id = :cat';
            $params['cat'] = $categoryId;
        }
        $sql .= ' ORDER BY b.title';

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findWithCategory(int $id): ?array
    {
        $stmt = $this->db->prepare('SELECT b.*, c.name AS category FROM books b JOIN categories c ON c.id = b.category_id WHERE b.id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public function validate(array $in, ?int $id = null): array
    {
        $errors = [];
        $isbn = preg_replace('/[\s-]/', '', $in['isbn'] ?? '');
        $title = trim($in['title'] ?? '');
        $author = trim($in['author'] ?? '');
        $year = trim((string) ($in['published_year'] ?? ''));
        $copies = trim((string) ($in['total_copies'] ?? ''));
        $category = (int) ($in['category_id'] ?? 0);

        if (!preg_match('/^(\d{9}[\dX]|\d{13})$/', $isbn)) {
            $errors['isbn'] = 'ISBN must be 10 or 13 digits.';
        } else {
            $stmt = $this->db->prepare('SELECT id FROM books WHERE isbn = ?');
            $stmt->execute([$isbn]);
            $existing = $stmt->fetchColumn();
            if ($existing && (int) $existing !== $id) {
                $errors['isbn'] = 'Another book already uses this ISBN.';
            }
        }

        if ($title === '' || mb_strlen($title) > 150) {
            $errors['title'] = 'Enter a title (up to 150 characters).';
        }
        if ($author === '' || mb_strlen($author) > 120) {
            $errors['author'] = 'Enter the author (up to 120 characters).';
        }

        $stmt = $this->db->prepare('SELECT 1 FROM categories WHERE id = ?');
        $stmt->execute([$category]);
        if (!$stmt->fetchColumn()) {
            $errors['category_id'] = 'Choose a category.';
        }

        if ($year !== '' && (!ctype_digit($year) || (int) $year < 1900 || (int) $year > (int) date('Y'))) {
            $errors['published_year'] = 'Year must be between 1900 and ' . date('Y') . '.';
        }

        if (!ctype_digit($copies) || (int) $copies < 1 || (int) $copies > 50) {
            $errors['total_copies'] = 'Copies must be a number from 1 to 50.';
        } elseif ($id !== null) {
            $book = $this->find($id);
            $onLoan = $book ? (int) $book['total_copies'] - (int) $book['available_copies'] : 0;
            if ((int) $copies < $onLoan) {
                $errors['total_copies'] = "$onLoan copies are out on loan, so total copies cannot be lower than that.";
            }
        }

        return $errors;
    }

    private function clean(array $in): array
    {
        $year = trim((string) ($in['published_year'] ?? ''));
        return [
            'isbn' => preg_replace('/[\s-]/', '', $in['isbn']),
            'title' => trim($in['title']),
            'author' => trim($in['author']),
            'category_id' => (int) $in['category_id'],
            'published_year' => $year === '' ? null : (int) $year,
            'total_copies' => (int) $in['total_copies'],
        ];
    }

    public function create(array $in, ?string $coverFile = null): int
    {
        $errors = $this->validate($in);
        if ($errors) {
            throw new ValidationException($errors);
        }
        $d = $this->clean($in);

        $stmt = $this->db->prepare(
            'INSERT INTO books (isbn, title, author, category_id, published_year, total_copies, available_copies, cover_file)
             VALUES (:isbn, :title, :author, :category_id, :published_year, :total_copies, :available, :cover)'
        );
        $stmt->execute($d + ['available' => $d['total_copies'], 'cover' => $coverFile]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $id, array $in, ?string $coverFile = null): void
    {
        $errors = $this->validate($in, $id);
        if ($errors) {
            throw new ValidationException($errors);
        }
        $d = $this->clean($in);

        $sql = 'UPDATE books SET isbn = :isbn, title = :title, author = :author, category_id = :category_id,
                published_year = :published_year,
                available_copies = available_copies + (:total_copies - total_copies),
                total_copies = :total_copies2';
        $params = $d;
        $params['total_copies2'] = $d['total_copies'];
        if ($coverFile !== null) {
            $sql .= ', cover_file = :cover';
            $params['cover'] = $coverFile;
        }
        $sql .= ' WHERE id = :id';
        $params['id'] = $id;

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('SELECT COUNT(*) FROM loans WHERE book_id = ? AND returned_at IS NULL');
        $stmt->execute([$id]);
        if ((int) $stmt->fetchColumn() > 0) {
            throw new LoanException('This book is out on loan. Mark it returned before deleting it.');
        }
        return parent::delete($id);
    }
}
