import * as THREE from 'three';

let motionReduced = false;
const IS_COARSE_ONLY = window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;

const pointerState = {
  x: window.innerWidth * 0.5,
  y: window.innerHeight * 0.5,
  nx: 0,
  ny: 0
};

let lenisInstance = null;

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
function bootPortfolio() {
  initPreloader();
  initPointerTracker();
  initThreeStage();
  initSmoothScrollAndGSAP();
  initLiquidRippleCursor();
  initMagneticButtons();
  initTiltCards();
  initNavigationAndDrawer();
  initCopyEmail();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootPortfolio);
} else {
  bootPortfolio();
}

/* ==========================================================================
   1. PRELOADER CURTAIN REVEAL
   ========================================================================== */
function initPreloader() {
  const preloader = document.getElementById('preloader');
  const bar = document.getElementById('preloaderBar');
  const pct = document.getElementById('preloaderPct');

  if (!preloader || motionReduced) {
    document.body.classList.add('is-ready');
    return;
  }

  let finished = false;
  const finishPreloader = () => {
    if (finished) return;
    finished = true;
    if (pct) pct.textContent = '100%';
    document.body.classList.add('is-ready');
  };

  if (window.gsap && bar) {
    const counter = { val: 0 };
    window.gsap.to(bar, { scaleX: 1, duration: 0.78, ease: 'power3.inOut' });
    window.gsap.to(counter, {
      val: 100,
      duration: 0.78,
      ease: 'power2.out',
      onUpdate: () => {
        if (pct) pct.textContent = `${String(Math.round(counter.val)).padStart(2, '0')}%`;
      },
      onComplete: () => setTimeout(finishPreloader, 120)
    });
  } else {
    finishPreloader();
  }

  // Failsafe guarantee so preloader never blocks content
  setTimeout(finishPreloader, 1400);
}

/* ==========================================================================
   2. SHARED NORMALIZED POINTER TRACKER
   ========================================================================== */
function initPointerTracker() {
  const updatePointer = (e) => {
    if (e.pointerType === 'touch') return;
    pointerState.x = e.clientX;
    pointerState.y = e.clientY;
    pointerState.nx = (e.clientX / window.innerWidth) * 2 - 1;
    pointerState.ny = -(e.clientY / window.innerHeight) * 2 + 1;
  };
  window.addEventListener('pointermove', updatePointer, { passive: true });
  window.addEventListener('mousemove', updatePointer, { passive: true });
}

/* ==========================================================================
   3. THREE.JS 3D STAGE (LUMINOUS HALO RING + ORBITS + BLUE LIGHTING + DUST)
   ========================================================================== */
