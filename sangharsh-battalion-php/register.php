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
  <title>Student Registration — Sangharsh Battalion</title>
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
        <a href="login.php" class="sb-btn sb-btn-gold sb-btn-sm">Sign In</a>
      </div>
    </div>
  </header>

  <main class="sb-auth-wrap">
    <div class="sb-container">
      <div class="sb-auth-grid">
        <section class="sb-auth-meta">
          <div class="sb-eyebrow-row">
            <span class="sb-tricolour-bar" aria-hidden="true"><span></span><span></span><span></span></span>
            <span class="sb-mono sb-eyebrow">Free Student Onboarding</span>
          </div>
          <h2>Begin Your Structured Preparation</h2>
          <p style="margin-top:0.85rem;color:#d6d3c9;max-width:34rem;">
            Every new public registration automatically receives the <strong>Student</strong> role. Executive and Admin roles can only be assigned by an existing Administrator in the database or Admin Console.
          </p>
          <div class="sb-role-summary-item">
            <h3>What You Unlock Immediately</h3>
            <p>Track-specific notes, Agniveer GD mock exams, study &amp; physical fitness logs, Chart.js progress analytics, and direct support tickets.</p>
          </div>
        </section>

        <section class="sb-auth-panel">
          <p class="sb-mono sb-card-code">Default Role: Student</p>
          <h1>Create Student Account</h1>
          <div id="sbAuthNotice" class="sb-notice" hidden style="margin-top:1rem;"></div>
          <form id="sbRegisterForm" style="margin-top:1rem;">
            <div class="sb-field">
              <label for="regName">Full Name</label>
              <input id="regName" name="full_name" type="text" required placeholder="Enter your full name" />
            </div>
            <div class="sb-form-grid">
              <div class="sb-field">
                <label for="regEmail">Email Address</label>
                <input id="regEmail" name="email" type="email" autocomplete="email" required placeholder="you@example.com" />
              </div>
              <div class="sb-field">
                <label for="regPhone">Mobile Number</label>
                <input id="regPhone" name="phone" type="tel" placeholder="+91 XXXXX XXXXX" />
              </div>
            </div>
            <div class="sb-field">
              <label for="regTrack">Primary Preparation Track</label>
              <select id="regTrack" name="selected_track_slug">
                <option value="agniveer-gd">Agniveer General Duty (GD)</option>
                <option value="agniveer-tradesman">Agniveer Tradesman</option>
                <option value="agniveer-technical">Agniveer Technical</option>
                <option value="agniveer-clerk">Agniveer Clerk / SKT</option>
              </select>
            </div>
            <div class="sb-form-grid">
              <div class="sb-field">
                <label for="regPassword">Password (min 8 chars)</label>
                <input id="regPassword" name="password" type="password" minlength="8" autocomplete="new-password" required placeholder="Create password" />
              </div>
              <div class="sb-field">
                <label for="regConfirm">Confirm Password</label>
                <input id="regConfirm" name="confirm_password" type="password" minlength="8" autocomplete="new-password" required placeholder="Repeat password" />
              </div>
            </div>
            <button type="submit" class="sb-btn sb-btn-gold" style="width:100%;margin-top:1.35rem;">
              <i data-lucide="user-plus" aria-hidden="true"></i>
              <span>Create Student Account</span>
            </button>
          </form>
          <p style="margin-top:1.25rem;font-size:0.88rem;color:#54574d;">
            Already registered? <a href="login.php" style="color:#1f3327;font-weight:600;text-decoration:underline;">Sign in here</a>
          </p>
        </section>
      </div>
    </div>
  </main>

  <script src="https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js" defer></script>
  <script src="assets/js/auth.js" defer></script>
</body>
</html>
