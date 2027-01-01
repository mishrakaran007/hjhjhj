<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/auth-check.php';
$roleUser = sb_require_page_role(['admin']);
$pageTitle = 'Users, Roles & Executive Assignment';
$activeNav = 'users';
require_once __DIR__ . '/_nav.php';
require_once __DIR__ . '/../includes/header.php';
?>
<section class="sb-panel">
  <div class="sb-panel-head"><h2>All Registered Accounts</h2></div>
  <div class="sb-table-wrap">
    <table class="sb-table">
      <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Assigned Executive</th><th>Premium</th></tr></thead>
      <tbody id="adUsersBody"><tr><td colspan="5" class="sb-empty-state">Loading…</td></tr></tbody>
    </table>
  </div>
</section>

<script>
document.addEventListener('DOMContentLoaded', function () {
  async function loadUsers() {
    try {
      const data = await window.sbApi('../api/admin/users.php');
      const users = data.users || [];
      const execs = users.filter(function (u) { return u.role === 'executive' && u.status === 'active'; });
      const tbody = document.getElementById('adUsersBody');
      if (!users.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="sb-empty-state">No users found.</td></tr>';
        return;
      }
      tbody.innerHTML = users.map(function (u) {
        const assignHtml = u.role === 'student'
          ? '<select data-assign="' + u.id + '" style="padding:0.35rem;border:1px solid #d3cdbd;">'
            + '<option value="0">Unassigned</option>'
            + execs.map(function (ex) {
                return '<option value="' + ex.id + '"' + (Number(u.executive_id) === Number(ex.id) ? ' selected' : '') + '>' + window.sbEscapeHtml(ex.full_name) + '</option>';
              }).join('')
            + '</select>'
          : '—';
        return '<tr><td><strong>' + window.sbEscapeHtml(u.full_name) + '</strong><br /><span style="font-size:0.78rem;color:#54574d;">' + window.sbEscapeHtml(u.email) + '</span></td>'
          + '<td><select data-role="' + u.id + '" style="padding:0.35rem;border:1px solid #d3cdbd;">'
          + ['student','executive','admin'].map(function (r) { return '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + r + '</option>'; }).join('')
          + '</select></td>'
          + '<td><select data-status="' + u.id + '" style="padding:0.35rem;border:1px solid #d3cdbd;">'
          + ['active','suspended'].map(function (s) { return '<option value="' + s + '"' + (u.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('')
          + '</select></td>'
          + '<td>' + assignHtml + '</td>'
          + '<td>' + (Number(u.has_premium) > 0 ? '<span class="sb-status-chip is-gold">Active</span>' : '<span class="sb-status-chip">Standard</span>') + '</td></tr>';
      }).join('');

      tbody.querySelectorAll('[data-role]').forEach(function (sel) {
        sel.addEventListener('change', async function () {
          try {
            await window.sbApi('../api/admin/users.php', { method: 'POST', body: { action: 'update_role', user_id: Number(sel.dataset.role), role: sel.value } });
            window.sbToast('Role updated.');
            loadUsers();
          } catch (err) { window.sbToast(err.message, true); loadUsers(); }
        });
      });
      tbody.querySelectorAll('[data-status]').forEach(function (sel) {
        sel.addEventListener('change', async function () {
          try {
            await window.sbApi('../api/admin/users.php', { method: 'POST', body: { action: 'update_status', user_id: Number(sel.dataset.status), status: sel.value } });
            window.sbToast('Account status updated.');
          } catch (err) { window.sbToast(err.message, true); loadUsers(); }
        });
      });
      tbody.querySelectorAll('[data-assign]').forEach(function (sel) {
        sel.addEventListener('change', async function () {
          try {
            await window.sbApi('../api/admin/users.php', { method: 'POST', body: { action: 'assign_executive', student_id: Number(sel.dataset.assign), executive_id: Number(sel.value) } });
            window.sbToast('Executive assignment saved.');
          } catch (err) { window.sbToast(err.message, true); }
        });
      });
    } catch (err) { window.sbToast(err.message, true); }
  }
  loadUsers();
});
</script>
<?php require_once __DIR__ . '/../includes/footer.php'; ?>
