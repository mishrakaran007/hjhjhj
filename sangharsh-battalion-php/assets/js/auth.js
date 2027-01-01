/* =====================================================================
   SANGHARSH BATTALION — Authentication Fetch JS (Login & Registration)
   ===================================================================== */
(function () {
  'use strict';

  function showNotice(el, message, isError) {
    if (!el) return;
    el.hidden = false;
    el.className = isError ? 'sb-notice is-error' : 'sb-notice';
    el.textContent = message;
  }

  async function fetchSession() {
    try {
      const res = await fetch('api/auth/session.php', { credentials: 'same-origin' });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  function initQueryNotice() {
    const notice = document.getElementById('sbAuthNotice');
    if (!notice) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'inactive') {
      showNotice(notice, 'Your session expired or your account is inactive. Please sign in again.', true);
    } else if (params.get('reason') === 'signed_out') {
      showNotice(notice, 'You have signed out safely.', false);
    } else if (params.get('next') === 'auth') {
      showNotice(notice, 'Please sign in to access your role dashboard.', false);
    } else if (params.get('registered') === '1') {
      showNotice(notice, 'Registration successful! Please sign in with your email and password.', false);
    }
  }

  function initLoginForm() {
    const form = document.getElementById('sbLoginForm');
    const notice = document.getElementById('sbAuthNotice');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const email = form.email.value.trim();
      const password = form.password.value;
      if (!email || !password) {
        showNotice(notice, 'Please enter both your email address and password.', true);
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;

      try {
        const res = await fetch('api/auth/login.php', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: password }),
        });
        const data = await res.json().catch(function () { return {}; });
        if (!res.ok) {
          showNotice(notice, data.error || 'Sign in failed. Please verify your credentials.', true);
          return;
        }
        showNotice(notice, 'Authenticated as ' + (data.user.role || 'student').toUpperCase() + '. Redirecting…', false);
        window.location.href = data.redirect || 'student/dashboard.php';
      } catch (err) {
        showNotice(notice, 'Unable to reach PHP auth API. Ensure Apache/PHP and MySQL are running.', true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function initRegisterForm() {
    const form = document.getElementById('sbRegisterForm');
    const notice = document.getElementById('sbAuthNotice');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const fullName = form.full_name.value.trim();
      const email = form.email.value.trim();
      const phone = form.phone.value.trim();
      const track = form.selected_track_slug.value;
      const password = form.password.value;
      const confirm = form.confirm_password.value;

      if (fullName.length < 2) {
        showNotice(notice, 'Please enter your full name.', true);
        return;
      }
      if (password.length < 8) {
        showNotice(notice, 'Password must be at least 8 characters long.', true);
        return;
      }
      if (password !== confirm) {
        showNotice(notice, 'Passwords do not match.', true);
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;

      try {
        const res = await fetch('api/auth/register.php', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: fullName,
            email: email,
            phone: phone,
            selected_track_slug: track,
            password: password,
          }),
        });
        const data = await res.json().catch(function () { return {}; });
        if (!res.ok) {
          showNotice(notice, data.error || 'Could not create your account.', true);
          return;
        }
        showNotice(notice, 'Account created! Redirecting to Student Dashboard…', false);
        window.location.href = data.redirect || 'student/dashboard.php';
      } catch (err) {
        showNotice(notice, 'Unable to reach PHP registration API. Ensure Apache/PHP and MySQL are running.', true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
    initQueryNotice();
    initLoginForm();
    initRegisterForm();

    // Auto-redirect authenticated user straight to their own role dashboard
    const session = await fetchSession();
    if (session && session.authenticated && session.redirect) {
      const formEl = document.getElementById('sbLoginForm') || document.getElementById('sbRegisterForm');
      if (formEl) {
        const notice = document.getElementById('sbAuthNotice');
        showNotice(notice, 'Already signed in as ' + session.user.email + '. Opening your dashboard…', false);
        setTimeout(function () {
          window.location.href = session.redirect;
        }, 450);
      }
    }
  });
})();
