/* =====================================================================
   SANGHARSH BATTALION — Shared Role Dashboard JS
   Sidebar drawer, CSRF Fetch helper, toast notices, logout & Chart.js
   ===================================================================== */
(function () {
  'use strict';

  function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.getAttribute('content') || '' : '';
  }

  window.sbToast = function (message, isError) {
    const el = document.getElementById('sbToast');
    if (!el) return;
    el.hidden = false;
    el.className = isError ? 'sb-toast is-error' : 'sb-toast';
    el.textContent = message;
    clearTimeout(window.__sbToastTimer);
    window.__sbToastTimer = setTimeout(function () {
      el.hidden = true;
    }, 4500);
  };

  window.sbApi = async function (url, options) {
    const opts = Object.assign({ method: 'GET', credentials: 'same-origin' }, options || {});
    const headers = Object.assign({}, opts.headers || {});
    const csrf = getCsrfToken();
    if (csrf && opts.method.toUpperCase() !== 'GET') {
      headers['X-CSRF-Token'] = csrf;
    }
    if (opts.body && !(opts.body instanceof FormData) && typeof opts.body === 'object') {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    opts.headers = headers;

    const res = await fetch(url, opts);
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await res.json().catch(function () { return {}; })
      : { raw: await res.text().catch(function () { return ''; }) };

    if (!res.ok) {
      const msg = (data && data.error) ? data.error : ('Request failed (' + res.status + ')');
      const err = new Error(msg);
      err.status = res.status;
      err.payload = data;
      throw err;
    }
    return data;
  };

  window.sbEscapeHtml = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  window.sbRenderProgressChart = function (canvasId, labels, values, labelText) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || typeof window.Chart !== 'function') return null;
    if (canvas.__sbChart) {
      canvas.__sbChart.destroy();
    }
    canvas.__sbChart = new window.Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: labelText || 'Score (%)',
          data: values,
          borderColor: '#1f3327',
          backgroundColor: 'rgba(182, 154, 97, 0.22)',
          borderWidth: 2,
          pointBackgroundColor: '#b69a61',
          pointBorderColor: '#171c19',
          tension: 0.28,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, labels: { color: '#171c19' } },
        },
        scales: {
          y: { beginAtZero: true, max: 100, grid: { color: '#ece8de' } },
          x: { grid: { display: false } },
        },
      },
    });
    return canvas.__sbChart;
  };

  function initSidebar() {
    const toggle = document.getElementById('sbSidebarToggle');
    const sidebar = document.getElementById('sbSidebar');
    const backdrop = document.getElementById('sbSidebarBackdrop');
    if (!toggle || !sidebar || !backdrop) return;

    function close() {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function () {
      const open = !sidebar.classList.contains('is-open');
      sidebar.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    backdrop.addEventListener('click', close);
    sidebar.querySelectorAll('.sb-side-link').forEach(function (link) {
      link.addEventListener('click', close);
    });
  }

  function initLogout() {
    const btn = document.getElementById('sbLogoutBtn');
    if (!btn) return;
    btn.addEventListener('click', async function () {
      btn.disabled = true;
      try {
        await window.sbApi('../api/auth/logout.php', { method: 'POST' });
      } catch (e) {
        // Redirect even if already logged out
      }
      window.location.href = '../login.php?reason=signed_out';
    });
  }

  function initRefreshButtons() {
    document.querySelectorAll('[data-sb-refresh]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.location.reload();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
    initSidebar();
    initLogout();
    initRefreshButtons();
  });
})();
