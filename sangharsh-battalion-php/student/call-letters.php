<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$hasPremium = sb_has_premium_access((int)$roleUser['id'], 'student');
$pageTitle = 'Premium Call Letters & Form Assistance';
$activeNav = 'call-letters';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<?php if (!$hasPremium): ?>
  <section class="sb-panel">
    <div class="sb-panel-head"><h2>Premium Assistance Required</h2><span class="sb-status-chip">Locked</span></div>
    <p>Free student learning, mock exams, planner, fitness logs, and support tickets remain completely open. Call letter vault and guided form-filling assistance require an active <strong>Premium Assistance Subscription</strong> activated by the Administrator.</p>
    <p class="sb-mono" style="font-size:0.78rem;color:#54574d;margin-top:0.85rem;">Contact: <?= sb_e(SB_FOUNDER_EMAIL) ?> &middot; <?= sb_e(SB_FOUNDER_PHONE) ?> (<?= sb_e(SB_HOURS) ?>)</p>
  </section>
<?php else: ?>
  <section class="sb-panel" style="max-width:780px;">
    <div class="sb-panel-head"><h2>Submit Form-Filling / Application Request</h2><span class="sb-status-chip is-gold">Premium Active</span></div>
    <form id="stAppForm" enctype="multipart/form-data">
      <div class="sb-form-grid">
        <div class="sb-field"><label>Category</label><input name="category_name" required value="Agniveer GD" /></div>
        <div class="sb-field"><label>Trade Preference</label><input name="trade_preference" placeholder="Optional trade" /></div>
        <div class="sb-field"><label>Cycle Label</label><input name="cycle_label" value="2026-2027" /></div>
        <div class="sb-field"><label>Supporting Doc (PDF/JPG/PNG, max 5MB)</label><input type="file" name="document" accept=".pdf,.jpg,.jpeg,.png" /></div>
      </div>
      <button type="submit" class="sb-btn sb-btn-gold" style="margin-top:1.1rem;">Submit Application Request</button>
    </form>
  </section>

  <section class="sb-panel">
    <div class="sb-panel-head"><h2>My Uploaded Call Letters</h2></div>
    <div id="stCallLetters"><p class="sb-empty-state">Loading…</p></div>
  </section>
<?php endif; ?>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>My Application Status</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Category</th><th>Cycle</th><th>Status</th><th>Officer Notes</th></tr></thead>
      <tbody id="stAppsBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadCallData() {
    try {
      const data = await window.sbApi('../api/student/call-letters.php');
      const appsBody = document.getElementById('stAppsBody');
      appsBody.innerHTML = !data.applications.length
        ? '<tr><td colspan="4" class="sb-empty-state">No applications submitted yet.</td></tr>'
        : data.applications.map(function (a) {
            return '<tr><td>' + window.sbEscapeHtml(a.category_name) + '</td>'
              + '<td>' + window.sbEscapeHtml(a.cycle_label) + '</td>'
              + '<td><span class="sb-status-chip is-gold">' + window.sbEscapeHtml(a.status) + '</span></td>'
              + '<td>' + window.sbEscapeHtml(a.executive_notes || '—') + '</td></tr>';
          }).join('');

      const lettersDiv = document.getElementById('stCallLetters');
      if (lettersDiv) {
        lettersDiv.innerHTML = !data.call_letters.length
          ? '<p class="sb-empty-state">No call letters uploaded for your account yet.</p>'
          : data.call_letters.map(function (c) {
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:0.85rem 0;border-bottom:1px solid #ece8de;">'
                + '<div><strong>' + window.sbEscapeHtml(c.title) + '</strong><div style="font-size:0.8rem;color:#54574d;">' + window.sbEscapeHtml(c.note || c.file_name) + '</div></div>'
                + '<a class="sb-btn sb-btn-dark sb-btn-sm" href="../' + window.sbEscapeHtml(c.file_path) + '" target="_blank" rel="noopener">Download</a></div>';
            }).join('');
      }
    } catch (err) { window.sbToast(err.message, true); }
  }

  const form = document.getElementById('stAppForm');
  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      try {
        await window.sbApi('../api/student/call-letters.php', { method: 'POST', body: new FormData(form) });
        form.reset();
        window.sbToast('Application request submitted.');
        loadCallData();
      } catch (err) { window.sbToast(err.message, true); }
    });
  }
  loadCallData();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
