<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pageTitle = 'LMS Materials & Advisories';
$activeNav = 'lms';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Add Study Material</h2></div>
    <form id="adMatForm">
      <div class="sb-form-grid">
        <div class="sb-field"><label>Track</label><select name="track_slug"><option value="agniveer-gd">agniveer-gd</option><option value="agniveer-tradesman">agniveer-tradesman</option><option value="agniveer-technical">agniveer-technical</option><option value="agniveer-clerk">agniveer-clerk</option><option value="all">all</option></select></div>
        <div class="sb-field"><label>Type</label><select name="resource_type"><option value="notes">notes</option><option value="pdf">pdf</option><option value="video">video</option></select></div>
        <div class="sb-field"><label>Subject</label><input name="subject" required value="General Knowledge" /></div>
        <div class="sb-field"><label>Chapter</label><input name="chapter" placeholder="Optional" /></div>
      </div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Title</label><input name="title" required /></div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>External URL (optional)</label><input name="resource_url" type="url" placeholder="https://…" /></div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Description</label><textarea name="description" rows="2"></textarea></div>
      <button type="submit" class="sb-btn sb-btn-dark sb-btn-sm" style="margin-top:1rem;">Publish Material</button>
    </form>
  </div>

  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Publish Recruitment Advisory</h2></div>
    <form id="adNoticeForm">
      <div class="sb-form-grid">
        <div class="sb-field"><label>Category</label><input name="category" value="Advisory" required /></div>
        <div class="sb-field"><label>Priority</label><select name="priority"><option value="normal">normal</option><option value="important">important</option></select></div>
      </div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Title</label><input name="title" required /></div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Message</label><textarea name="body" rows="4" required></textarea></div>
      <button type="submit" class="sb-btn sb-btn-gold sb-btn-sm" style="margin-top:1rem;">Publish Notice</button>
    </form>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Published Study Materials</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Title</th><th>Track / Subject</th><th>Type</th><th>Action</th></tr></thead>
      <tbody id="adMatBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Published Advisories</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Title</th><th>Category</th><th>Priority</th><th>Action</th></tr></thead>
      <tbody id="adNoticeBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadAll() {
    try {
      const mData = await window.sbApi('../api/admin/resources.php?type=materials');
      const mBody = document.getElementById('adMatBody');
      mBody.innerHTML = !mData.items.length ? '<tr><td colspan="4" class="sb-empty-state">No materials.</td></tr>'
        : mData.items.map(function (m) {
            return '<tr><td><strong>' + window.sbEscapeHtml(m.title) + '</strong></td>'
              + '<td>' + window.sbEscapeHtml(m.track_slug + ' / ' + m.subject) + '</td>'
              + '<td>' + window.sbEscapeHtml(m.resource_type) + '</td>'
              + '<td><button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-del-mat="' + m.id + '">Delete</button></td></tr>';
          }).join('');
      mBody.querySelectorAll('[data-del-mat]').forEach(function (b) {
        b.addEventListener('click', async function () {
          try {
            await window.sbApi('../api/admin/resources.php', { method: 'POST', body: { action: 'delete', type: 'material', id: Number(b.dataset.delMat) } });
            loadAll();
          } catch (err) { window.sbToast(err.message, true); }
        });
      });

      const nData = await window.sbApi('../api/admin/resources.php?type=notifications');
      const nBody = document.getElementById('adNoticeBody');
      nBody.innerHTML = !nData.items.length ? '<tr><td colspan="4" class="sb-empty-state">No advisories.</td></tr>'
        : nData.items.map(function (n) {
            return '<tr><td><strong>' + window.sbEscapeHtml(n.title) + '</strong></td>'
              + '<td>' + window.sbEscapeHtml(n.category) + '</td>'
              + '<td>' + window.sbEscapeHtml(n.priority) + '</td>'
              + '<td><button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-del-not="' + n.id + '">Delete</button></td></tr>';
          }).join('');
      nBody.querySelectorAll('[data-del-not]').forEach(function (b) {
        b.addEventListener('click', async function () {
          try {
            await window.sbApi('../api/admin/resources.php', { method: 'POST', body: { action: 'delete', type: 'notification', id: Number(b.dataset.delNot) } });
            loadAll();
          } catch (err) { window.sbToast(err.message, true); }
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('adMatForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/admin/resources.php', {
        method: 'POST',
        body: { type: 'material', track_slug: f.track_slug.value, resource_type: f.resource_type.value, subject: f.subject.value.trim(), chapter: f.chapter.value.trim(), title: f.title.value.trim(), resource_url: f.resource_url.value.trim(), description: f.description.value.trim() },
      });
      f.reset();
      window.sbToast('Material published.');
      loadAll();
    } catch (err) { window.sbToast(err.message, true); }
  });

  document.getElementById('adNoticeForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/admin/resources.php', {
        method: 'POST',
        body: { type: 'notification', category: f.category.value.trim(), priority: f.priority.value, title: f.title.value.trim(), body: f.body.value.trim() },
      });
      f.reset();
      window.sbToast('Advisory published.');
      loadAll();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadAll();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
