<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['executive']);
$pageTitle = 'Executive Officer Dashboard';
$activeNav = 'dashboard';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-kpi-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Assigned Students</div>
    <div class="sb-kpi-val" id="exAssignedCount">—</div>
  </article>
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Open Applications</div>
    <div class="sb-kpi-val" id="exOpenApps">—</div>
  </article>
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Active Tickets</div>
    <div class="sb-kpi-val" id="exOpenTickets">—</div>
  </article>
</section>

<section class="sb-panel">
  <div class="sb-panel-head">
    <h2>Recently Assigned Aspirants</h2>
    <a href="assigned-students.php" class="sb-btn sb-btn-dark sb-btn-sm">View Directory</a>
  </div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Name</th><th>Email</th><th>Track</th><th>Assigned</th><th>Details</th></tr></thead>
      <tbody id="exRecentStudents"><tr><td colspan="5" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', async function () {
  try {
    const data = await window.sbApi('../api/executive/overview.php');
    document.getElementById('exAssignedCount').textContent = data.counts.assigned_students;
    document.getElementById('exOpenApps').textContent = data.counts.open_applications;
    document.getElementById('exOpenTickets').textContent = data.counts.open_tickets;
    const tbody = document.getElementById('exRecentStudents');
    if (!data.students.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="sb-empty-state">No students are currently assigned to your desk.</td></tr>';
      return;
    }
    tbody.innerHTML = data.students.map(function (s) {
      return '<tr><td><strong>' + window.sbEscapeHtml(s.full_name) + '</strong></td>'
        + '<td>' + window.sbEscapeHtml(s.email) + '</td>'
        + '<td><span class="sb-status-chip">' + window.sbEscapeHtml(s.selected_track_slug) + '</span></td>'
        + '<td>' + window.sbEscapeHtml(s.assigned_at) + '</td>'
        + '<td><a class="sb-btn sb-btn-outline-dark sb-btn-sm" href="student-details.php?id=' + s.id + '">Open</a></td></tr>';
    }).join('');
  } catch (err) { window.sbToast(err.message, true); }
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