function initThreeStage() {
  const canvas = document.getElementById('stage3d');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    document.documentElement.classList.add('no-webgl');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7.6);

  // Lighting: subtle cool white key + electric-blue ambient & rim point lights
  const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.45);
  scene.add(ambientLight);

  const blueLightLeft = new THREE.PointLight(0x2563eb, 4.2, 20);
  blueLightLeft.position.set(-4.2, 2.1, 3.2);
  scene.add(blueLightLeft);

  const blueLightRight = new THREE.PointLight(0x3b82f6, 3.4, 18);
  blueLightRight.position.set(4.0, -1.8, 2.8);
  scene.add(blueLightRight);

  const keyWhiteLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyWhiteLight.position.set(0, 3, 5);
  scene.add(keyWhiteLight);

  // Halo sculpture group (Louvre luminous ring + orbital accents)
  const haloGroup = new THREE.Group();
  scene.add(haloGroup);

  // Core crisp luminous ring (Louvre Pic 2/4/5 centerpiece)
  const coreGeo = new THREE.TorusGeometry(2.35, 0.036, 36, 180);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.95,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.65
  });
  const coreRing = new THREE.Mesh(coreGeo, coreMat);
  haloGroup.add(coreRing);

  // Outer electric-blue halo bloom sleeve
  const glowGeo = new THREE.TorusGeometry(2.36, 0.14, 24, 140);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x2563eb,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const glowRing = new THREE.Mesh(glowGeo, glowMat);
  haloGroup.add(glowRing);

  // Thin orbital wireframe rings (Portrait reference arcs in 3D space)
  const orbitMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.24
  });
  const orbitOne = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.006, 10, 140), orbitMat);
  orbitOne.rotation.set(0.55, 0.35, 0);
  haloGroup.add(orbitOne);

  const orbitTwo = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.005, 10, 140),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 })
  );
  orbitTwo.rotation.set(-0.48, -0.4, 0.25);
  haloGroup.add(orbitTwo);

  // Subtle 3D starfield dust
  const particleCount = 220;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 16;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.2;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0x93c5fd,
    size: 0.028,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Scroll-interpolated 3D keyframes
  const scrollTarget = {
    x: 0,
    y: 0.1,
    z: -1.6,
    rotX: 0.18,
    rotY: -0.14,
    scale: 1.0,
    coreOpacity: 0.34,
    glowOpacity: 0.11
  };

  function updateScrollTarget() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    if (p < 0.16) {
      // Hero -> About transition
      const t = p / 0.16;
      scrollTarget.x = THREE.MathUtils.lerp(0, 1.35, t);
      scrollTarget.y = THREE.MathUtils.lerp(0.1, 0.22, t);
      scrollTarget.z = THREE.MathUtils.lerp(-1.8, -0.7, t);
      scrollTarget.rotX = THREE.MathUtils.lerp(0.18, 0.34, t);
      scrollTarget.rotY = THREE.MathUtils.lerp(-0.14, 0.42, t);
      scrollTarget.scale = THREE.MathUtils.lerp(1.06, 0.88, t);
      scrollTarget.coreOpacity = THREE.MathUtils.lerp(0.26, 0.62, t);
      scrollTarget.glowOpacity = THREE.MathUtils.lerp(0.09, 0.18, t);
    } else if (p < 0.55) {
      // About -> Services -> Skills -> Experience
      const t = (p - 0.16) / 0.39;
      scrollTarget.x = THREE.MathUtils.lerp(1.35, -1.25, t);
      scrollTarget.y = THREE.MathUtils.lerp(0.22, -0.05, t);
      scrollTarget.z = THREE.MathUtils.lerp(-0.7, -0.9, t);
      scrollTarget.rotX = THREE.MathUtils.lerp(0.34, -0.26, t);
      scrollTarget.rotY = THREE.MathUtils.lerp(0.42, -0.45, t);
      scrollTarget.scale = THREE.MathUtils.lerp(0.88, 0.96, t);
      scrollTarget.coreOpacity = 0.52;
      scrollTarget.glowOpacity = 0.16;
    } else if (p < 0.82) {
      // Selected Projects
      const t = (p - 0.55) / 0.27;
      scrollTarget.x = THREE.MathUtils.lerp(-1.25, 0.9, t);
      scrollTarget.y = THREE.MathUtils.lerp(-0.05, 0.1, t);
      scrollTarget.z = THREE.MathUtils.lerp(-0.9, -1.1, t);
      scrollTarget.rotX = THREE.MathUtils.lerp(-0.26, 0.22, t);
      scrollTarget.rotY = THREE.MathUtils.lerp(-0.45, 0.28, t);
      scrollTarget.scale = THREE.MathUtils.lerp(0.96, 1.05, t);
      scrollTarget.coreOpacity = 0.45;
      scrollTarget.glowOpacity = 0.15;
    } else {
      // Closing Contact Centerpiece (Louvre Pic 5)
      const t = (p - 0.82) / 0.18;
      scrollTarget.x = THREE.MathUtils.lerp(0.9, 0, t);
      scrollTarget.y = THREE.MathUtils.lerp(0.1, 0.04, t);
      scrollTarget.z = THREE.MathUtils.lerp(-1.1, -0.3, t);
      scrollTarget.rotX = THREE.MathUtils.lerp(0.22, 0.08, t);
      scrollTarget.rotY = THREE.MathUtils.lerp(0.28, 0.04, t);
      scrollTarget.scale = THREE.MathUtils.lerp(1.05, 1.22, t);
      scrollTarget.coreOpacity = THREE.MathUtils.lerp(0.45, 0.76, t);
      scrollTarget.glowOpacity = THREE.MathUtils.lerp(0.15, 0.22, t);
    }
  }

  updateScrollTarget();
  window.addEventListener('scroll', updateScrollTarget, { passive: true });

  const handleResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    updateScrollTarget();
  };
  window.addEventListener('resize', handleResize);

  if (motionReduced) {
    haloGroup.position.set(0, 0.1, -1.8);
    coreMat.opacity = 0.28;
    renderer.render(scene, camera);
    return;
  }

  const clock = new THREE.Clock();
  function animateStage() {
    requestAnimationFrame(animateStage);
    const t = clock.getElapsedTime();

    // Smoothly interpolate halo position & 3D orientation
    const pointerOffX = pointerState.nx * 0.22;
    const pointerOffY = pointerState.ny * 0.16;

    haloGroup.position.x += (scrollTarget.x + pointerOffX - haloGroup.position.x) * 0.06;
    haloGroup.position.y += (scrollTarget.y + pointerOffY - haloGroup.position.y) * 0.06;
    haloGroup.position.z += (scrollTarget.z - haloGroup.position.z) * 0.06;

    const targetRotX = scrollTarget.rotX + pointerState.ny * 0.15 + Math.sin(t * 0.45) * 0.05;
    const targetRotY = scrollTarget.rotY + pointerState.nx * 0.18 + Math.cos(t * 0.35) * 0.05;
    haloGroup.rotation.x += (targetRotX - haloGroup.rotation.x) * 0.06;
    haloGroup.rotation.y += (targetRotY - haloGroup.rotation.y) * 0.06;

    const nextScale = haloGroup.scale.x + (scrollTarget.scale - haloGroup.scale.x) * 0.06;
    haloGroup.scale.setScalar(nextScale);

    coreMat.opacity += (scrollTarget.coreOpacity - coreMat.opacity) * 0.06;
    glowMat.opacity += (scrollTarget.glowOpacity - glowMat.opacity) * 0.06;

    // Continuous subtle orbital 3D rotation
    orbitOne.rotation.z = t * 0.11;
    orbitTwo.rotation.z = -t * 0.08;
    orbitTwo.rotation.x = -0.48 + Math.sin(t * 0.25) * 0.08;
    particles.rotation.y = t * 0.018 + pointerState.nx * 0.04;
    particles.rotation.x = pointerState.ny * 0.03;

    // Subtle animated blue point-light drift
    blueLightLeft.position.x = -4.2 + Math.sin(t * 0.5) * 0.8;
    blueLightRight.position.y = -1.8 + Math.cos(t * 0.4) * 0.7;

    renderer.render(scene, camera);
  }

  animateStage();
}

