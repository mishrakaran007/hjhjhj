<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/functions.php';

$existing = sb_current_user();
if ($existing && !empty($existing['role'])) {
    header('Location: ' . sb_role_api_redirect((string)$existing['role']));
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sign In — Sangharsh Battalion</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;500;600;700&family=Oswald:wght@500;600;700&family=Roboto+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/css/style.css" />
</head>
<body>
  <header class="sb-header">
    <div class="sb-container sb-nav-inner">
      <a href="index.php" class="sb-eyebrow-row">
        <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="sb-brand-text">Sangharsh Battalion</span>
      </a>
      <div class="sb-nav-actions">
        <a href="index.php" class="sb-btn sb-btn-outline sb-btn-sm">Back to Site</a>
        <a href="register.php" class="sb-btn sb-btn-gold sb-btn-sm">Create Account</a>
      </div>
    </div>
  </header>

  <main class="sb-auth-wrap">
    <div class="sb-container">
      <div class="sb-auth-grid">
        <section class="sb-auth-meta">
          <div class="sb-eyebrow-row">
            <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
            <span class="sb-mono sb-eyebrow">Unified Role-Based Authentication</span>
          </div>
          <h2>One Sign-In, Three Protected Workspaces</h2>
          <p style="margin-top:0.85rem;color:#d6d3c9;max-width:34rem;">
            After verifying your credentials against MySQL with PHP PDO and password hashing, the server automatically opens the dashboard assigned to your role.
          </p>
          <div class="sb-role-summary-item">
            <h3>Student Role</h3>
            <p>Learning centre, mock exams, smart question bank, daily planner, physical fitness tracker, support tickets, and optional premium call letters.</p>
          </div>
          <div class="sb-role-summary-item">
            <h3>Executive Role</h3>
            <p>Guidance officer desk restricted strictly to assigned students, application reviews, document verification, and support replies.</p>
          </div>
          <div class="sb-role-summary-item">
            <h3>Admin Role</h3>
            <p>Full system administration for users, assignments, Founder DP &amp; questions, LMS resources, mock exams, call letters, media, and audit logs.</p>
          </div>
        </section>

        <section class="sb-auth-panel">
          <p class="sb-mono sb-card-code">Member &amp; Staff Login</p>
          <h1>Sign In to Your Portal</h1>
          <div id="sbAuthNotice" class="sb-notice" hidden style="margin-top:1rem;"></div>
          <form id="sbLoginForm" style="margin-top:1rem;">
            <div class="sb-field">
              <label for="loginEmail">Email Address</label>
              <input id="loginEmail" name="email" type="email" autocomplete="email" required placeholder="you@example.com" />
            </div>
            <div class="sb-field">
              <label for="loginPassword">Password</label>
              <input id="loginPassword" name="password" type="password" autocomplete="current-password" required placeholder="Enter your password" />
            </div>
            <button type="submit" class="sb-btn sb-btn-dark" style="width:100%;margin-top:1.35rem;">
              <i data-lucide="log-in" aria-hidden="true"></i>
              <span>Sign In Securely</span>
            </button>
          </form>
          <p style="margin-top:1.25rem;font-size:0.88rem;color:#54574d;">
            New aspirant? <a href="register.php" style="color:#1f3327;font-weight:600;text-decoration:underline;">Create a Student Account</a>
          </p>
        </section>
      </div>
    </div>
  </main>

  <script src="https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js" defer></script>
  <script src="assets/js/auth.js" defer></script>
</body>
</html>
