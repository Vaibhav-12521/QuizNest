<?php
declare(strict_types=1);

function detect_base_url(): string
{
    $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    $relative = str_replace('\\', '/', substr((string) realpath($_SERVER['SCRIPT_FILENAME'] ?? ''), strlen(APP_ROOT)));
    if ($relative !== '' && str_ends_with($script, $relative)) {
        return rtrim(substr($script, 0, -strlen($relative)), '/');
    }
    return rtrim(dirname($script), '/');
}

function e(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function url(string $path = ''): string
{
    return BASE_URL . '/' . ltrim($path, '/');
}

function redirect(string $path): void
{
    header('Location: ' . url($path));
    exit;
}

function is_post(): bool
{
    return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
}

function flash(string $type, string $message): void
{
    $_SESSION['flash'][] = ['type' => $type, 'message' => $message];
}

function take_flashes(): array
{
    $messages = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return $messages;
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function csrf_valid(?string $token): bool
{
    return is_string($token) && $token !== '' && hash_equals(csrf_token(), $token);
}

function require_csrf(): void
{
    if (!csrf_valid($_POST['csrf'] ?? null)) {
        http_response_code(403);
        $pageTitle = 'Request blocked';
        $errorMessage = 'This form has expired or did not come from this site. Go back, reload the page and try again.';
        require APP_ROOT . '/includes/error.php';
        exit;
    }
}

function current_user(): ?array
{
    return $_SESSION['user'] ?? null;
}

function is_admin(): bool
{
    return (current_user()['role'] ?? '') === 'admin';
}

function require_login(): array
{
    $user = current_user();
    if (!$user) {
        $_SESSION['after_login'] = $_SERVER['REQUEST_URI'] ?? '';
        flash('info', 'Please log in to continue.');
        redirect('login.php');
    }
    return $user;
}

function require_admin(): array
{
    $user = require_login();
    if ($user['role'] !== 'admin') {
        http_response_code(403);
        $pageTitle = 'Admins only';
        $errorMessage = 'Only the librarian account can open this page.';
        require APP_ROOT . '/includes/error.php';
        exit;
    }
    return $user;
}

function field_error(array $errors, string $key): string
{
    if (!isset($errors[$key])) {
        return '';
    }
    return '<p class="error" id="err-' . e($key) . '">' . e($errors[$key]) . '</p>';
}

function invalid_attr(array $errors, string $key): string
{
    return isset($errors[$key]) ? ' aria-invalid="true" aria-describedby="err-' . e($key) . '"' : '';
}

function money(float|string $amount): string
{
    return 'Rs ' . number_format((float) $amount, 2);
}

function nice_date(?string $value): string
{
    return $value ? date('d M Y', strtotime($value)) : '';
}

function cover_url(?string $file): ?string
{
    return $file ? url('uploads/covers/' . rawurlencode($file)) : null;
}

function json_response(int $status, array $payload, array $headers = []): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    foreach ($headers as $name => $value) {
        header("$name: $value");
    }
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function json_input(): array
{
    $type = $_SERVER['CONTENT_TYPE'] ?? '';
    if (str_contains($type, 'application/json')) {
        $data = json_decode((string) file_get_contents('php://input'), true);
        if (!is_array($data)) {
            json_response(400, ['error' => 'The request body is not valid JSON.']);
        }
        return $data;
    }
    return $_POST;
}

function book_json(array $b): array
{
    return [
        'id' => (int) $b['id'],
        'isbn' => $b['isbn'],
        'title' => $b['title'],
        'author' => $b['author'],
        'category' => $b['category'] ?? null,
        'published_year' => $b['published_year'] !== null ? (int) $b['published_year'] : null,
        'total_copies' => (int) $b['total_copies'],
        'available_copies' => (int) $b['available_copies'],
        'cover_url' => cover_url($b['cover_file']),
    ];
}

function rules(): array
{
    global $config;
    return $config;
}
