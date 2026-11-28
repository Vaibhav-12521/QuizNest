<?php
declare(strict_types=1);

class ValidationException extends Exception
{
    private array $errors;

    public function __construct(array $errors, string $message = 'Please fix the highlighted fields.')
    {
        parent::__construct($message);
        $this->errors = $errors;
    }

    public function errors(): array
    {
        return $this->errors;
    }
}
