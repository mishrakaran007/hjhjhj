/* =====================================================================
   SANGHARSH BATTALION — Public Site Vanilla JS
   Handles Lucide icons, mobile drawer, smooth anchors & Ask Founder AJAX
   ===================================================================== */
(function () {
  'use strict';

  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function initMobileNav() {
    const toggle = document.getElementById('sbMobileToggle');
    const drawer = document.getElementById('sbMobileDrawer');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', function () {
      const isHidden = drawer.hasAttribute('hidden');
      if (isHidden) {
        drawer.removeAttribute('hidden');
        toggle.setAttribute('aria-expanded', 'true');
      } else {
        drawer.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        drawer.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function initSmoothAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      });
    });
  }

  function initPublicFounderMeta() {
    const dpImg = document.getElementById('sbPublicFounderPhoto');
    const dpFallback = document.getElementById('sbPublicFounderFallback');
    if (!dpImg) return;

    fetch('api/public/founder_profile.php', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.profile) return;
        const p = data.profile;
        const nameEl = document.getElementById('sbPublicFounderName');
        const storyEl = document.getElementById('sbPublicFounderStory');
        if (nameEl && p.full_name) nameEl.textContent = p.full_name;
        if (storyEl && p.story_text) storyEl.textContent = p.story_text;
        if (p.photo_path) {
          dpImg.onload = function () {
            dpImg.hidden = false;
            if (dpFallback) dpFallback.hidden = true;
          };
          dpImg.onerror = function () {
            dpImg.hidden = true;
            if (dpFallback) dpFallback.hidden = false;
          };
          dpImg.src = p.photo_path;
        }
      })
      .catch(function () { /* keep static fallback */ });
  }

  function initPublicUpdates() {
    const listEl = document.getElementById('sbPublicNotices');
    if (!listEl) return;

    fetch('api/public/notifications.php', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items) || data.items.length === 0) return;
        listEl.innerHTML = '';
        data.items.slice(0, 3).forEach(function (item) {
          const card = document.createElement('article');
          card.className = 'sb-card';
          const code = document.createElement('span');
          code.className = 'sb-card-code';
          code.textContent = item.category || 'Advisory';
          const h3 = document.createElement('h3');
          h3.textContent = item.title || 'Update';
          const p = document.createElement('p');
          p.textContent = item.body || '';
          card.appendChild(code);
          card.appendChild(h3);
          card.appendChild(p);
          listEl.appendChild(card);
        });
      })
      .catch(function () { /* keep static advisory */ });
  }

  function initAskFounderForm() {
    const form = document.getElementById('sbAskFounderForm');
    const notice = document.getElementById('sbAskNotice');
    if (!form || !notice) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      notice.hidden = true;
      notice.className = 'sb-notice';
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;

      const payload = {
        student_name: form.student_name.value.trim(),
        email: form.email.value.trim(),
        mobile: form.mobile.value.trim(),
        category: form.category.value,
        question: form.question.value.trim(),
      };

      try {
        const res = await fetch('api/public/founder_question.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(function () { return {}; });
        if (!res.ok) {
          notice.className = 'sb-notice is-error';
          notice.textContent = data.error || 'Could not submit your question. Please check the fields.';
        } else {
          notice.textContent = 'Question submitted successfully. Reference ID: ' + (data.reference_number || 'SB-REQ');
          form.reset();
        }
      } catch (err) {
        notice.className = 'sb-notice is-error';
        notice.textContent = 'Network error. Make sure PHP and MySQL are running.';
      } finally {
        notice.hidden = false;
        if (btn) btn.disabled = false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initIcons();
    initMobileNav();
    initSmoothAnchors();
    initPublicFounderMeta();
    initPublicUpdates();
    initAskFounderForm();
  });
})();
