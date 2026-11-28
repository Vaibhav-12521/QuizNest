<?php
declare(strict_types=1);

class User extends Model
{
    protected function table(): string
    {
        return 'users';
    }

    public function findByEmail(string $email): ?array
    {
        $stmt = $this->db->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([strtolower(trim($email))]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public function validateRegistration(array $in): array
    {
        $errors = [];
        $name = trim($in['name'] ?? '');
        $email = strtolower(trim($in['email'] ?? ''));
        $roll = strtoupper(trim($in['roll_no'] ?? ''));
        $password = $in['password'] ?? '';
        $confirm = $in['confirm'] ?? '';

        if ($name === '') {
            $errors['name'] = 'Enter your name.';
        } elseif (!preg_match("/^[A-Za-z][A-Za-z .'-]{1,59}$/", $name)) {
            $errors['name'] = 'Use letters and spaces only.';
        }

        if ($email === '') {
            $errors['email'] = 'Enter your email.';
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'That email does not look right.';
        } elseif ($this->findByEmail($email)) {
            $errors['email'] = 'An account with this email already exists.';
        }

        if ($roll === '') {
            $errors['roll_no'] = 'Enter your roll number.';
        } elseif (!preg_match('/^[A-Z]{2,5}[0-9]{3,6}$/', $roll)) {
            $errors['roll_no'] = 'Roll number looks like MCA25001.';
        } else {
            $stmt = $this->db->prepare('SELECT 1 FROM users WHERE roll_no = ?');
            $stmt->execute([$roll]);
            if ($stmt->fetchColumn()) {
                $errors['roll_no'] = 'This roll number is already registered.';
            }
        }

        if (strlen($password) < 8 || !preg_match('/[A-Z]/', $password) || !preg_match('/[a-z]/', $password) || !preg_match('/[0-9]/', $password)) {
            $errors['password'] = 'At least 8 characters with an uppercase letter, a lowercase letter and a number.';
        }
        if ($confirm !== $password) {
            $errors['confirm'] = 'The two passwords do not match.';
        }

        return $errors;
    }

    public function register(array $in): int
    {
        $errors = $this->validateRegistration($in);
        if ($errors) {
            throw new ValidationException($errors);
        }

        $stmt = $this->db->prepare(
            'INSERT INTO users (name, email, roll_no, password_hash, role) VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            trim($in['name']),
            strtolower(trim($in['email'])),
            strtoupper(trim($in['roll_no'])),
            password_hash($in['password'], PASSWORD_DEFAULT),
            'student',
        ]);

        return (int) $this->db->lastInsertId();
    }

    public function authenticate(string $email, string $password): ?array
    {
        $user = $this->findByEmail($email);
        if (!$user || !password_verify($password, $user['password_hash'])) {
            return null;
        }

        if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
            $stmt = $this->db->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
            $stmt->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
        }

        return $user;
    }

    public function students(): array
    {
        return $this->db->query("SELECT id, name, roll_no FROM users WHERE role = 'student' ORDER BY name")->fetchAll();
    }
}
