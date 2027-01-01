<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$pageTitle = 'Support Tickets';
$activeNav = 'support';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel" style="max-width:780px;">
  <div class="sb-panel-head"><h2>Raise a New Support Request</h2></div>
  <form id="stTicketForm">
    <div class="sb-form-grid">
      <div class="sb-field"><label>Subject</label><input name="subject" required placeholder="Brief subject" /></div>
      <div class="sb-field">
        <label>Category</label>
        <select name="category">
          <option value="General">General</option>
          <option value="Written Study">Written Study</option>
          <option value="Mock Exam">Mock Exam</option>
          <option value="Application & Documents">Application &amp; Documents</option>
        </select>
      </div>
    </div>
    <div class="sb-field" style="margin-top:0.85rem;"><label>Message</label><textarea name="message" rows="3" required placeholder="Describe how we can help…"></textarea></div>
    <button type="submit" class="sb-btn sb-btn-dark" style="margin-top:1rem;">Submit Ticket</button>
  </form>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>My Ticket History</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Subject</th><th>Category</th><th>Status</th><th>Officer Reply</th></tr></thead>
      <tbody id="stTicketBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadTickets() {
    try {
      const data = await window.sbApi('../api/student/support.php');
      const tbody = document.getElementById('stTicketBody');
      if (!data.tickets.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="sb-empty-state">No tickets raised yet.</td></tr>';
        return;
      }
      tbody.innerHTML = data.tickets.map(function (t) {
        return '<tr><td><strong>' + window.sbEscapeHtml(t.subject) + '</strong><div style="font-size:0.8rem;color:#54574d;">' + window.sbEscapeHtml(t.message) + '</div></td>'
          + '<td>' + window.sbEscapeHtml(t.category) + '</td>'
          + '<td><span class="sb-status-chip">' + window.sbEscapeHtml(t.status) + '</span></td>'
          + '<td>' + (t.reply ? window.sbEscapeHtml(t.reply) : '<em>Awaiting response</em>') + '</td></tr>';
      }).join('');
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('stTicketForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/student/support.php', {
        method: 'POST',
        body: { subject: f.subject.value.trim(), category: f.category.value, message: f.message.value.trim() },
      });
      f.reset();
      window.sbToast('Support ticket submitted.');
      loadTickets();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadTickets();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
