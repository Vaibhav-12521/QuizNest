<?php
declare(strict_types=1);

class CoverUpload
{
    private const TYPES = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    private string $dir;
    private int $maxBytes;

    public function __construct(string $dir, int $maxBytes)
    {
        $this->dir = rtrim($dir, '/\\');
        $this->maxBytes = $maxBytes;
    }

    public function save(?array $file): ?string
    {
        if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            return null;
        }

        switch ($file['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new ValidationException(['cover' => 'The image is too big. The limit is ' . $this->limitText() . '.']);
            default:
                throw new ValidationException(['cover' => 'The upload did not finish. Please try again.']);
        }

        if ($file['size'] > $this->maxBytes) {
            throw new ValidationException(['cover' => 'The image is too big. The limit is ' . $this->limitText() . '.']);
        }
        if (!is_uploaded_file($file['tmp_name'])) {
            throw new ValidationException(['cover' => 'Invalid upload.']);
        }

        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        if (!isset(self::TYPES[$mime]) || @getimagesize($file['tmp_name']) === false) {
            throw new ValidationException(['cover' => 'Only JPG, PNG or WebP images are allowed.']);
        }

        if (!is_dir($this->dir) && !mkdir($this->dir, 0755, true)) {
            throw new RuntimeException('Upload folder is missing.');
        }

        $name = 'cover_' . bin2hex(random_bytes(10)) . '.' . self::TYPES[$mime];
        if (!move_uploaded_file($file['tmp_name'], $this->dir . DIRECTORY_SEPARATOR . $name)) {
            throw new RuntimeException('Could not save the uploaded image.');
        }

        return $name;
    }

    public function remove(?string $name): void
    {
        if ($name && preg_match('/^cover_[a-f0-9]{20}\.(jpg|png|webp)$/', $name)) {
            $path = $this->dir . DIRECTORY_SEPARATOR . $name;
            if (is_file($path)) {
                unlink($path);
            }
        }
    }

    private function limitText(): string
    {
        return round($this->maxBytes / 1048576, 1) . ' MB';
    }
}
