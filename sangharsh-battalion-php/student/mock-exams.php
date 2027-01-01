<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$pageTitle = 'Mock Exams & Smart Question Bank';
$activeNav = 'mock-exams';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel" id="examListPanel">
  <div class="sb-panel-head"><h2>Available Mock Tests</h2></div>
  <div class="sb-grid-3" id="examListGrid"><p class="sb-empty-state">Loading mock exams…</p></div>
</section>

<section class="sb-panel" id="examRunnerPanel" hidden>
  <div class="sb-panel-head">
    <h2 id="runnerTitle">Mock Exam</h2>
    <button type="button" class="sb-btn sb-btn-outline-dark sb-btn-sm" id="runnerCancelBtn">Back to List</button>
  </div>
  <form id="examRunnerForm">
    <div id="runnerQuestions"></div>
    <div style="margin-top:1.5rem;"><button type="submit" class="sb-btn sb-btn-gold">Submit Exam &amp; Score</button></div>
  </form>
</section>

<section class="sb-panel">
  <div class="sb-panel-head"><h2>My Recent Exam Results</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>Exam</th><th>Score</th><th>Correct / Wrong</th><th>Submitted</th></tr></thead>
      <tbody id="examHistoryBody"><tr><td colspan="4" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  let activeExamId = 0;

  async function loadList() {
    try {
      const data = await window.sbApi('../api/student/mock-exams.php');
      const grid = document.getElementById('examListGrid');
      if (!data.exams.length) {
        grid.innerHTML = '<p class="sb-empty-state">No mock exams published yet.</p>';
      } else {
        grid.innerHTML = data.exams.map(function (ex) {
          return '<article class="sb-card">'
            + '<span class="sb-card-code">' + window.sbEscapeHtml(ex.difficulty) + ' &middot; ' + ex.duration_minutes + ' MIN</span>'
            + '<h3>' + window.sbEscapeHtml(ex.title) + '</h3>'
            + '<p>Track: ' + window.sbEscapeHtml(ex.track_slug) + ' &middot; Total Marks: ' + ex.total_marks + '</p>'
            + '<button type="button" class="sb-btn sb-btn-dark sb-btn-sm" data-start-exam="' + ex.id + '" style="margin-top:0.9rem;">Start Mock Test</button>'
            + '</article>';
        }).join('');
        grid.querySelectorAll('[data-start-exam]').forEach(function (btn) {
          btn.addEventListener('click', function () { startExam(btn.getAttribute('data-start-exam')); });
        });
      }

      const tbody = document.getElementById('examHistoryBody');
      if (!data.history.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="sb-empty-state">No attempts yet.</td></tr>';
      } else {
        tbody.innerHTML = data.history.map(function (h) {
          return '<tr><td>' + window.sbEscapeHtml(h.title) + '</td>'
            + '<td><strong>' + h.score + ' / ' + h.total_marks + '</strong></td>'
            + '<td>' + h.correct_count + ' / ' + h.wrong_count + '</td>'
            + '<td>' + window.sbEscapeHtml(h.submitted_at) + '</td></tr>';
        }).join('');
      }
    } catch (err) { window.sbToast(err.message, true); }
  }

  async function startExam(id) {
    try {
      const data = await window.sbApi('../api/student/mock-exams.php?exam_id=' + encodeURIComponent(id));
      activeExamId = Number(id);
      document.getElementById('runnerTitle').textContent = data.exam.title;
      document.getElementById('runnerQuestions').innerHTML = data.questions.map(function (q, i) {
        return '<div style="padding:1rem 0;border-bottom:1px solid #ece8de;">'
          + '<p class="sb-mono sb-card-code">Q' + (i + 1) + ' &middot; ' + window.sbEscapeHtml(q.subject) + ' (' + q.marks + ' marks)</p>'
          + '<p style="font-weight:600;margin:0.35rem 0 0.6rem;">' + window.sbEscapeHtml(q.question_text) + '</p>'
          + ['A','B','C','D'].map(function (opt) {
              const key = 'option_' + opt.toLowerCase();
              return '<label class="sb-quiz-option"><input type="radio" name="q_' + q.id + '" value="' + opt + '"> <strong>' + opt + '.</strong> ' + window.sbEscapeHtml(q[key]) + '</label>';
            }).join('')
          + '</div>';
      }).join('');
      document.getElementById('examListPanel').hidden = true;
      document.getElementById('examRunnerPanel').hidden = false;
    } catch (err) { window.sbToast(err.message, true); }
  }

  document.getElementById('runnerCancelBtn').addEventListener('click', function () {
    document.getElementById('examRunnerPanel').hidden = true;
    document.getElementById('examListPanel').hidden = false;
  });

  document.getElementById('examRunnerForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const answers = {};
    e.target.querySelectorAll('input[type="radio"]:checked').forEach(function (inp) {
      answers[inp.name.replace('q_', '')] = inp.value;
    });
    try {
      const res = await window.sbApi('../api/student/mock-exams.php', {
        method: 'POST',
        body: { exam_id: activeExamId, answers: answers },
      });
      window.sbToast('Submitted! Score: ' + res.score + ' / ' + res.total_marks + ' (' + res.correct_count + ' correct, ' + res.wrong_count + ' wrong)');
      document.getElementById('examRunnerPanel').hidden = true;
      document.getElementById('examListPanel').hidden = false;
      loadList();
    } catch (err) { window.sbToast(err.message, true); }
  });

  loadList();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