/* ==========================================================================
   4. LENIS SMOOTH SCROLL & GSAP SCROLLTRIGGER CHOREOGRAPHY
   ========================================================================== */
function initSmoothScrollAndGSAP() {
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  if (motionReduced) {
    setupChapterObserver();
    return;
  }

  if (Lenis) {
    lenisInstance = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5
    });

    lenisInstance.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenisInstance.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  // Hero entrance animation
  gsap.from('.hero-top-row, .hero-bottom-row', {
    y: 20,
    opacity: 0,
    duration: 0.9,
    delay: 0.65,
    stagger: 0.12,
    ease: 'power3.out',
    clearProps: 'transform'
  });

  gsap.from('.hero-portrait-wrap', {
    y: 34,
    opacity: 0,
    scale: 0.96,
    duration: 1.05,
    delay: 0.55,
    ease: 'power3.out',
    clearProps: 'transform'
  });

  // Hero scroll parallax: preserve CSS centering (-50%, -50%) cleanly with xPercent/yPercent
  gsap.set(['.hero-word--back', '.hero-word--front'], { xPercent: -50, yPercent: -50 });
  gsap.to(['.hero-word--back', '.hero-word--front'], {
    y: -48,
    scale: 1.03,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 0.8
    }
  });

  gsap.to('.hero-portrait-wrap', {
    y: -26,
    ease: 'none',
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 0.8
    }
  });

  // Masked / upward text reveal effects
  document.querySelectorAll('.reveal-text').forEach((heading) => {
    gsap.from(heading, {
      y: 34,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: heading,
        start: 'top 88%',
        once: true
      }
    });
  });

  // General scroll-triggered section fade-ins
  document.querySelectorAll('.gs-reveal').forEach((block) => {
    gsap.from(block, {
      y: 28,
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: block,
        start: 'top 86%',
        once: true
      }
    });
  });

  // Staggered animations for Services, Skills, Experience & Selected Projects
  document.querySelectorAll('.stagger-group').forEach((group) => {
    const items = group.querySelectorAll('.stagger-item');
    if (!items.length) return;
    gsap.from(items, {
      y: 30,
      opacity: 0,
      duration: 0.78,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform',
      scrollTrigger: {
        trigger: group,
        start: 'top 84%',
        once: true
      }
    });
  });

  setupChapterObserver();
}

