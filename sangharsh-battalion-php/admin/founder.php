<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pageTitle = 'Founder DP, Profile & Questions';
$activeNav = 'founder';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Founder Portrait (DP)</h2></div>
    <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;">
      <div class="sb-founder-frame" style="max-width:150px;aspect-ratio:1/1;">
        <img id="adFounderPreview" src="" alt="Founder DP" hidden />
        <div id="adFounderFallback" class="sb-founder-fallback" style="padding:1rem;"><strong>MK</strong></div>
      </div>
      <form id="adFounderPhotoForm" enctype="multipart/form-data">
        <div class="sb-field"><label>Upload JPEG / PNG / WebP (max 8MB)</label><input type="file" name="photo" accept=".jpg,.jpeg,.png,.webp" required /></div>
        <button type="submit" class="sb-btn sb-btn-gold sb-btn-sm" style="margin-top:0.85rem;">Upload Founder DP</button>
      </form>
    </div>
  </div>
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Public Founder Profile</h2></div>
    <form id="adFounderForm">
      <div class="sb-form-grid">
        <div class="sb-field"><label>Full Name</label><input name="full_name" required /></div>
        <div class="sb-field"><label>Designation</label><input name="designation" required /></div>
        <div class="sb-field"><label>Email</label><input name="email" type="email" required /></div>
        <div class="sb-field"><label>Mobile</label><input name="mobile" required /></div>
      </div>
      <div class="sb-field" style="margin-top:0.85rem;"><label>Journey Story</label><textarea name="story_text" rows="4" required></textarea></div>
      <button type="submit" class="sb-btn sb-btn-dark sb-btn-sm" style="margin-top:1rem;">Save Profile</button>
    </form>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Aspirant Questions (Ask Karan Inbox)</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Ref / Student</th><th>Question</th><th>Status &amp; Reply</th></tr></thead>
      <tbody id="adFounderQBody"><tr><td colspan="3" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadFounder() {
    try {
      const data = await window.sbApi('../api/admin/founder.php');
      const p = data.profile || {};
      const f = document.getElementById('adFounderForm');
      ['full_name','designation','email','mobile','story_text'].forEach(function (k) {
        if (f.elements[k] && p[k] != null) f.elements[k].value = p[k];
      });
      if (p.photo_path) {
        const img = document.getElementById('adFounderPreview');
        img.src = '../' + p.photo_path + '?t=' + Date.now();
        img.hidden = false;
        document.getElementById('adFounderFallback').hidden = true;
      }

      const tbody = document.getElementById('adFounderQBody');
      tbody.innerHTML = !data.questions.length
        ? '<tr><td colspan="3" class="sb-empty-state">No aspirant questions submitted yet.</td></tr>'
        : data.questions.map(function (q) {
            return '<tr><td><strong>' + window.sbEscapeHtml(q.reference_number) + '</strong><br />' + window.sbEscapeHtml(q.student_name) + '<br /><span style="font-size:0.78rem;color:#54574d;">' + window.sbEscapeHtml(q.email) + '</span></td>'
              + '<td><span class="sb-card-code">' + window.sbEscapeHtml(q.category) + '</span><div>' + window.sbEscapeHtml(q.question) + '</div></td>'
              + '<td><div style="display:flex;flex-wrap:wrap;gap:0.4rem;">'
              + '<select data-q-status="' + q.id + '" style="padding:0.35rem;border:1px solid #d3cdbd;">'
              + ['pending','in_progress','answered','closed'].map(function (s) { return '<option value="' + s + '"' + (q.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('')
              + '</select>'
              + '<input data-q-resp="' + q.id + '" value="' + window.sbEscapeHtml(q.response || '') + '" placeholder="Response note" style="padding:0.35rem;border:1px solid #d3cdbd;min-width:170px;" />'
              + '<button type="button" class="sb-btn sb-btn-dark sb-btn-sm" data-save-q="' + q.id + '">Save</button>'
              + '</div></td></tr>';
          }).join('');

      tbody.querySelectorAll('[data-save-q]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          const id = Number(btn.dataset.saveQ);
          try {
            await window.sbApi('../api/admin/founder.php', {
              method: 'POST',
              body: {
                action: 'reply_question',
                id: id,
                status: tbody.querySelector('[data-q-status="' + id + '"]').value,
                response: tbody.querySelector('[data-q-resp="' + id + '"]').value.trim(),
              },
            });
            window.sbToast('Question updated.');
          } catch (err) { window.sbToast(err.message, true); }
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('adFounderPhotoForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await window.sbApi('../api/admin/founder.php', { method: 'POST', body: new FormData(e.target) });
      e.target.reset();
      window.sbToast('Founder DP uploaded and saved.');
      loadFounder();
    } catch (err) { window.sbToast(err.message, true); }
  });

  document.getElementById('adFounderForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/admin/founder.php', {
        method: 'POST',
        body: {
          action: 'update_profile',
          full_name: f.full_name.value.trim(),
          designation: f.designation.value.trim(),
          email: f.email.value.trim(),
          mobile: f.mobile.value.trim(),
          story_text: f.story_text.value.trim(),
        },
      });
      window.sbToast('Founder profile updated.');
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadFounder();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
