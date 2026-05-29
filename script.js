
  /* ============================================================
    HOW THIS SCRIPT IS ORGANISED
    ─────────────────────────────────────────────────────────────
    A.  Loading screen (fake progress bar → hide loader)
    B.  Custom cursor follow
    C.  Three.js background scene
          C1. Renderer + camera setup
          C2. Particle field (geometry + positions)
          C3. Floating icosahedron mesh
          C4. Render loop + mouse parallax
    D.  GSAP hero entrance animation
    E.  GSAP scroll-triggered reveals
          E1. Generic .reveal-up elements
          E2. Timeline items staggered entrance
          E3. Nav background fade on scroll
  ============================================================ */
const themeToggle = document.getElementById("theme-toggle");

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");

  if(document.body.classList.contains("light-theme")){
    themeToggle.innerHTML = `<i class="ri-sun-line"></i>`;
  }else{
    themeToggle.innerHTML = `<i class="ri-moon-line"></i>`;
  }
});
  gsap.registerPlugin(ScrollTrigger);


  /* ── A. LOADING SCREEN ───────────────────────────────────── */
  (function initLoader() {
    const bar  = document.getElementById('loader-bar');
    const pct  = document.getElementById('loader-pct');
    const loader = document.getElementById('loader');

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 18;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        bar.style.width = '100%';
        pct.textContent = '100%';

        gsap.to(loader, {
          opacity: 0, duration: .7, delay: .3,
          onComplete: () => {
            loader.style.display = 'none';
            initHeroAnimation(); // trigger hero after loader hides
          }
        });
      }
      bar.style.width = progress + '%';
      pct.textContent = Math.round(progress) + '%';
    }, 80);
  })();


  /* ── B. CUSTOM CURSOR ────────────────────────────────────── */
  (function initCursor() {
    const dot  = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    let mx = 0, my = 0, rx = 0, ry = 0;

    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      // dot follows instantly
      gsap.set(dot, { x: mx, y: my });
    });

    // ring lags slightly for a nice elastic feel
    function lerp(a, b, t) { return a + (b - a) * t; }
    (function loop() {
      rx = lerp(rx, mx, .14);
      ry = lerp(ry, my, .14);
      gsap.set(ring, { x: rx, y: ry });
      requestAnimationFrame(loop);
    })();

    // enlarge ring over interactive elements
    document.querySelectorAll('a, button').forEach(el => {
      el.addEventListener('mouseenter', () => gsap.to(ring, { scale: 1.8, duration: .25 }));
      el.addEventListener('mouseleave', () => gsap.to(ring, { scale: 1,   duration: .25 }));
    });
  })();


  /* ── C. THREE.JS BACKGROUND SCENE ───────────────────────── */
  (function initThree() {
    const canvas   = document.getElementById('bg-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, .1, 1000);
    camera.position.set(0, 0, 5);

    /* ── C1. LIGHTS ── */
    scene.add(new THREE.AmbientLight(0xffffff, .4));
    const dirLight = new THREE.DirectionalLight(0x00f5d4, 1.2);
    dirLight.position.set(2, 4, 3);
    scene.add(dirLight);
    const dirLight2 = new THREE.DirectionalLight(0x7b2fff, .8);
    dirLight2.position.set(-3, -1, 2);
    scene.add(dirLight2);

    /* ── C2. PARTICLE FIELD ──
      Creates 3000 tiny dots scattered in 3D space.
      ============================================================
      STEP 12 (optional) — CHANGE PARTICLE COUNT / COLOUR
        particleCount : more = denser, heavier on GPU
        color in PointsMaterial: any hex
      ============================================================ */
    const particleCount = 3000;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i++) {
      positions[i] = (Math.random() - .5) * 22;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x00f5d4,
      size: .018,
      transparent: true,
      opacity: .5,
      sizeAttenuation: true
    });
    scene.add(new THREE.Points(pGeo, pMat));

    /* ── C3. FLOATING ICOSAHEDRON MESH ──
      The glowing geometric shape visible in the hero area.
      ============================================================
      STEP 13 (optional) — CHANGE THE 3D SHAPE
        Replace IcosahedronGeometry with any Three.js geometry:
          new THREE.TorusKnotGeometry(1, .3, 100, 16)
          new THREE.OctahedronGeometry(1.4)
          new THREE.SphereGeometry(1.2, 32, 32)
        Or change wireframe: true to false and add a texture.
      ============================================================ */
    const meshGeo = new THREE.IcosahedronGeometry(1.4, 1);
    const meshMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      wireframe: true,
      transparent: true,
      opacity: .18,
      emissive: 0x00f5d4,
      emissiveIntensity: .4
    });
    const mesh = new THREE.Mesh(meshGeo, meshMat);
    mesh.position.set(3.5, -.5, -1);
    scene.add(mesh);

    // Second accent shape
    const meshGeo2 = new THREE.OctahedronGeometry(1, 0);
    const meshMat2 = new THREE.MeshStandardMaterial({
      color: 0x7b2fff,
      wireframe: true,
      transparent: true,
      opacity: .12,
      emissive: 0x7b2fff,
      emissiveIntensity: .3
    });
    const mesh2 = new THREE.Mesh(meshGeo2, meshMat2);
    mesh2.position.set(-4, 1.5, -2);
    scene.add(mesh2);

    /* ── C4. RENDER LOOP + MOUSE PARALLAX ── */
    let mouseX = 0, mouseY = 0;
    document.addEventListener('mousemove', e => {
      mouseX = (e.clientX / window.innerWidth  - .5) * 2;
      mouseY = (e.clientY / window.innerHeight - .5) * 2;
    });

    // Scroll-based mesh movement
    let scrollY = 0;
    window.addEventListener('scroll', () => { scrollY = window.scrollY; });

    const clock = new THREE.Clock();
    (function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle auto-rotation
      mesh.rotation.x  = t * .18;
      mesh.rotation.y  = t * .24;
      mesh2.rotation.x = -t * .14;
      mesh2.rotation.y = t  * .1;

      // Mouse parallax on camera
      camera.position.x += (mouseX * .4 - camera.position.x) * .04;
      camera.position.y += (-mouseY * .3 - camera.position.y) * .04;

      // Scroll drift: shapes float away as user scrolls
      mesh.position.y  = -.5 + scrollY * .002;
      mesh2.position.y = 1.5 - scrollY * .001;

      renderer.render(scene, camera);
    })();

    // Resize handler
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  })();


  /* ── D. GSAP HERO ENTRANCE ───────────────────────────────── */
  function initHeroAnimation() {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Navbar slides down
    tl.from('#navbar', { y: -60, opacity: 0, duration: .8 });

    // Tag fades in
    tl.to('.hero-tag', { opacity: 1, y: 0, duration: .6 }, '-=.4');

    // Headline lines slide up (staggered)
    tl.to('.hero-headline span', {
      y: '0%', duration: 1, stagger: .15, ease: 'power4.out'
    }, '-=.3');

    // Sub and CTA fade in
    tl.to('.hero-sub',  { opacity: 1, y: 0, duration: .7 }, '-=.5');
    tl.to('.hero-cta',  { opacity: 1, y: 0, duration: .7 }, '-=.5');
    tl.to('.scroll-hint', { opacity: 1, duration: .6 });
  }


  /* ── E. SCROLL-TRIGGERED REVEALS ────────────────────────── */
  (function initScrollAnimations() {

    /* E1 — generic .reveal-up elements */
    document.querySelectorAll('.reveal-up').forEach(el => {
      gsap.to(el, {
        opacity: 1, y: 0, duration: .9, ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          toggleActions: 'play none none none'
        }
      });
    });

    /* E2 — timeline items stagger in from the left */
    gsap.to('.tl-item', {
      opacity: 1, x: 0, duration: .7, stagger: .2, ease: 'power3.out',
      scrollTrigger: {
        trigger: '.timeline',
        start: 'top 80%',
      }
    });

    /* E3 — project cards stagger in */
    gsap.from('.project-card', {
      opacity: 0, y: 50, duration: .7, stagger: .15, ease: 'power3.out',
      scrollTrigger: {
        trigger: '.projects-grid',
        start: 'top 80%',
      }
    });

    /* E4 — skill pills bounce in */
    gsap.from('.skill-pill', {
      opacity: 0, scale: .7, duration: .4, stagger: .06, ease: 'back.out(2)',
      scrollTrigger: {
        trigger: '.skills-grid',
        start: 'top 88%',
      }
    });

    /* E5 — nav background darkens on scroll */
    ScrollTrigger.create({
      start: 100,
      onEnter:     () => document.getElementById('navbar').style.background = 'rgba(8,8,16,.85)',
      onLeaveBack: () => document.getElementById('navbar').style.background = 'transparent',
    });

  })();
  