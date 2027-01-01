/* =====================================================================
   SANGHARSH BATTALION — Lightweight Three.js Tactical Hero Backdrop
   Guards against missing WebGL, missing CDN, and reduced-motion settings
   ===================================================================== */
(function () {
  'use strict';

  function initHeroScene() {
    const container = document.getElementById('sbThreeHero');
    if (!container || typeof window.THREE === 'undefined') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let renderer;
    try {
      renderer = new window.THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch (err) {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new window.THREE.Scene();
    const camera = new window.THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    // Subtle brass tactical wireframe ring & star field
    const ringGeo = new window.THREE.TorusGeometry(2.35, 0.018, 12, 72);
    const ringMat = new window.THREE.MeshBasicMaterial({
      color: 0xb69a61,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const ring = new window.THREE.Mesh(ringGeo, ringMat);
    ring.position.set(2.4, 0.1, -1.2);
    ring.rotation.x = 0.72;
    scene.add(ring);

    const outerGeo = new window.THREE.OctahedronGeometry(1.15, 1);
    const outerMat = new window.THREE.MeshBasicMaterial({
      color: 0xd6c7a5,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const beacon = new window.THREE.Mesh(outerGeo, outerMat);
    beacon.position.set(2.4, 0.1, -1.2);
    scene.add(beacon);

    // Subtle ambient grid particles
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    }
    const pGeo = new window.THREE.BufferGeometry();
    pGeo.setAttribute('position', new window.THREE.BufferAttribute(positions, 3));
    const pMat = new window.THREE.PointsMaterial({
      color: 0xd6c7a5,
      size: 0.04,
      transparent: true,
      opacity: 0.35,
    });
    const points = new window.THREE.Points(pGeo, pMat);
    scene.add(points);

    function onResize() {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    let rafId = 0;
    function animate() {
      rafId = window.requestAnimationFrame(animate);
      ring.rotation.z += 0.002;
      beacon.rotation.y += 0.003;
      beacon.rotation.x += 0.0012;
      points.rotation.y += 0.0005;
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('beforeunload', function () {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    });
  }

  document.addEventListener('DOMContentLoaded', initHeroScene);
})();
