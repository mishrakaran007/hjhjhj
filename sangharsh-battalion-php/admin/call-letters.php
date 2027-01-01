<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$students = sb_db()->query('SELECT id, full_name, email FROM users WHERE role = "student" ORDER BY full_name ASC')->fetchAll();
$pageTitle = 'Call Letters & Premium Subscriptions';
$activeNav = 'call-letters';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Upload Student Call Letter</h2></div>
    <form id="adCallForm" enctype="multipart/form-data">
      <div class="sb-field"><label>Student</label>
        <select name="student_id" required>
          <?php foreach ($students as $st): ?>
            <option value="<?= (int)$st['id'] ?>"><?= sb_e($st['full_name'] . ' (' . $st['email'] . ')') ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Title</label><input name="title" required placeholder="Rally Admit Card / Call Letter" /></div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Note</label><input name="note" placeholder="Optional instruction" /></div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>File (PDF / JPG / PNG, max 8MB)</label><input type="file" name="call_letter" accept=".pdf,.jpg,.jpeg,.png" required /></div>
      <button type="submit" class="sb-btn sb-btn-dark sb-btn-sm" style="margin-top:1rem;">Upload Call Letter</button>
    </form>
  </div>

  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Grant Premium Assistance Subscription</h2></div>
    <form id="adSubForm">
      <div class="sb-field"><label>Student</label>
        <select name="user_id" required>
          <?php foreach ($students as $st): ?>
            <option value="<?= (int)$st['id'] ?>"><?= sb_e($st['full_name'] . ' (' . $st['email'] . ')') ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="sb-form-grid" style="margin-top:0.8rem;">
        <div class="sb-field"><label>Plan Name</label><input name="plan_name" value="Premium Assistance Plan" required /></div>
        <div class="sb-field"><label>Validity (days)</label><input type="number" name="duration_days" value="180" required /></div>
      </div>
      <button type="submit" class="sb-btn sb-btn-gold sb-btn-sm" style="margin-top:1rem;">Activate Subscription</button>
    </form>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Uploaded Call Letters</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Student</th><th>Title</th><th>Uploaded</th><th>File</th></tr></thead>
      <tbody id="adCallBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Active &amp; Past Subscriptions</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Student</th><th>Plan</th><th>Valid Until</th><th>Status</th><th>Action</th></tr></thead>
      <tbody id="adSubBody"><tr><td colspan="5" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadAll() {
    try {
      const data = await window.sbApi('../api/admin/call-letters.php');
      document.getElementById('adCallBody').innerHTML = !data.call_letters.length ? '<tr><td colspan="4" class="sb-empty-state">No call letters uploaded.</td></tr>'
        : data.call_letters.map(function (c) {
            return '<tr><td><strong>' + window.sbEscapeHtml(c.student_name) + '</strong><br /><span style="font-size:0.78rem;color:#54574d;">' + window.sbEscapeHtml(c.student_email) + '</span></td>'
              + '<td>' + window.sbEscapeHtml(c.title) + '</td>'
              + '<td>' + window.sbEscapeHtml(c.uploaded_at) + '</td>'
              + '<td><a class="sb-btn sb-btn-outline-dark sb-btn-sm" href="../' + window.sbEscapeHtml(c.file_path) + '" target="_blank">View</a></td></tr>';
          }).join('');

      const sBody = document.getElementById('adSubBody');
      sBody.innerHTML = !data.subscriptions.length ? '<tr><td colspan="5" class="sb-empty-state">No subscriptions yet.</td></tr>'
        : data.subscriptions.map(function (s) {
            return '<tr><td><strong>' + window.sbEscapeHtml(s.full_name) + '</strong></td>'
              + '<td>' + window.sbEscapeHtml(s.plan_name) + '</td>'
              + '<td>' + window.sbEscapeHtml(s.ends_at || '—') + '</td>'
              + '<td><span class="sb-status-chip' + (s.status === 'active' ? ' is-gold' : '') + '">' + window.sbEscapeHtml(s.status) + '</span></td>'
              + '<td>' + (s.status === 'active' ? '<button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-revoke="' + s.id + '">Cancel</button>' : '—') + '</td></tr>';
          }).join('');
      sBody.querySelectorAll('[data-revoke]').forEach(function (b) {
        b.addEventListener('click', async function () {
          await window.sbApi('../api/admin/call-letters.php', { method: 'POST', body: { action: 'revoke_subscription', subscription_id: Number(b.dataset.revoke) } });
          loadAll();
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('adCallForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await window.sbApi('../api/admin/call-letters.php', { method: 'POST', body: new FormData(e.target) });
      e.target.reset();
      window.sbToast('Call letter uploaded.');
      loadAll();
    } catch (err) { window.sbToast(err.message, true); }
  });

  document.getElementById('adSubForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/admin/call-letters.php', { method: 'POST', body: { action: 'grant_subscription', user_id: Number(f.user_id.value), plan_name: f.plan_name.value.trim(), duration_days: Number(f.duration_days.value) } });
      window.sbToast('Subscription activated.');
      loadAll();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadAll();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
