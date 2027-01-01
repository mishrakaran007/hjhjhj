<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$pdo = sb_db();
$stmt = $pdo->query('SELECT id, track_slug, subject, chapter, title, resource_type, resource_url, description FROM study_materials WHERE is_published = 1 ORDER BY created_at DESC');
$materials = $stmt->fetchAll();
$notices = $pdo->query('SELECT title, category, body, priority, published_at FROM notifications ORDER BY published_at DESC LIMIT 8')->fetchAll();

$pageTitle = 'Learning Centre & Study Materials';
$activeNav = 'learning';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>Study Materials &amp; Notes</h2></div>
  <?php if (!$materials): ?>
    <p class="sb-empty-state">No study materials published yet.</p>
  <?php else: ?>
    <div class="sb-grid-3">
      <?php foreach ($materials as $m): ?>
        <article class="sb-card">
          <span class="sb-card-code"><?= sb_e($m['subject']) ?> &middot; <?= sb_e($m['resource_type']) ?></span>
          <h3><?= sb_e($m['title']) ?></h3>
          <p><?= sb_e($m['description']) ?></p>
          <div class="sb-meta-list">
            <span>Track: <?= sb_e($m['track_slug']) ?></span>
            <?php if (!empty($m['chapter'])): ?><span>Chapter: <?= sb_e($m['chapter']) ?></span><?php endif; ?>
            <?php if (!empty($m['resource_url'])): ?>
              <a href="<?= sb_e($m['resource_url']) ?>" target="_blank" rel="noopener noreferrer" style="color:#1f3327;text-decoration:underline;font-weight:600;">Open Resource</a>
            <?php endif; ?>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Recruitment Notifications &amp; Advisories</h2></div>
  <div class="sb-grid-2">
    <?php foreach ($notices as $n): ?>
      <article class="sb-card">
        <span class="sb-card-code"><?= sb_e($n['category']) ?><?= $n['priority'] === 'important' ? ' · IMPORTANT' : '' ?></span>
        <h3><?= sb_e($n['title']) ?></h3>
        <p><?= sb_e($n['body']) ?></p>
      </article>
    <?php endforeach; ?>
  </div>
</section>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
