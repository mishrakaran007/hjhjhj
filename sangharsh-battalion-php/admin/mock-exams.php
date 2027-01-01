<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pageTitle = 'Mock Exams & Question Bank';
$activeNav = 'mock-exams';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-grid-2">
  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Create Mock Exam</h2></div>
    <form id="adExamForm">
      <div class="sb-field"><label>Title</label><input name="title" required placeholder="Agniveer GD Full Mock 02" /></div>
      <div class="sb-form-grid" style="margin-top:0.8rem;">
        <div class="sb-field"><label>Track</label><select name="track_slug"><option value="agniveer-gd">agniveer-gd</option><option value="agniveer-tradesman">agniveer-tradesman</option><option value="agniveer-technical">agniveer-technical</option><option value="agniveer-clerk">agniveer-clerk</option></select></div>
        <div class="sb-field"><label>Difficulty</label><select name="difficulty"><option value="Foundation">Foundation</option><option value="Standard">Standard</option><option value="Advanced">Advanced</option></select></div>
        <div class="sb-field"><label>Duration (min)</label><input type="number" name="duration_minutes" value="30" required /></div>
        <div class="sb-field"><label>Total Marks</label><input type="number" name="total_marks" value="20" required /></div>
      </div>
      <button type="submit" class="sb-btn sb-btn-dark sb-btn-sm" style="margin-top:1rem;">Create Exam</button>
    </form>
  </div>

  <div class="sb-panel">
    <div class="sb-panel-head"><h2>Add Question (MCQ)</h2></div>
    <form id="adQuestionForm">
      <div class="sb-form-grid">
        <div class="sb-field"><label>Mock Exam</label><select name="exam_id" id="adExamSelect"></select></div>
        <div class="sb-field"><label>Subject</label><input name="subject" value="General Knowledge" required /></div>
      </div>
      <div class="sb-field" style="margin-top:0.8rem;"><label>Question Text</label><textarea name="question_text" rows="2" required></textarea></div>
      <div class="sb-form-grid" style="margin-top:0.8rem;">
        <div class="sb-field"><label>Option A</label><input name="option_a" required /></div>
        <div class="sb-field"><label>Option B</label><input name="option_b" required /></div>
        <div class="sb-field"><label>Option C</label><input name="option_c" required /></div>
        <div class="sb-field"><label>Option D</label><input name="option_d" required /></div>
        <div class="sb-field"><label>Correct</label><select name="correct_option"><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option></select></div>
        <div class="sb-field"><label>Marks</label><input type="number" step="0.5" name="marks" value="2" required /></div>
      </div>
      <button type="submit" class="sb-btn sb-btn-gold sb-btn-sm" style="margin-top:1rem;">Add Question</button>
    </form>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Existing Mock Exams</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Title</th><th>Track</th><th>Duration / Marks</th><th>Action</th></tr></thead>
      <tbody id="adExamBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>Question Bank</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Exam</th><th>Subject</th><th>Question</th><th>Ans</th><th>Action</th></tr></thead>
      <tbody id="adQBody"><tr><td colspan="5" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadAll() {
    try {
      const eData = await window.sbApi('../api/admin/resources.php?type=exams');
      document.getElementById('adExamSelect').innerHTML = (eData.items || []).map(function (e) {
        return '<option value="' + e.id + '">' + window.sbEscapeHtml(e.title) + '</option>';
      }).join('');
      const eBody = document.getElementById('adExamBody');
      eBody.innerHTML = !eData.items.length ? '<tr><td colspan="4" class="sb-empty-state">No exams.</td></tr>'
        : eData.items.map(function (e) {
            return '<tr><td><strong>' + window.sbEscapeHtml(e.title) + '</strong></td>'
              + '<td>' + window.sbEscapeHtml(e.track_slug) + '</td>'
              + '<td>' + e.duration_minutes + ' min / ' + e.total_marks + ' marks</td>'
              + '<td><button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-del-ex="' + e.id + '">Delete</button></td></tr>';
          }).join('');
      eBody.querySelectorAll('[data-del-ex]').forEach(function (b) {
        b.addEventListener('click', async function () {
          try {
            await window.sbApi('../api/admin/resources.php', { method: 'POST', body: { action: 'delete', type: 'exam', id: Number(b.dataset.delEx) } });
            loadAll();
          } catch (err) { window.sbToast(err.message, true); }
        });
      });

      const qData = await window.sbApi('../api/admin/resources.php?type=questions');
      const qBody = document.getElementById('adQBody');
      qBody.innerHTML = !qData.items.length ? '<tr><td colspan="5" class="sb-empty-state">No questions.</td></tr>'
        : qData.items.map(function (q) {
            return '<tr><td>' + window.sbEscapeHtml(q.exam_title || 'Unlinked') + '</td>'
              + '<td>' + window.sbEscapeHtml(q.subject) + '</td>'
              + '<td>' + window.sbEscapeHtml(q.question_text) + '</td>'
              + '<td><strong>' + window.sbEscapeHtml(q.correct_option) + '</strong></td>'
              + '<td><button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" data-del-q="' + q.id + '">Delete</button></td></tr>';
          }).join('');
      qBody.querySelectorAll('[data-del-q]').forEach(function (b) {
        b.addEventListener('click', async function () {
          try {
            await window.sbApi('../api/admin/resources.php', { method: 'POST', body: { action: 'delete', type: 'question', id: Number(b.dataset.delQ) } });
            loadAll();
          } catch (err) { window.sbToast(err.message, true); }
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('adExamForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/admin/resources.php', {
        method: 'POST',
        body: { type: 'exam', title: f.title.value.trim(), track_slug: f.track_slug.value, difficulty: f.difficulty.value, duration_minutes: Number(f.duration_minutes.value), total_marks: Number(f.total_marks.value) },
      });
      f.reset();
      window.sbToast('Mock exam created.');
      loadAll();
    } catch (err) { window.sbToast(err.message, true); }
  });

  document.getElementById('adQuestionForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const f = e.target;
    try {
      await window.sbApi('../api/admin/resources.php', {
        method: 'POST',
        body: { type: 'question', exam_id: Number(f.exam_id.value), subject: f.subject.value.trim(), question_text: f.question_text.value.trim(), option_a: f.option_a.value.trim(), option_b: f.option_b.value.trim(), option_c: f.option_c.value.trim(), option_d: f.option_d.value.trim(), correct_option: f.correct_option.value, marks: Number(f.marks.value) },
      });
      f.reset();
      window.sbToast('Question added.');
      loadAll();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadAll();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
