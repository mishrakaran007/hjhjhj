<?php
declare(strict_types=1);
/**
 * Shared Dashboard Chrome Header — used by student/, executive/, admin/ pages.
 * Expected variables before require: $pageTitle, $activeNav, $roleUser, $sidebarItems
 */
$pageTitle    = $pageTitle ?? 'Sangharsh Battalion Dashboard';
$activeNav    = $activeNav ?? 'dashboard';
$roleUser     = $roleUser ?? [];
$roleKey      = (string)($roleUser['role'] ?? 'student');
$sidebarItems = $sidebarItems ?? [];
$consoleLabel = match ($roleKey) {
    'admin'     => 'COMMAND CONSOLE',
    'executive' => 'OFFICER DESK',
    default     => 'STUDENT PORTAL',
};
$consoleTitle = match ($roleKey) {
    'admin'     => 'Admin Panel',
    'executive' => 'Executive Panel',
    default     => 'Student Dashboard',
};
$roleBadgeText = match ($roleKey) {
    'admin'     => 'Administrator',
    'executive' => 'Guidance Executive',
    default     => 'Student',
};
$consoleIcon = match ($roleKey) {
    'admin'     => 'shield',
    'executive' => 'briefcase',
    default     => 'graduation-cap',
};
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= sb_e($pageTitle) ?> — Sangharsh Battalion</title>
  <meta name="csrf-token" content="<?= sb_e(sb_csrf_token()) ?>" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&family=Oswald:wght@500;600;700&family=Roboto+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../assets/css/style.css" />
  <link rel="stylesheet" href="../assets/css/dashboard.css" />
  <link rel="stylesheet" href="../assets/css/responsive.css" />
</head>
<body class="sb-dash-body" data-role="<?= sb_e($roleKey) ?>">

  <!-- Fixed Top Bar -->
  <header class="sb-topbar">
    <div class="sb-topbar-left">
      <button type="button" class="sb-sidebar-toggle" id="sbSidebarToggle" aria-label="Toggle sidebar" aria-expanded="false">
        <i data-lucide="menu" aria-hidden="true"></i>
      </button>
      <a href="../index.php" class="sb-topbar-brand">
        <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
        <span>Sangharsh Battalion</span>
      </a>
    </div>
    <div class="sb-topbar-right">
      <span class="sb-role-pill sb-role-<?= sb_e($roleKey) ?>"><?= sb_e($roleBadgeText) ?></span>
      <span class="sb-topbar-user"><?= sb_e($roleUser['full_name'] ?? '') ?></span>
      <button type="button" class="sb-btn sb-btn-outline sb-btn-sm" id="sbLogoutBtn">
        <i data-lucide="log-out" aria-hidden="true"></i>
        <span>Sign Out</span>
      </button>
    </div>
  </header>

  <div class="sb-shell">
    <!-- Dedicated Role Sidebar -->
    <aside class="sb-sidebar" id="sbSidebar" aria-label="<?= sb_e($consoleTitle) ?> navigation">
      <div class="sb-sidebar-head">
        <p class="sb-mono sb-sidebar-eyebrow"><?= sb_e($consoleLabel) ?></p>
        <h2 class="sb-sidebar-title"><?= sb_e($consoleTitle) ?></h2>
        <p class="sb-sidebar-email"><?= sb_e($roleUser['email'] ?? '') ?></p>
      </div>
      <nav class="sb-sidebar-nav">
        <?php foreach ($sidebarItems as $item): ?>
          <a href="<?= sb_e($item['href']) ?>" class="sb-side-link <?= $activeNav === $item['id'] ? 'is-active' : '' ?>">
            <i data-lucide="<?= sb_e($item['icon']) ?>" aria-hidden="true"></i>
            <span><?= sb_e($item['label']) ?></span>
          </a>
        <?php endforeach; ?>
      </nav>
      <div class="sb-sidebar-foot">
        <a href="../index.php" class="sb-side-link">
          <i data-lucide="home" aria-hidden="true"></i>
          <span>Public Website</span>
        </a>
        <a href="../logout.php" class="sb-side-link">
          <i data-lucide="log-out" aria-hidden="true"></i>
          <span>Sign Out</span>
        </a>
      </div>
    </aside>
    <div class="sb-sidebar-backdrop" id="sbSidebarBackdrop"></div>

    <!-- Main Role Workspace -->
    <main class="sb-workspace">
      <header class="sb-cmd-banner">
        <div class="sb-cmd-identity">
          <span class="sb-cmd-emblem" aria-hidden="true">
            <i data-lucide="<?= sb_e($consoleIcon) ?>" aria-hidden="true"></i>
          </span>
          <div>
            <p class="sb-mono sb-cmd-eyebrow"><?= sb_e($consoleLabel) ?> &middot; <?= sb_e($roleBadgeText) ?></p>
            <h1 class="sb-cmd-title"><?= sb_e($pageTitle) ?></h1>
          </div>
        </div>
        <div class="sb-cmd-actions">
          <button type="button" class="sb-btn sb-btn-outline sb-btn-sm" data-sb-refresh>
            <i data-lucide="refresh-cw" aria-hidden="true"></i>
            <span>Refresh</span>
          </button>
        </div>
        <span class="sb-sweep-beam" aria-hidden="true"></span>
      </header>
      <div id="sbToast" class="sb-toast" role="status" aria-live="polite" hidden></div>
