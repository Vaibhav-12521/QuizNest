<?php
return [
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => 'deptlib',
        'user' => 'root',
        'pass' => '',
    ],
    'loan_days' => 14,
    'fine_per_day' => 2,
    'max_active_loans' => 3,
    'cover_max_bytes' => 2 * 1024 * 1024,
];
