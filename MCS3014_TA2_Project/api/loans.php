<?php
require dirname(__DIR__) . '/includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = current_user();

if (!in_array($method, ['GET', 'POST'], true)) {
    json_response(405, ['error' => 'Method not allowed.'], ['Allow' => 'GET, POST']);
}
if (!$user) {
    json_response(401, ['error' => 'Log in first.']);
}

$loans = new Loan(rules());

if ($method === 'GET') {
    $list = array_map(fn ($l) => [
        'id' => (int) $l['id'],
        'book_id' => (int) $l['book_id'],
        'title' => $l['title'],
        'issued_at' => $l['issued_at'],
        'due_date' => $l['due_date'],
        'returned_at' => $l['returned_at'],
        'status' => $l['status'],
        'fine' => (float) ($l['returned_at'] ? $l['fine'] : ($l['fine_so_far'] ?? 0)),
    ], $loans->forUser($user['id']));
    json_response(200, ['count' => count($list), 'data' => $list]);
}

if ($user['role'] !== 'student') {
    json_response(403, ['error' => 'Librarians issue books from the Issue & return page.']);
}
if (!csrf_valid($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
    json_response(403, ['error' => 'Missing or invalid CSRF token.']);
}

$input = json_input();
$bookId = filter_var($input['book_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if ($bookId === false) {
    json_response(422, ['error' => 'book_id must be a positive whole number.']);
}

try {
    $loan = $loans->issue($bookId, $user['id']);
} catch (LoanException $e) {
    $status = in_array($e->getCode(), [404, 409], true) ? $e->getCode() : 422;
    json_response($status, ['error' => $e->getMessage()]);
}

json_response(201, [
    'data' => [
        'loan_id' => (int) $loan['id'],
        'book_id' => (int) $loan['book_id'],
        'title' => $loan['title'],
        'due_date' => $loan['due_date'],
        'available_copies' => (int) $loan['available_copies'],
    ],
    'message' => 'Borrowed. Due back ' . nice_date($loan['due_date']) . '.',
]);
