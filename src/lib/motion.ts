/**
 * Lightweight, dependency-free IntersectionObserver scroll-reveal engine.
 * - Progressive enhancement: elements stay fully visible if JS or IO is unavailable.
 * - Observes each [data-reveal] node once and disconnects immediately after reveal.
 * - Honors prefers-reduced-motion by revealing instantly with zero transforms.
 * - Applies short capped stagger delays using [data-stagger] inside groups.
 */
export function initScrollReveals(root: ParentNode = document): () => void {
  const html = document.documentElement;
  const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));

  if (targets.length === 0) {
    return () => {};
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return () => {};
  }

  // Activate progressive reveal styling only once IntersectionObserver is confirmed live
  html.classList.add('sb-reveal-active');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.08,
      rootMargin: '0px 0px -32px 0px',
    }
  );

  const registerTargets = (nodes: HTMLElement[]) => {
    const viewHeight = window.innerHeight || document.documentElement.clientHeight;
    nodes.forEach((el) => {
      if (el.classList.contains('is-revealed')) return;
      const rawIdx = el.getAttribute('data-stagger');
      if (rawIdx !== null) {
        const idx = Math.min(Math.max(Number.parseInt(rawIdx, 10) || 0, 0), 7);
        el.style.setProperty('--sb-delay', `${idx * 55}ms`);
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < viewHeight * 0.96 && rect.bottom > 0) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    });
  };

  registerTargets(targets);

  const mutationObserver = new MutationObserver((mutations) => {
    const added: HTMLElement[] = [];
    mutations.forEach((m) => {
      m.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.hasAttribute('data-reveal')) added.push(node);
        node.querySelectorAll<HTMLElement>('[data-reveal]').forEach((child) => added.push(child));
      });
    });
    if (added.length > 0) {
      registerTargets(added);
    }
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  // Safety fail-safe: guarantee nothing stays hidden if a layout shift occurs
  const safety = window.setTimeout(() => {
    const currentVh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < currentVh * 1.1) {
        el.classList.add('is-revealed');
        observer.unobserve(el);
      }
    });
  }, 1600);

  return () => {
    window.clearTimeout(safety);
    mutationObserver.disconnect();
    observer.disconnect();
  };
}