function setupChapterObserver() {
  const header = document.getElementById('headerNav');
  const navLinks = document.querySelectorAll('.nav-link');
  const railDots = document.querySelectorAll('.rail-dot');
  const sections = document.querySelectorAll('main > section[id]');

  const setActiveSection = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('data-section') === id);
    });
    const activeSec = document.getElementById(id);
    const chapterIdx = activeSec ? activeSec.getAttribute('data-chapter') : '0';
    railDots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', String(idx) === chapterIdx);
    });
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-42% 0px -45% 0px', threshold: 0.01 }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  window.addEventListener(
    'scroll',
    () => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    },
    { passive: true }
  );
}

/* ==========================================================================
   5. CUSTOM LIQUID WATER RIPPLE CURSOR
   ========================================================================== */
function initLiquidRippleCursor() {
  if (motionReduced) return;

  const canvas = document.getElementById('rippleCanvas');
  const dot = document.getElementById('cursorDot');
  if (!canvas || !dot) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (!IS_COARSE_ONLY) {
    document.body.classList.add('has-custom-cursor');
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resizeCanvas = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const ripples = [];
  let lastSpawnX = -100;
  let lastSpawnY = -100;
  let animating = false;
  let dotX = pointerState.x;
  let dotY = pointerState.y;

  function spawnRipple(x, y, maxR = 44, initialAlpha = 0.42, lineWidth = 1.2) {
    if (ripples.length > 26) ripples.shift();
    ripples.push({ x, y, r: 4, maxR, alpha: initialAlpha, lineWidth });
    if (!animating) {
      animating = true;
      requestAnimationFrame(renderRipples);
    }
  }

  function renderRipples() {
    ctx.clearRect(0, 0, width, height);

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += (rp.maxR - rp.r) * 0.085 + 0.45;
      rp.alpha *= 0.945;

      if (rp.alpha < 0.015 || rp.r >= rp.maxR) {
        ripples.splice(i, 1);
        continue;
      }

      // Outer electric-blue liquid wave
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(59, 130, 246, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = rp.lineWidth;
      ctx.stroke();

      // Inner crisp water surface echo
      if (rp.r > 10) {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.62, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(rp.alpha * 0.35).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }

    if (ripples.length > 0) {
      requestAnimationFrame(renderRipples);
    } else {
      animating = false;
      ctx.clearRect(0, 0, width, height);
    }
  }

  // Smooth dot tracking
  function updateDot() {
    dotX += (pointerState.x - dotX) * 0.28;
    dotY += (pointerState.y - dotY) * 0.28;
    dot.style.left = `${dotX}px`;
    dot.style.top = `${dotY}px`;
    requestAnimationFrame(updateDot);
  }
  requestAnimationFrame(updateDot);

  const handleMove = (e) => {
    if (e.pointerType === 'touch') {
      document.body.classList.remove('has-custom-cursor');
      return;
    }
    document.body.classList.add('has-custom-cursor');
    const dist = Math.hypot(e.clientX - lastSpawnX, e.clientY - lastSpawnY);
    if (dist > 22) {
      spawnRipple(e.clientX, e.clientY, 44, 0.42, 1.25);
      lastSpawnX = e.clientX;
      lastSpawnY = e.clientY;
    }
  };

  window.addEventListener('pointermove', handleMove, { passive: true });
  window.addEventListener('mousemove', handleMove, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    document.body.classList.add('has-custom-cursor');
    spawnRipple(e.clientX, e.clientY, 76, 0.65, 1.5);
    setTimeout(() => spawnRipple(e.clientX, e.clientY, 48, 0.46, 1.0), 65);
  });

  // Hover highlight state for interactive targets
  const interactiveSelector = 'a, button, .project-card, .portrait-frame, .service-row';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(interactiveSelector)) {
      document.body.classList.add('cursor-active');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(interactiveSelector)) {
      document.body.classList.remove('cursor-active');
    }
  });
}

