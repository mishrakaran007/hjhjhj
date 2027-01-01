<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['executive']);
$pageTitle = 'Applications & Support Queue';
$activeNav = 'applications';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>Assigned Recruitment Applications</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Student</th><th>Category / Cycle</th><th>Document</th><th>Status &amp; Officer Notes</th></tr></thead>
      <tbody id="exAppsBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Assigned Support Tickets</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Student</th><th>Ticket</th><th>Reply &amp; Status</th></tr></thead>
      <tbody id="exTicketsBody"><tr><td colspan="3" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadQueue() {
    try {
      const data = await window.sbApi('../api/executive/applications.php');
      const appsBody = document.getElementById('exAppsBody');
      appsBody.innerHTML = !data.applications.length
        ? '<tr><td colspan="4" class="sb-empty-state">No applications assigned.</td></tr>'
        : data.applications.map(function (a) {
            return '<tr><td><strong>' + window.sbEscapeHtml(a.student_name) + '</strong><br /><span style="font-size:0.78rem;color:#54574d;">' + window.sbEscapeHtml(a.student_email) + '</span></td>'
              + '<td>' + window.sbEscapeHtml(a.category_name) + '<br /><span style="font-size:0.78rem;color:#54574d;">' + window.sbEscapeHtml(a.cycle_label) + '</span></td>'
              + '<td>' + (a.document_path ? '<a class="sb-btn sb-btn-outline-dark sb-btn-sm" href="../' + window.sbEscapeHtml(a.document_path) + '" target="_blank">Open Doc</a>' : '—') + '</td>'
              + '<td><div style="display:flex;flex-wrap:wrap;gap:0.4rem;">'
              + '<select data-app-status="' + a.id + '" style="padding:0.35rem;border:1px solid #d3cdbd;">'
              + ['pending','under_review','corrections_needed','submitted','completed'].map(function (st) {
                  return '<option value="' + st + '"' + (a.status === st ? ' selected' : '') + '>' + st + '</option>';
                }).join('')
              + '</select>'
              + '<input data-app-note="' + a.id + '" value="' + window.sbEscapeHtml(a.executive_notes || '') + '" placeholder="Officer note" style="padding:0.35rem;border:1px solid #d3cdbd;min-width:160px;" />'
              + '<button type="button" class="sb-btn sb-btn-dark sb-btn-sm" data-save-app="' + a.id + '">Save</button>'
              + '</div></td></tr>';
          }).join('');

      appsBody.querySelectorAll('[data-save-app]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = Number(btn.dataset.saveApp);
          const status = appsBody.querySelector('[data-app-status="' + id + '"]').value;
          const executive_notes = appsBody.querySelector('[data-app-note="' + id + '"]').value.trim();
          try {
            await window.sbApi('../api/executive/applications.php', { method: 'POST', body: { entity: 'application', id: id, status: status, executive_notes: executive_notes } });
            window.sbToast('Application updated.');
          } catch (err) { window.sbToast(err.message, true); }
        });
      });

      const tBody = document.getElementById('exTicketsBody');
      tBody.innerHTML = !data.tickets.length
        ? '<tr><td colspan="3" class="sb-empty-state">No support tickets assigned.</td></tr>'
        : data.tickets.map(function (t) {
            return '<tr><td><strong>' + window.sbEscapeHtml(t.student_name) + '</strong></td>'
              + '<td><strong>' + window.sbEscapeHtml(t.subject) + '</strong><div style="font-size:0.8rem;color:#54574d;">' + window.sbEscapeHtml(t.message) + '</div></td>'
              + '<td><div style="display:flex;flex-wrap:wrap;gap:0.4rem;">'
              + '<select data-tk-status="' + t.id + '" style="padding:0.35rem;border:1px solid #d3cdbd;">'
              + ['open','in_progress','resolved'].map(function (st) {
                  return '<option value="' + st + '"' + (t.status === st ? ' selected' : '') + '>' + st + '</option>';
                }).join('')
              + '</select>'
              + '<input data-tk-reply="' + t.id + '" value="' + window.sbEscapeHtml(t.reply || '') + '" placeholder="Type reply…" style="padding:0.35rem;border:1px solid #d3cdbd;min-width:180px;" />'
              + '<button type="button" class="sb-btn sb-btn-gold sb-btn-sm" data-save-tk="' + t.id + '">Send</button>'
              + '</div></td></tr>';
          }).join('');

      tBody.querySelectorAll('[data-save-tk]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = Number(btn.dataset.saveTk);
          const status = tBody.querySelector('[data-tk-status="' + id + '"]').value;
          const reply = tBody.querySelector('[data-tk-reply="' + id + '"]').value.trim();
          try {
            await window.sbApi('../api/executive/applications.php', { method: 'POST', body: { entity: 'ticket', id: id, status: status, reply: reply } });
            window.sbToast('Support reply saved.');
          } catch (err) { window.sbToast(err.message, true); }
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }
  loadQueue();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
