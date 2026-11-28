<?php
declare(strict_types=1);

final class Database
{
    private static ?PDO $pdo = null;
    private static array $settings = [];

    public static function configure(array $settings): void
    {
        self::$settings = $settings;
    }

    public static function connection(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }

        $s = self::$settings;
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $s['host'], $s['port'], $s['name']);

        try {
            self::$pdo = new PDO($dsn, $s['user'], $s['pass'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $e) {
            throw new RuntimeException('Could not connect to the database. Make sure MySQL is running in XAMPP and the deptlib database has been imported.', 0, $e);
        }

        return self::$pdo;
    }
}