/* ==========================================================================
   6. MAGNETIC BUTTONS & 3D PERSPECTIVE TILT CARDS
   ========================================================================== */
function initMagneticButtons() {
  if (IS_COARSE_ONLY || motionReduced) return;

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const offsetX = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
      const offsetY = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
      el.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
    });

    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}

function initTiltCards() {
  if (IS_COARSE_ONLY || motionReduced) return;

  document.querySelectorAll('[data-tilt]').forEach((card) => {
    const maxDeg = Number(card.getAttribute('data-tilt-max')) || 5;

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = (px * maxDeg * 2).toFixed(2);
      const rotX = (-py * maxDeg * 2).toFixed(2);
      card.style.transform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

/* ==========================================================================
   7. SMOOTH ANCHOR NAVIGATION, CHAPTER RAIL & 9-DOT INDEX DRAWER
   ========================================================================== */
function initNavigationAndDrawer() {
  const drawer = document.getElementById('indexDrawer');
  const toggleBtn = document.getElementById('menuToggle');
  const closeBtn = document.getElementById('menuClose');

  const scrollToTarget = (selector) => {
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenisInstance) {
      lenisInstance.scrollTo(target, { offset: -20 });
    } else {
      target.scrollIntoView({ behavior: motionReduced ? 'auto' : 'smooth' });
    }
  };

  const setDrawerOpen = (open) => {
    if (!drawer || !toggleBtn) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    toggleBtn.setAttribute('aria-expanded', String(open));
    if (lenisInstance) {
      if (open) lenisInstance.stop();
      else lenisInstance.start();
    }
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer && drawer.classList.contains('is-open');
      setDrawerOpen(!isOpen);
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => setDrawerOpen(false));
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
      setDrawerOpen(false);
    }
  });

  // Smooth jump for all internal anchor links and chapter rail dots
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      e.preventDefault();
      if (drawer && drawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
      scrollToTarget(href);
    });
  });

  document.querySelectorAll('.rail-dot[data-target]').forEach((dot) => {
    dot.addEventListener('click', () => {
      const target = dot.getAttribute('data-target');
      if (target) scrollToTarget(target);
    });
  });
}

/* ==========================================================================
   8. COPY EMAIL CLIPBOARD + TOAST FEEDBACK
   ========================================================================== */
function initCopyEmail() {
  const btn = document.getElementById('copyEmailBtn');
  const toast = document.getElementById('toastNotice');
  if (!btn || !toast) return;

  const EMAIL = 'shahzaib.work2010@gmail.com';
  let hideTimer = null;

  const showToast = () => {
    toast.classList.add('is-shown');
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => toast.classList.remove('is-shown'), 2600);
  };

  const fallbackCopy = () => {
    const temp = document.createElement('textarea');
    temp.value = EMAIL;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
      showToast();
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    } finally {
      document.body.removeChild(temp);
    }
  };

  btn.addEventListener('click', () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(EMAIL).then(showToast).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
}
