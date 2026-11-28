<?php
declare(strict_types=1);

class Category extends Model
{
    protected function table(): string
    {
        return 'categories';
    }

    public function all(): array
    {
        return $this->db->query('SELECT id, name FROM categories ORDER BY name')->fetchAll();
    }
}
