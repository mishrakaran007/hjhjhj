<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['student']);
$pageTitle = 'My Student Profile';
$activeNav = 'profile';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel" style="max-width:820px;">
  <div class="sb-panel-head"><h2>Personal &amp; Recruitment Profile</h2></div>
  <form id="stProfileForm">
    <div class="sb-form-grid">
      <div class="sb-field"><label>Full Name</label><input name="full_name" required /></div>
      <div class="sb-field"><label>Email (read-only)</label><input name="email" readonly style="background:#f3f0e8;" /></div>
      <div class="sb-field"><label>Mobile Number</label><input name="phone" /></div>
      <div class="sb-field">
        <label>Preparation Track</label>
        <select name="selected_track_slug">
          <option value="agniveer-gd">Agniveer General Duty (GD)</option>
          <option value="agniveer-tradesman">Agniveer Tradesman</option>
          <option value="agniveer-technical">Agniveer Technical</option>
          <option value="agniveer-clerk">Agniveer Clerk / SKT</option>
        </select>
      </div>
      <div class="sb-field"><label>Date of Birth</label><input type="date" name="dob" /></div>
      <div class="sb-field"><label>State</label><input name="state_name" placeholder="e.g. Gujarat" /></div>
      <div class="sb-field"><label>Education Level</label><input name="education_level" placeholder="e.g. 12th Pass" /></div>
      <div class="sb-field"><label>Height (cm)</label><input type="number" step="0.1" name="height_cm" placeholder="170" /></div>
    </div>
    <div class="sb-field" style="margin-top:1rem;"><label>Target Exam</label><input name="target_exam" /></div>
    <div class="sb-field" style="margin-top:1rem;"><label>Preparation Goals</label><textarea name="bio" rows="3"></textarea></div>
    <div style="margin-top:1.25rem;"><button type="submit" class="sb-btn sb-btn-dark">Save Profile</button></div>
  </form>
</section>
<script>
document.addEventListener('DOMContentLoaded', async function () {
  const form = document.getElementById('stProfileForm');
  try {
    const data = await window.sbApi('../api/student/profile.php');
    const p = data.profile || {};
    ['full_name','email','phone','selected_track_slug','dob','state_name','education_level','height_cm','target_exam','bio'].forEach(function (k) {
      if (form.elements[k] && p[k] != null) form.elements[k].value = p[k];
    });
  } catch (err) { window.sbToast(err.message, true); }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    try {
      await window.sbApi('../api/student/profile.php', {
        method: 'POST',
        body: {
          full_name: form.full_name.value.trim(),
          phone: form.phone.value.trim(),
          selected_track_slug: form.selected_track_slug.value,
          dob: form.dob.value,
          state_name: form.state_name.value.trim(),
          education_level: form.education_level.value.trim(),
          height_cm: form.height_cm.value,
          target_exam: form.target_exam.value.trim(),
          bio: form.bio.value.trim(),
        },
      });
      window.sbToast('Student profile saved successfully.');
    } catch (err) { window.sbToast(err.message, true); }
  });
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
