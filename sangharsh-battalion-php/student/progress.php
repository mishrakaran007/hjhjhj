<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$pageTitle = 'Daily Planner, Fitness & Progress';
$activeNav = 'progress';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Add Study / Fitness Log</h2></div>
    <form id="stProgressForm">
      <div class="sb-form-grid">
        <div class="sb-field">
          <label>Entry Type</label>
          <select name="entry_type">
            <option value="planner">Daily Study Planner</option>
            <option value="study">Study Hours</option>
            <option value="fitness">Physical Fitness</option>
          </select>
        </div>
        <div class="sb-field"><label>Date</label><input type="date" name="recorded_date" value="<?= sb_e(date('Y-m-d')) ?>" required /></div>
      </div>
      <div class="sb-field" style="margin-top:0.85rem;"><label>Title / Activity</label><input name="title" required placeholder="e.g. 1600m morning run / GK chapter revision" /></div>
      <div class="sb-form-grid" style="margin-top:0.85rem;">
        <div class="sb-field"><label>Subject or Metric</label><input name="subject_or_metric" placeholder="e.g. Running / Arithmetic" /></div>
        <div class="sb-field"><label>Value (optional)</label><input type="number" step="0.01" name="value_numeric" placeholder="e.g. 5.40" /></div>
      </div>
      <div class="sb-field" style="margin-top:0.85rem;"><label>Unit (optional)</label><input name="unit" placeholder="min / hrs / reps" /></div>
      <button type="submit" class="sb-btn sb-btn-dark" style="margin-top:1.1rem;">Add Entry</button>
    </form>
  </div>
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Exam Score Chart (%)</h2></div>
    <div class="sb-chart-box"><canvas id="stProgressChart"></canvas></div>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Saved Activity Logs</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Date</th><th>Type</th><th>Title</th><th>Value</th><th>Status</th><th>Action</th></tr></thead>
      <tbody id="stProgressBody"><tr><td colspan="6" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadLogs() {
    try {
      const data = await window.sbApi('../api/student/progress.php');
      const labels = (data.exam_history || []).map(function (e, idx) { return e.title || ('#' + (idx + 1)); });
      const vals = (data.exam_history || []).map(function (e) { return e.total_marks > 0 ? Math.round((Number(e.score) / Number(e.total_marks)) * 100) : 0; });
      if (labels.length) window.sbRenderProgressChart('stProgressChart', labels, vals, 'Mock Score (%)');

      const tbody = document.getElementById('stProgressBody');
      if (!data.logs.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="sb-empty-state">No entries yet. Add your first study or fitness goal above.</td></tr>';
        return;
      }
      tbody.innerHTML = data.logs.map(function (l) {
        return '<tr><td>' + window.sbEscapeHtml(l.recorded_date) + '</td>'
          + '<td><span class="sb-status-chip">' + window.sbEscapeHtml(l.entry_type) + '</span></td>'
          + '<td>' + window.sbEscapeHtml(l.title) + '</td>'
          + '<td>' + (l.value_numeric != null ? window.sbEscapeHtml(l.value_numeric + ' ' + (l.unit || '')) : '—') + '</td>'
          + '<td>' + (Number(l.is_completed) ? 'Done' : 'Active') + '</td>'
          + '<td><button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-toggle="' + l.id + '">Toggle</button> '
          + '<button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-del="' + l.id + '">Delete</button></td></tr>';
      }).join('');
      tbody.querySelectorAll('[data-toggle]').forEach(function (b) {
        b.addEventListener('click', async function () {
          await window.sbApi('../api/student/progress.php', { method: 'POST', body: { action: 'toggle', id: Number(b.dataset.toggle) } });
          loadLogs();
        });
      });
      tbody.querySelectorAll('[data-del]').forEach(function (b) {
        b.addEventListener('click', async function () {
          await window.sbApi('../api/student/progress.php', { method: 'POST', body: { action: 'delete', id: Number(b.dataset.del) } });
          loadLogs();
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('stProgressForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/student/progress.php', {
        method: 'POST',
        body: {
          entry_type: f.entry_type.value,
          recorded_date: f.recorded_date.value,
          title: f.title.value.trim(),
          subject_or_metric: f.subject_or_metric.value.trim(),
          value_numeric: f.value_numeric.value,
          unit: f.unit.value.trim(),
        },
      });
      f.reset();
      window.sbToast('Activity logged.');
      loadLogs();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadLogs();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
