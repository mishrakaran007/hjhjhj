<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pageTitle = 'Media Library';
$activeNav = 'media';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel" style="max-width:700px;">
  <div class="sb-panel-head"><h2>Upload Media Asset</h2></div>
  <form id="adMediaForm" enctype="multipart/form-data">
    <div class="sb-form-grid">
      <div class="sb-field"><label>Title</label><input name="title" required placeholder="e.g. Rally Banner" /></div>
      <div class="sb-field"><label>Category</label><input name="category" value="general" /></div>
    </div>
    <div class="sb-field" style="margin-top:0.8rem;"><label>File (JPG / PNG / WebP / PDF, max 8MB)</label><input type="file" name="media_file" accept=".jpg,.jpeg,.png,.webp,.pdf" required /></div>
    <button type="submit" class="sb-btn sb-btn-dark sb-btn-sm" style="margin-top:1rem;">Upload Media</button>
  </form>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Stored Media Assets</h2></div>
  <div class="sb-grid-3" id="adMediaGrid"><p class="sb-empty-state">Loading…</p></div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadMedia() {
    try {
      const data = await window.sbApi('../api/admin/resources.php?type=media');
      const grid = document.getElementById('adMediaGrid');
      grid.innerHTML = !data.items.length ? '<p class="sb-empty-state">No media uploaded yet.</p>'
        : data.items.map(function (m) {
            const isImg = (m.mime_type || '').startsWith('image/');
            return '<article class="sb-card">'
              + (isImg ? '<img src="../' + window.sbEscapeHtml(m.file_path) + '" alt="' + window.sbEscapeHtml(m.title) + '" style="width:100%;height:140px;object-fit:cover;margin-bottom:0.75rem;border:1px solid #ece8de;" />' : '')
              + '<span class="sb-card-code">' + window.sbEscapeHtml(m.category) + '</span>'
              + '<h3 style="font-size:1.1rem;">' + window.sbEscapeHtml(m.title) + '</h3>'
              + '<div style="display:flex;gap:0.5rem;margin-top:0.75rem;">'
              + '<a class="sb-btn sb-btn-outline-dark sb-btn-sm" href="../' + window.sbEscapeHtml(m.file_path) + '" target="_blank">Open</a>'
              + '<button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-del-m="' + m.id + '">Delete</button>'
              + '</div></article>';
          }).join('');
      grid.querySelectorAll('[data-del-m]').forEach(function (b) {
        b.addEventListener('click', async function () {
          try {
            await window.sbApi('../api/admin/resources.php', { method: 'POST', body: { action: 'delete', type: 'media', id: Number(b.dataset.delM) } });
            loadMedia();
          } catch (err) { window.sbToast(err.message, true); }
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('adMediaForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await window.sbApi('../api/admin/resources.php', { method: 'POST', body: new FormData(e.target) });
      e.target.reset();
      window.sbToast('Media uploaded.');
      loadMedia();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadMedia();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
