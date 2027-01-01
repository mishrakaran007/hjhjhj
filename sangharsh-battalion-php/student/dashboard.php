<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$pageTitle = 'Student Dashboard';
$activeNav = 'dashboard';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-kpi-grid">
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Exams Attempted</div>
    <div class="sb-kpi-val" id="stExamCount">—</div>
  </article>
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Planner / Fit Logs</div>
    <div class="sb-kpi-val" id="stProgressCount">—</div>
  </article>
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Support Tickets</div>
    <div class="sb-kpi-val" id="stTicketCount">—</div>
  </article>
  <article class="sb-card sb-kpi-card">
    <div class="sb-kpi-label">Call Letter Access</div>
    <div class="sb-kpi-val" id="stPremiumStatus" style="font-size:1.1rem;padding-top:0.45rem;">Checking…</div>
  </article>
</section>

<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head">
      <h2>Mock Exam Performance Trend</h2>
      <a href="mock-exams.php" class="sb-btn sb-btn-dark sb-btn-sm">Take Mock</a>
    </div>
    <div class="sb-chart-box"><canvas id="stScoreChart"></canvas></div>
  </div>
  <div class="sb-panel">
    <div class="sb-panel-head">
      <h2>Recommended Study Materials</h2>
      <a href="learning.php" class="sb-btn sb-btn-outline-dark sb-btn-sm">View All</a>
    </div>
    <div id="stRecentMaterials"><p class="sb-empty-state">Loading resources…</p></div>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', async function () {
  try {
    const data = await window.sbApi('../api/student/overview.php');
    document.getElementById('stExamCount').textContent = data.counts.exams_taken;
    document.getElementById('stProgressCount').textContent = data.counts.progress_logs;
    document.getElementById('stTicketCount').textContent = data.counts.tickets;
    document.getElementById('stPremiumStatus').textContent = data.premium_active ? 'ACTIVE' : 'STANDARD';

    const labels = (data.recent_exams || []).map(function (e, idx) { return e.title || ('Mock ' + (idx + 1)); });
    const vals = (data.recent_exams || []).map(function (e) {
      return e.total_marks > 0 ? Math.round((Number(e.score) / Number(e.total_marks)) * 100) : 0;
    });
    if (labels.length > 0) {
      window.sbRenderProgressChart('stScoreChart', labels, vals, 'Score (%)');
    } else {
      document.getElementById('stScoreChart').parentElement.innerHTML = '<p class="sb-empty-state">Attempt your first mock exam to see your score chart here.</p>';
    }

    const matWrap = document.getElementById('stRecentMaterials');
    if (!data.materials || data.materials.length === 0) {
      matWrap.innerHTML = '<p class="sb-empty-state">No materials published for your track yet.</p>';
    } else {
      matWrap.innerHTML = data.materials.map(function (m) {
        return '<div style="padding:0.7rem 0;border-bottom:1px solid #ece8de;">'
          + '<span class="sb-card-code">' + window.sbEscapeHtml(m.subject) + ' &middot; ' + window.sbEscapeHtml(m.resource_type) + '</span>'
          + '<div style="font-weight:600;margin-top:0.2rem;">' + window.sbEscapeHtml(m.title) + '</div>'
          + '</div>';
      }).join('');
    }
  } catch (err) {
    window.sbToast(err.message, true);
  }
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
