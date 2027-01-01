<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

try {
    $stmt = sb_db()->query('SELECT full_name, designation, email, mobile, country_code, photo_path, story_text FROM founder_profile ORDER BY id ASC LIMIT 1');
    $profile = $stmt->fetch();
    sb_json(['profile' => $profile ?: null]);
} catch (Throwable) {
    sb_json(['error' => 'Could not load founder profile.'], 500);
}
