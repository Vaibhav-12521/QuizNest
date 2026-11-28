<?php
require dirname(__DIR__) . '/includes/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$books = new Book();

if ($method === 'GET') {
    if (isset($_GET['id'])) {
        $book = $books->findWithCategory((int) $_GET['id']);
        if (!$book) {
            json_response(404, ['error' => 'Book not found.']);
        }
        json_response(200, ['data' => book_json($book)]);
    }

    $q = trim((string) ($_GET['q'] ?? ''));
    $category = (int) ($_GET['category'] ?? 0);
    if (mb_strlen($q) > 100) {
        json_response(400, ['error' => 'Search text is too long.']);
    }
    $list = array_map('book_json', $books->search($q, $category));
    json_response(200, ['count' => count($list), 'data' => $list]);
}

if ($method === 'POST') {
    $user = current_user();
    if (!$user) {
        json_response(401, ['error' => 'Log in first.']);
    }
    if ($user['role'] !== 'admin') {
        json_response(403, ['error' => 'Only the librarian can add books.']);
    }
    if (!csrf_valid($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
        json_response(403, ['error' => 'Missing or invalid CSRF token.']);
    }

    $input = json_input();
    try {
        $id = $books->create($input);
    } catch (ValidationException $e) {
        json_response(422, ['error' => $e->getMessage(), 'errors' => $e->errors()]);
    }
    json_response(201, ['data' => book_json($books->findWithCategory($id))], ['Location' => url('api/books.php?id=' . $id)]);
}

json_response(405, ['error' => 'Method not allowed.'], ['Allow' => 'GET, POST']);
