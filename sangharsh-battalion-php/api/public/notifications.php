<?php
declare(strict_types=1);
require_once __DIR__ . '/../../includes/auth-check.php';

try {
    $stmt = sb_db()->query('SELECT id, title, category, track_slug, body, priority, published_at FROM notifications ORDER BY published_at DESC LIMIT 12');
    sb_json(['items' => $stmt->fetchAll()]);
} catch (Throwable) {
    sb_json(['error' => 'Could not load advisories.'], 500);
}
