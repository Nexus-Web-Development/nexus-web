// The interactive parts of the Events page, carried over from the approved HTML design.
// EventsPage passes in wrapped browser functions so everything can be removed on leave.
export default function startEvents({
  window,
  document,
  setTimeout,
  setInterval,
  requestAnimationFrame,
  cancelAnimationFrame,
  NEXUS_EVENTS,
  THREE,
}) {
  // ---- 0. Fast 2-Constellation + Meteor Shower -> NEXUS Logo Intro (~1.8s) ----
  (function initConstellationIntro() {
    const overlay = document.getElementById("introOverlay");
    const canvas = document.getElementById("constellationCanvas");
    const logoWrap = document.getElementById("introLogoWrap");
    const labelEl = document.getElementById("introLabel");
    const skipBtn = document.getElementById("skipIntroBtn");
    const heroInner = document.getElementById("heroInner");
    const revealHero = () => {
      if (heroInner) heroInner.classList.add("is-revealed");
    };
    if (!overlay || !canvas) {
      revealHero();
      return;
    }

    const ctx = canvas.getContext("2d");
    let vw = 0,
      vh = 0,
      radius = 220,
      rafId = null,
      finished = false,
      lastLabelIdx = -1;

    function resize() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      radius = Math.min(vw, vh) * 0.38;
    }
    resize();
    window.addEventListener("resize", resize);

    const CONSTELLATIONS = [
      {
        code: "01 / 02",
        name: "ORION",
        coords: "RA 05H 35M",
        stars: [
          [-0.42, -0.58, 1.35],
          [0.36, -0.46, 1.15],
          [-0.14, 0.1, 1.05],
          [0, 0.05, 1.15],
          [0.14, 0, 1.05],
          [-0.34, 0.6, 1.1],
          [0.42, 0.56, 1.4],
        ],
        edges: [
          [0, 1],
          [0, 2],
          [1, 4],
          [2, 3],
          [3, 4],
          [2, 5],
          [4, 6],
          [5, 6],
        ],
      },
      {
        code: "02 / 02",
        name: "CASSIOPEIA",
        coords: "RA 01H 19M",
        stars: [
          [-0.72, -0.22, 1.2],
          [-0.34, 0.28, 1.3],
          [0.02, -0.1, 1.25],
          [0.38, 0.3, 1.15],
          [0.72, -0.26, 1.1],
        ],
        edges: [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
        ],
      },
    ];

    const bgStars = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.5 + Math.random(),
      a: 0.16 + Math.random() * 0.44,
      phase: Math.random() * Math.PI * 2,
    }));
    const introMeteors = [],
      meteorSparks = [],
      maxIntroMeteors = vw < 640 ? 5 : 8;

    function spawnIntroMeteor(spread = false) {
      const fromTop = Math.random() < 0.72,
        angle = (26 + Math.random() * 16) * (Math.PI / 180),
        speed = 11 + Math.random() * 10,
        bright = Math.random() < 0.4;
      let x, y;
      if (spread) {
        x = Math.random() * vw * 1.1;
        y = Math.random() * vh * 0.65;
      } else if (fromTop) {
        x = vw * 0.15 + Math.random() * vw * 1.1;
        y = -20 - Math.random() * 90;
      } else {
        x = vw + 20 + Math.random() * 70;
        y = Math.random() * vh * 0.6;
      }
      introMeteors.push({
        x,
        y,
        vx: -Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: bright ? 120 + Math.random() * 90 : 65 + Math.random() * 65,
        width: bright ? 2.1 : 1.35,
        life: 0,
        maxLife: 34 + Math.random() * 24,
        bright,
      });
    }
    for (let i = 0; i < (vw < 640 ? 3 : 5); i++) spawnIntroMeteor(true);

    const convergeParticles = Array.from({ length: 44 }, (_, i) => ({
      angle: (i / 44) * Math.PI * 2 + (Math.random() - 0.5) * 0.18,
      dist: 0.72 + Math.random() * 0.7,
      size: 1.1 + Math.random() * 1.5,
      sky: i % 3 === 0,
    }));
    const STEP_MS = 420,
      CONSTELLATION_TOTAL = STEP_MS * CONSTELLATIONS.length,
      LOGO_HOLD_END = CONSTELLATION_TOTAL + 760,
      startTime = performance.now();
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const easeInOutCubic = (x) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    function updateAndDrawMeteors() {
      if (introMeteors.length < maxIntroMeteors && Math.random() < 0.15)
        spawnIntroMeteor(false);
      ctx.lineCap = "round";
      for (let i = introMeteors.length - 1; i >= 0; i--) {
        const m = introMeteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life++;
        const lf = m.life / m.maxLife,
          alpha =
            Math.min(m.life / 5, 1) *
            (lf > 0.6 ? Math.max(0, 1 - (lf - 0.6) / 0.4) : 1);
        if (m.life >= m.maxLife || m.x < -m.len - 60 || m.y > vh + m.len + 60) {
          introMeteors.splice(i, 1);
          continue;
        }
        const mag = Math.hypot(m.vx, m.vy) || 1,
          ux = m.vx / mag,
          uy = m.vy / mag,
          tx = m.x - ux * m.len,
          ty = m.y - uy * m.len;
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, `rgba(255,255,255,${(alpha * 0.96).toFixed(3)})`);
        g.addColorStop(0.22, `rgba(122,212,255,${(alpha * 0.72).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(86,194,255,${(alpha * 0.28).toFixed(3)})`);
        g.addColorStop(1, "rgba(86,194,255,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = m.width;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        const hr = m.bright ? 9 : 5.5,
          hg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, hr);
        hg.addColorStop(0, `rgba(255,255,255,${(alpha * 0.95).toFixed(3)})`);
        hg.addColorStop(0.4, `rgba(122,212,255,${(alpha * 0.45).toFixed(3)})`);
        hg.addColorStop(1, "rgba(86,194,255,0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(m.x, m.y, hr, 0, Math.PI * 2);
        ctx.fill();
        if (m.bright && alpha > 0.35 && Math.random() < 0.45) {
          meteorSparks.push({
            x: m.x - ux * (4 + Math.random() * 14) + (Math.random() - 0.5) * 3,
            y: m.y - uy * (4 + Math.random() * 14) + (Math.random() - 0.5) * 3,
            vx: -ux * 0.6 + (Math.random() - 0.5) * 0.7,
            vy: -uy * 0.6 + (Math.random() - 0.5) * 0.7,
            r: 0.7 + Math.random() * 0.9,
            life: 0,
            maxLife: 10 + Math.random() * 8,
          });
        }
      }
      for (let i = meteorSparks.length - 1; i >= 0; i--) {
        const sp = meteorSparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life++;
        if (sp.life >= sp.maxLife) {
          meteorSparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(186,230,253,${((1 - sp.life / sp.maxLife) * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawStarNode(x, y, size, alpha) {
      if (alpha <= 0.01) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 6.8);
      g.addColorStop(0, `rgba(122,212,255,${(alpha * 0.88).toFixed(3)})`);
      g.addColorStop(0.35, `rgba(86,194,255,${(alpha * 0.3).toFixed(3)})`);
      g.addColorStop(1, "rgba(86,194,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, size * 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, size * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawConstellation(c, localT, cx, cy) {
      const a =
        Math.min(localT / 0.16, 1) *
        (localT > 0.76 ? Math.max(0, 1 - (localT - 0.76) / 0.24) : 1);
      if (a <= 0.01) return;
      const sc = 0.94 + easeOutCubic(Math.min(localT, 1)) * 0.08;
      const pts = c.stars.map(([nx, ny, w]) => ({
        x: cx + nx * radius * sc,
        y: cy + ny * radius * sc,
        w,
      }));
      const tp = easeOutCubic(Math.min(localT / 0.55, 1)),
        te = c.edges.length;
      ctx.lineCap = "round";
      for (let i = 0; i < te; i++) {
        const p = Math.max(
          0,
          Math.min((tp - (i / te) * 0.7) / (0.3 + (1 / te) * 0.25), 1),
        );
        if (p <= 0) continue;
        const pA = pts[c.edges[i][0]],
          pB = pts[c.edges[i][1]],
          ex = pA.x + (pB.x - pA.x) * p,
          ey = pA.y + (pB.y - pA.y) * p;
        ctx.strokeStyle = `rgba(86,194,255,${(0.62 * a).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = `rgba(235,248,255,${(0.38 * a).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      for (let i = 0; i < pts.length; i++)
        drawStarNode(
          pts[i].x,
          pts[i].y,
          pts[i].w * 1.8,
          Math.max(0, Math.min((localT - (i / pts.length) * 0.22) / 0.16, 1)) *
            a,
        );
    }

    function finishIntro() {
      if (finished) return;
      finished = true;
      overlay.classList.add("is-fading");
      revealHero();
      setTimeout(() => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
        overlay.remove();
      }, 430);
    }

    function frame(now) {
      if (finished) return;
      const elapsed = Math.max(0, now - startTime),
        cx = vw * 0.5,
        cy = vh * 0.47;
      ctx.clearRect(0, 0, vw, vh);
      for (const st of bgStars) {
        ctx.fillStyle = `rgba(235,244,255,${(st.a * (0.55 + 0.45 * Math.sin(now * 0.002 + st.phase))).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x * vw, st.y * vh, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      updateAndDrawMeteors();
      ctx.strokeStyle = "rgba(255,255,255,0.045)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.04, 0, Math.PI * 2);
      ctx.stroke();

      if (elapsed < CONSTELLATION_TOTAL + 80) {
        const idx = Math.min(
          Math.floor(elapsed / STEP_MS),
          CONSTELLATIONS.length - 1,
        );
        if (idx !== lastLabelIdx && labelEl) {
          lastLabelIdx = idx;
          const c = CONSTELLATIONS[idx];
          labelEl.innerHTML = `<strong>${c.code}</strong> · ${c.name} · ${c.coords}`;
        }
        for (let i = 0; i < CONSTELLATIONS.length; i++) {
          const lt = (elapsed - i * STEP_MS) / STEP_MS;
          if (lt >= 0 && lt <= 1.05)
            drawConstellation(CONSTELLATIONS[i], Math.min(lt, 1), cx, cy);
        }
      }
      if (elapsed >= CONSTELLATION_TOTAL - 100) {
        const lt = Math.min((elapsed - (CONSTELLATION_TOTAL - 100)) / 620, 1),
          conv = easeInOutCubic(Math.min(lt / 0.55, 1));
        if (lastLabelIdx !== 99 && labelEl) {
          lastLabelIdx = 99;
          labelEl.innerHTML = `<strong>NEXUS</strong> · GROUND STATION LOCKED`;
        }
        const pf = lt > 0.52 ? Math.max(0, 1 - (lt - 0.52) / 0.35) : 1;
        if (pf > 0.01) {
          for (const p of convergeParticles) {
            const curR = radius * p.dist * (1 - conv * 0.88),
              curA = p.angle + conv * 0.55;
            ctx.fillStyle = p.sky
              ? `rgba(86,194,255,${(0.88 * pf).toFixed(3)})`
              : `rgba(255,255,255,${(0.75 * pf).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(
              cx + Math.cos(curA) * curR,
              cy + Math.sin(curA) * curR,
              p.size,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
        const rt = easeOutCubic(Math.min(Math.max((lt - 0.14) / 0.72, 0), 1));
        if (rt > 0) {
          ctx.strokeStyle = `rgba(86,194,255,${((1 - rt) * 0.58).toFixed(3)})`;
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.arc(cx, cy, radius * (0.28 + rt * 0.9), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (lt > 0.18 && logoWrap && !logoWrap.classList.contains("is-visible"))
          logoWrap.classList.add("is-visible");
      }
      if (elapsed < LOGO_HOLD_END) rafId = requestAnimationFrame(frame);
      else finishIntro();
    }
    if (skipBtn) skipBtn.addEventListener("click", finishIntro);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !finished) finishIntro();
    });
    rafId = requestAnimationFrame(frame);
    setTimeout(finishIntro, LOGO_HOLD_END + 450);
  })();

  // ---- 1. Live IST Clocks ----
  const istClockEl = document.getElementById("istClock"),
    footerClockEl = document.getElementById("footerClock");
  const istFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  function tickClocks() {
    const s = istFmt.format(new Date());
    if (istClockEl) istClockEl.textContent = s;
    if (footerClockEl) footerClockEl.textContent = s;
  }
  tickClocks();
  setInterval(tickClocks, 1000);

  // ---- 2. Global Full-Page Moving Starfield ----
  const heroShell = document.getElementById("heroShell");
  let mouseX = 0,
    mouseY = 0,
    heroVisible = true,
    dossierOpen = false;
  if (heroShell) {
    new IntersectionObserver(
      (e) => {
        heroVisible = e[0].isIntersecting;
      },
      { threshold: 0.01 },
    ).observe(heroShell);
  }

  (function initGlobalStarfield() {
    const canvas = document.getElementById("globalStarCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let w = 0,
      h = 0,
      stars = [],
      scrollY = 0;

    function resize() {
      w = Math.max(window.innerWidth, 1);
      h = Math.max(window.innerHeight, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 640 ? 110 : 210;
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.45 + Math.random() * 1.15,
        speedX: (Math.random() - 0.5) * 0.14,
        speedY: -0.06 - Math.random() * 0.18,
        depth: 0.25 + Math.random() * 0.95,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.008 + Math.random() * 0.015,
        sky: Math.random() > 0.82,
      }));
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX / w - 0.5;
      mouseY = e.clientY / h - 0.5;
    });
    window.addEventListener(
      "scroll",
      () => {
        scrollY = window.scrollY || 0;
      },
      { passive: true },
    );
    resize();

    function tick() {
      requestAnimationFrame(tick);
      if (dossierOpen) return;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.x = (s.x + s.speedX + w) % w;
        s.y = (s.y + s.speedY + h) % h;
        s.phase += s.twinkle;
        const px = (s.x + mouseX * 18 * s.depth + w) % w;
        const py = (((s.y - scrollY * 0.08 * s.depth) % h) + h) % h;
        const alpha = 0.16 + 0.46 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.fillStyle = s.sky
          ? `rgba(122,212,255,${alpha.toFixed(3)})`
          : `rgba(240,246,255,${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  })();

  // ---- 3. Rotating 3D Earth ----
  (function initReal3DEarth() {
    const earthCanvas = document.getElementById("earth3d");
    if (!earthCanvas || !window.THREE) return;
    const renderer = new THREE.WebGLRenderer({
      canvas: earthCanvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    let camZ = 6.75;
    const targetCamZ = 6.15;
    camera.position.set(0, 0.04, camZ);
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    function resizeRenderer() {
      const rect = heroShell.getBoundingClientRect(),
        rw = Math.max(rect.width, window.innerWidth),
        rh = Math.max(rect.height, window.innerHeight - 66);
      renderer.setSize(rw, rh, false);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      const narrow = rw <= 900;
      worldGroup.position.set(narrow ? 0 : 1.52, narrow ? -0.92 : -0.06, 0);
      const sc = narrow ? 0.78 : 1;
      worldGroup.scale.set(sc, sc, sc);
    }
    resizeRenderer();

    const planetTilt = new THREE.Group();
    planetTilt.rotation.set(0.1, 0, 0.25);
    worldGroup.add(planetTilt);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const loadTex = (url, isColor) => {
      const t = loader.load(url);
      t.anisotropy = maxAniso;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const base =
      "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/";
    const R = 1.74,
      sunDir = new THREE.Vector3(5.6, 2.0, 2.9).normalize();
    const sunLight = new THREE.DirectionalLight(0xfffaf2, 3.25);
    sunLight.position.copy(sunDir).multiplyScalar(12);
    scene.add(sunLight);
    const rim = new THREE.DirectionalLight(0x56c2ff, 0.5);
    rim.position.set(-5, -1.5, -4);
    scene.add(rim);
    scene.add(new THREE.AmbientLight(0x0b1628, 0.2));

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(R, 96, 96),
      new THREE.MeshPhongMaterial({
        map: loadTex(base + "earth_atmos_2048.jpg", true),
        normalMap: loadTex(base + "earth_normal_2048.jpg", false),
        normalScale: new THREE.Vector2(0.42, 0.42),
        specularMap: loadTex(base + "earth_specular_2048.jpg", false),
        specular: new THREE.Color(0x4b89bd),
        shininess: 22,
      }),
    );
    earth.rotation.y = -2.45;
    planetTilt.add(earth);

    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.008, 80, 80),
      new THREE.MeshPhongMaterial({
        map: loadTex(base + "earth_clouds_1024.png", true),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        shininess: 4,
      }),
    );
    clouds.rotation.y = earth.rotation.y;
    planetTilt.add(clouds);

    const av = `varying vec3 vWN; varying vec3 vWP; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vWP=wp.xyz; vWN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`;
    planetTilt.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.012, 80, 80),
        new THREE.ShaderMaterial({
          uniforms: { uSunDir: { value: sunDir } },
          vertexShader: av,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fragmentShader: `uniform vec3 uSunDir; varying vec3 vWN; varying vec3 vWP; void main(){ vec3 N=normalize(vWN),V=normalize(cameraPosition-vWP),L=normalize(uSunDir); float f=pow(1.0-max(dot(N,V),0.0),4.2); float a=f*smoothstep(-0.22,0.48,dot(N,L))*0.85; gl_FragColor=vec4(mix(vec3(0.20,0.62,1.0),vec3(0.62,0.88,1.0),f)*a,a); }`,
        }),
      ),
    );
    planetTilt.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.12, 80, 80),
        new THREE.ShaderMaterial({
          uniforms: { uSunDir: { value: sunDir } },
          vertexShader: av,
          side: THREE.BackSide,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fragmentShader: `uniform vec3 uSunDir; varying vec3 vWN; varying vec3 vWP; void main(){ vec3 N=normalize(vWN),V=normalize(cameraPosition-vWP),L=normalize(uSunDir); float g=pow(clamp(-dot(N,V)/0.45,0.0,1.0),3.8); float a=g*(0.04+0.78*smoothstep(-0.28,0.55,dot(N,L))); gl_FragColor=vec4(mix(vec3(0.16,0.56,1.0),vec3(0.54,0.85,1.0),g)*a,a); }`,
        }),
      ),
    );

    const orbitR = R * 1.32,
      orbitPivot = new THREE.Group();
    orbitPivot.rotation.set(0.48, -0.22, 0.34);
    worldGroup.add(orbitPivot);
    const oPts = [];
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      oPts.push(
        new THREE.Vector3(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR),
      );
    }
    orbitPivot.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(oPts),
        new THREE.LineBasicMaterial({
          color: 0x56c2ff,
          transparent: true,
          opacity: 0.24,
        }),
      ),
    );
    const satBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe6f7ff }),
    );
    orbitPivot.add(satBeacon);

    window.addEventListener("resize", resizeRenderer);
    let satAngle = 0.7;
    (function renderEarth() {
      requestAnimationFrame(renderEarth);
      if (!heroVisible || dossierOpen) return;
      camZ += (targetCamZ - camZ) * 0.035;
      camera.position.z = camZ;
      earth.rotation.y += 0.0011;
      clouds.rotation.y += 0.00145;
      const rw = heroShell.getBoundingClientRect().width,
        bx = rw <= 900 ? 0 : 1.52,
        by = rw <= 900 ? -0.92 : -0.06;
      worldGroup.position.x +=
        (bx - mouseX * 0.2 - worldGroup.position.x) * 0.045;
      worldGroup.position.y +=
        (by + mouseY * 0.14 - worldGroup.position.y) * 0.045;
      satAngle += 0.0055;
      satBeacon.position.set(
        Math.cos(satAngle) * orbitR,
        0,
        Math.sin(satAngle) * orbitR,
      );
      renderer.render(scene, camera);
    })();
  })();

  // ---- 4. Events Data ----
  // ---- Events come from events.js ----
  const EVENTS = (NEXUS_EVENTS || [])
    .map((e) => {
      const start = new Date(e.isoDate);
      const p = Object.fromEntries(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        })
          .formatToParts(start)
          .map((x) => [x.type, x.value]),
      );
      const monthIndex =
        Number(
          new Intl.DateTimeFormat("en-US", {
            timeZone: "Asia/Kolkata",
            month: "numeric",
          }).format(start),
        ) - 1;
      const over =
        start.getTime() + (e.durationHours || 0) * 3600000 < Date.now();
      return {
        ...e,
        status: over ? "past" : "upcoming",
        year: Number(p.year),
        month: monthIndex,
        date: `${p.day} ${p.month.slice(0, 3)} ${p.year} · ${p.hour}:${p.minute} IST`,
      };
    })
    .sort((x, y) =>
      x.status !== y.status
        ? x.status === "upcoming"
          ? -1
          : 1
        : (x.status === "upcoming" ? 1 : -1) *
          (new Date(x.isoDate) - new Date(y.isoDate)),
    );

  // ---- 5. Per-Event Themed Visuals (NASA Media + Unique SVG per Event Name) ----
  const NASA_EVENT_MEDIA = {
    "EVT-01": {
      url: "https://images-assets.nasa.gov/image/PIA04921/PIA04921~large.jpg",
      label: "Saturn & Rings",
    },
    "EVT-02": {
      url: "https://images-assets.nasa.gov/image/iss069e091732/iss069e091732~large.jpg",
      label: "ISS Orbital Limb",
    },
    "EVT-03": {
      url: "https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e001435/GSFC_20171208_Archive_e001435~large.jpg",
      label: "Hubble Deep Starfield",
    },
    "EVT-04": {
      url: "https://images-assets.nasa.gov/image/PIA18033/PIA18033~large.jpg",
      label: "Solar Corona",
    },
    "EVT-05": {
      url: "https://images-assets.nasa.gov/image/PIA02914/PIA02914~large.jpg",
      label: "Asteroid 433 Eros",
    },
    "EVT-06": {
      url: "https://images-assets.nasa.gov/image/PIA01516/PIA01516~large.jpg",
      label: "Asteroid 243 Ida & Dactyl",
    },
    "EVT-07": {
      url: "https://images-assets.nasa.gov/image/PIA00407/PIA00407~large.jpg",
      label: "Deep Space Nebula & Stars",
    },
  };

  function buildThemedPosterSvg(theme, id, className) {
    if (theme === "amongus") {
      return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="${id}-bg" cx="55%" cy="46%" r="68%"><stop offset="0%" stop-color="#ef4444" stop-opacity="0.36"/><stop offset="52%" stop-color="#0f172a" stop-opacity="0.92"/><stop offset="100%" stop-color="#020408"/></radialGradient>
              <linearGradient id="${id}-v" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#e0f4ff"/><stop offset="48%" stop-color="#56c2ff"/><stop offset="100%" stop-color="#0ea5e9"/></linearGradient>
              <linearGradient id="${id}-s" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient>
            </defs>
            <rect width="400" height="260" fill="url(#${id}-bg)"/>
            <path d="M0 52H400M0 104H400M0 156H400M0 208H400" stroke="rgba(239,68,68,0.11)" stroke-width="1"/>
            <rect x="20" y="54" width="136" height="20" rx="2" fill="rgba(239,68,68,0.16)" stroke="rgba(239,68,68,0.55)" stroke-width="0.9"/>
            <text x="30" y="67" fill="#fca5a5" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1.6">ALERT // SABOTAGE</text>
            <text x="24" y="98" fill="rgba(86,194,255,0.72)" font-family="JetBrains Mono, monospace" font-size="8">if (crew.trust === 0)</text>
            <text x="24" y="112" fill="rgba(239,68,68,0.82)" font-family="JetBrains Mono, monospace" font-size="8">  eject(suspect_04);</text>
            <g transform="translate(262,128) rotate(-8)">
              <rect x="-52" y="-32" width="22" height="58" rx="9" fill="#991b1b" stroke="#f87171" stroke-width="1.2"/>
              <path d="M-32-46C-32-74,34-74,34-46L34 38C34 50,14 50,14 38L14 22L-10 22L-10 38C-10 50,-32 50,-32 38Z" fill="url(#${id}-s)" stroke="#fca5a5" stroke-width="1.4"/>
              <rect x="-6" y="-48" width="52" height="30" rx="15" fill="url(#${id}-v)" stroke="#fff" stroke-width="1.6"/>
              <ellipse cx="14" cy="-39" rx="12" ry="4.5" fill="#fff" opacity="0.65"/>
            </g>
          </svg>`;
    }
    if (theme === "sherlock") {
      return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="${id}-bg" cx="62%" cy="44%" r="65%"><stop offset="0%" stop-color="#f59e0b" stop-opacity="0.24"/><stop offset="48%" stop-color="#0c1524" stop-opacity="0.94"/><stop offset="100%" stop-color="#020408"/></radialGradient>
              <radialGradient id="${id}-l" cx="42%" cy="38%" r="62%"><stop offset="0%" stop-color="#7ad4ff" stop-opacity="0.28"/><stop offset="100%" stop-color="#030712" stop-opacity="0.72"/></radialGradient>
            </defs>
            <rect width="400" height="260" fill="url(#${id}-bg)"/>
            <g font-family="JetBrains Mono, monospace" font-size="8.5" fill="rgba(86,194,255,0.22)">
              <text x="18" y="48">4F 72 62 69 74 3A 20 32 32 31 42 20 42 41 4B 45 52</text>
              <text x="18" y="68">9A 1C 00 FF 8E 44 2A 7B 65 79 5F 6C 6F 63 6B 65 64</text>
              <text x="18" y="88">E1 09 73 68 65 72 6C 6F 63 6B 5F 63 74 66 5F 30 36</text>
              <text x="18" y="108">00 1A 56 C2 FF 88 21 90 4D 45 54 41 44 41 54 41 21</text>
            </g>
            <g transform="translate(242,108)">
              <line x1="42" y1="42" x2="88" y2="88" stroke="#fbbf24" stroke-width="9" stroke-linecap="round"/>
              <circle r="54" fill="url(#${id}-l)" stroke="#7ad4ff" stroke-width="3.2"/>
              <circle r="48" fill="none" stroke="rgba(251,191,36,0.55)" stroke-width="1" stroke-dasharray="4 4"/>
              <text x="-28" y="-12" fill="#fef3c7" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">CASE #221B</text>
              <text x="-22" y="18" fill="#7ad4ff" font-family="JetBrains Mono, monospace" font-size="8.5">KEY FOUND</text>
            </g>
          </svg>`;
    }
    if (theme === "upsidedown") {
      return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="${id}-s" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#050b18"/><stop offset="46%" stop-color="#1e1b4b"/><stop offset="52%" stop-color="#dc2626"/><stop offset="100%" stop-color="#140409"/></radialGradient>
              <radialGradient id="${id}-r" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#ff6b6b" stop-opacity="0.9"/><stop offset="40%" stop-color="#dc2626" stop-opacity="0.45"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient>
            </defs>
            <rect width="400" height="260" fill="url(#${id}-s)"/>
            <ellipse cx="215" cy="126" rx="165" ry="38" fill="url(#${id}-r)"/>
            <path d="M0 126Q110 116,210 126T400 124" fill="none" stroke="#fca5a5" stroke-width="2.2"/>
            <path d="M0 126L35 96L62 126L94 84L128 126L160 102L185 126L265 126L296 86L328 126L362 94L400 126Z" fill="#03050c"/>
            <path d="M0 126L35 158L62 126L94 172L128 126L160 152L185 126L265 126L296 170L328 126L362 160L400 126Z" fill="#070205" stroke="rgba(248,113,113,0.45)" stroke-width="1"/>
            <polyline points="212,42 224,78 206,96 220,126 204,158 218,194" fill="none" stroke="#fecaca" stroke-width="1.6" opacity="0.85"/>
          </svg>`;
    }
    if (theme === "designathon") {
      return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
            <defs><radialGradient id="${id}-bg" cx="68%" cy="42%" r="68%"><stop offset="0%" stop-color="#56c2ff" stop-opacity="0.32"/><stop offset="55%" stop-color="#071324" stop-opacity="0.96"/><stop offset="100%" stop-color="#020408"/></radialGradient></defs>
            <rect width="400" height="260" fill="url(#${id}-bg)"/>
            <rect x="22" y="48" width="160" height="104" rx="5" fill="rgba(3,8,16,0.72)" stroke="rgba(86,194,255,0.42)" stroke-width="1.1"/>
            <rect x="34" y="82" width="84" height="8" rx="2" fill="#56c2ff" opacity="0.8"/><rect x="34" y="98" width="132" height="5" rx="2" fill="rgba(255,255,255,0.28)"/>
            <text x="45" y="135" fill="#7ad4ff" font-family="JetBrains Mono, monospace" font-size="7.5">₹1L POOL</text>
            <g transform="translate(278,114)">
              <ellipse rx="84" ry="30" transform="rotate(-24)" fill="none" stroke="rgba(86,194,255,0.52)" stroke-width="1.2"/>
              <polygon points="0,-48 42,-24 42,24 0,48 -42,24 -42,-24" fill="rgba(86,194,255,0.14)" stroke="#7ad4ff" stroke-width="1.5"/>
              <circle r="4.5" fill="#fff"/>
            </g>
          </svg>`;
    }
    if (theme === "cubesat") {
      return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
            <defs><radialGradient id="${id}-bg" cx="58%" cy="46%" r="65%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.28"/><stop offset="60%" stop-color="#06101e" stop-opacity="0.96"/><stop offset="100%" stop-color="#020408"/></radialGradient></defs>
            <rect width="400" height="260" fill="url(#${id}-bg)"/>
            <g transform="translate(216,118)">
              <rect x="-152" y="-20" width="96" height="40" rx="2" fill="rgba(14,165,233,0.16)" stroke="#56c2ff" stroke-width="1.3"/>
              <rect x="56" y="-20" width="96" height="40" rx="2" fill="rgba(14,165,233,0.16)" stroke="#56c2ff" stroke-width="1.3"/>
              <polygon points="0,-48 46,-24 46,24 0,48 -46,24 -46,-24" fill="rgba(4,12,24,0.88)" stroke="#fff" stroke-width="1.5"/>
              <line x1="0" y1="-48" x2="0" y2="-84" stroke="#7ad4ff" stroke-width="1.6"/><circle cx="0" cy="-84" r="4" fill="#fff"/>
            </g>
          </svg>`;
    }
    if (theme === "sdr") {
      return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
            <defs><radialGradient id="${id}-bg" cx="64%" cy="38%" r="68%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.3"/><stop offset="55%" stop-color="#050c18" stop-opacity="0.96"/><stop offset="100%" stop-color="#020408"/></radialGradient></defs>
            <rect width="400" height="260" fill="url(#${id}-bg)"/>
            <g fill="#56c2ff" opacity="0.55">
              <rect x="24" y="128" width="5" height="24"/><rect x="33" y="114" width="5" height="38"/><rect x="42" y="134" width="5" height="18"/>
              <rect x="51" y="96" width="5" height="56" fill="#7ad4ff" opacity="0.9"/><rect x="60" y="120" width="5" height="32"/><rect x="69" y="132" width="5" height="20"/>
            </g>
            <g transform="translate(262,132)">
              <circle cy="-24" r="60" fill="none" stroke="rgba(86,194,255,0.34)"/>
              <path d="M-56 14Q0-54 56 14" fill="rgba(86,194,255,0.12)" stroke="#fff" stroke-width="2"/>
              <line x1="0" y1="-16" x2="0" y2="-62" stroke="#7ad4ff" stroke-width="1.8"/><circle cx="0" cy="-62" r="4.5" fill="#fff"/>
            </g>
          </svg>`;
    }
    return `<svg class="${className}" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
          <defs><radialGradient id="${id}-bg" cx="55%" cy="48%" r="68%"><stop offset="0%" stop-color="#56c2ff" stop-opacity="0.28"/><stop offset="60%" stop-color="#050c18" stop-opacity="0.96"/><stop offset="100%" stop-color="#020408"/></radialGradient></defs>
          <rect width="400" height="260" fill="url(#${id}-bg)"/>
          <path d="M-10 175C70 42,165 42,235 128S340 212,410 86" fill="none" stroke="#56c2ff" stroke-width="2"/>
          <circle cx="235" cy="128" r="38" fill="rgba(86,194,255,0.1)" stroke="#7ad4ff" stroke-width="1.2" stroke-dasharray="4 4"/><circle cx="235" cy="128" r="5" fill="#fff"/>
        </svg>`;
  }

  let posterUid = 0;
  function getEventPosterMarkup(ev, className = "reel-art") {
    const id = `p${++posterUid}`;
    const svg = buildThemedPosterSvg(ev.posterTheme, id, className);
    const src = ev.poster || NASA_EVENT_MEDIA[ev.code]?.url || "";
    if (!src) return svg;
    return `
          <img class="${className}" src="${src}" alt="${ev.title}" loading="lazy" decoding="async"
            onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" />
          <div style="display:none;width:100%;height:100%;">${svg}</div>
        `;
  }

  const upcomingList = EVENTS.filter((e) => e.status === "upcoming");
  let activeUpcomingIndex = 0;
  document.getElementById("liveMissionCount").textContent =
    `${upcomingList.length} UPCOMING`;

  // ---- 6. Build Tilted Kinetic Mission Reel (Name-Based Themed Posters) ----
  function buildReelRow(container, list) {
    const makeGroup = () =>
      `<div class="reel-group">${list
        .map(
          (ev) => `
          <article class="reel-tile" data-reel-code="${ev.code}" tabindex="0" role="button" aria-label="Open ${ev.title} mission brief">
            ${
              ev.poster
                ? `<img class="reel-art" src="${ev.poster}" alt="${ev.title}" />`
                : buildThemedPosterSvg(
                    ev.posterTheme,
                    `reel-${ev.code}-${++posterUid}`,
                    "reel-art",
                  )
            }
            <div class="reel-tile-scrim"></div>
            <div class="reel-tile-top">
              <span class="reel-code">${ev.code} · ${ev.prizePool}</span>
              <span class="reel-pill ${ev.status === "past" ? "past" : ""}">${ev.status === "past" ? "ARCHIVE" : "UPCOMING"}</span>
            </div>
            <div class="reel-tile-info">
              <span class="reel-tile-date">${ev.date}</span>
              <h3 class="reel-tile-title">${ev.title}</h3>
            </div>
          </article>
        `,
        )
        .join("")}</div>`;
    container.innerHTML = makeGroup() + makeGroup();
    container.querySelectorAll(".reel-tile").forEach((tile) => {
      const trigger = () => {
        const ev = EVENTS.find((i) => i.code === tile.dataset.reelCode);
        if (ev) window.openDossier(ev);
      };
      tile.addEventListener("click", trigger);
      tile.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          trigger();
        }
      });
    });
  }
  buildReelRow(document.getElementById("reelRowTop"), EVENTS);
  buildReelRow(document.getElementById("reelRowBottom"), [
    ...EVENTS.slice(3),
    ...EVENTS.slice(0, 3),
  ]);

  // ---- 7. Auto-Cycling Mission Control Deck + NASA Visuals ----
  const upcomingQueueEl = document.getElementById("upcomingQueue");
  const deckStageEl = document.getElementById("deckStage");
  const deckAutoBarEl = document.getElementById("deckAutoBar");
  const deckAutoToggleBtn = document.getElementById("deckAutoToggle");
  const deckSourceTagEl = document.getElementById("deckSourceTag");

  function getDeckVisualMarkup(ev) {
    const media = NASA_EVENT_MEDIA[ev.code];
    const fallbackSvg = buildThemedPosterSvg(
      ev.posterTheme,
      `deck-${ev.code}-${++posterUid}`,
      "",
    );
    const src = ev.poster || (media ? media.url : "");
    if (!src) return fallbackSvg;
    return `<img src="${src}" alt="${ev.title}" loading="eager" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" /><div style="display:none;width:100%;height:100%;">${fallbackSvg}</div>`;
  }

  let deckAutoEnabled = true,
    deckHoverPaused = false,
    deckElapsedMs = 0;
  const DECK_INTERVAL_MS = 5500;
  let deckLastTick = performance.now();

  function renderUpcomingSpotlight(resetTimer = false) {
    const ev = upcomingList[activeUpcomingIndex] || EVENTS[0];
    const idxStr = String(activeUpcomingIndex + 1).padStart(2, "0");
    const totalStr = String(upcomingList.length).padStart(2, "0");
    const media = NASA_EVENT_MEDIA[ev.code];

    deckStageEl.classList.add("is-switching");
    requestAnimationFrame(() =>
      setTimeout(() => deckStageEl.classList.remove("is-switching"), 180),
    );

    document.getElementById("spotCode").textContent = ev.code;
    document.getElementById("spotWatermark").textContent = idxStr;
    document.getElementById("deckCounterMeta").textContent =
      `${idxStr} / ${totalStr} · ${deckAutoEnabled ? "AUTO-CYCLE ACTIVE" : "MANUAL LOCK"}`;
    document.getElementById("spotFormat").textContent = ev.format;
    document.getElementById("spotTitle").textContent = ev.title;
    document.getElementById("spotSummary").textContent = ev.summary;
    document.getElementById("spotDate").textContent = ev.date;
    document.getElementById("spotPrize").textContent = ev.prizePool;
    document.getElementById("spotVenue").textContent = ev.venue;
    document.getElementById("spotSquad").textContent = ev.teamSize;
    document.getElementById("spotRegister").href =
      ev.registerUrl || "#register";
    document.getElementById("spotPosterWrap").innerHTML =
      getDeckVisualMarkup(ev);

    if (deckSourceTagEl)
      deckSourceTagEl.textContent = ev.poster
        ? "CUSTOM POSTER"
        : media
          ? `NASA · ${media.label.toUpperCase()}`
          : "NEXUS TELEMETRY";

    upcomingQueueEl.innerHTML = upcomingList
      .map(
        (u, i) => `
          <button class="queue-item ${i === activeUpcomingIndex ? "active" : ""}" type="button" data-up-idx="${i}">
            <span class="queue-idx">${String(i + 1).padStart(2, "0")}</span>
            <span><span class="queue-title">${u.title}</span><span class="queue-sub">${u.date} · ${u.venue}</span></span>
            <span class="queue-prize">${u.prizePool}</span>
          </button>
        `,
      )
      .join("");

    upcomingQueueEl.querySelectorAll(".queue-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeUpcomingIndex = Number(btn.dataset.upIdx);
        deckElapsedMs = 0;
        renderUpcomingSpotlight(true);
      });
    });

    if (resetTimer) deckElapsedMs = 0;
    updateAllCountdowns();
  }

  document.getElementById("spotBriefingBtn").addEventListener("click", () => {
    window.openDossier(upcomingList[activeUpcomingIndex] || EVENTS[0]);
  });

  const spotlightDeckEl = document.getElementById("spotlightCard");
  spotlightDeckEl.addEventListener("mouseenter", () => {
    deckHoverPaused = true;
  });
  spotlightDeckEl.addEventListener("mouseleave", () => {
    deckHoverPaused = false;
  });

  deckAutoToggleBtn.addEventListener("click", () => {
    deckAutoEnabled = !deckAutoEnabled;
    deckAutoToggleBtn.textContent = deckAutoEnabled
      ? "AUTO · ON"
      : "AUTO · OFF";
    deckAutoToggleBtn.classList.toggle("is-paused", !deckAutoEnabled);
    if (deckAutoEnabled) {
      deckElapsedMs = 0;
      deckLastTick = performance.now();
    }
    renderUpcomingSpotlight(false);
  });

  (function tickDeckAutoCycle(now) {
    const dt = Math.min(now - deckLastTick, 200);
    deckLastTick = now;
    if (
      deckAutoEnabled &&
      !deckHoverPaused &&
      !dossierOpen &&
      upcomingList.length > 1
    ) {
      deckElapsedMs += dt;
      if (deckElapsedMs >= DECK_INTERVAL_MS) {
        deckElapsedMs = 0;
        activeUpcomingIndex = (activeUpcomingIndex + 1) % upcomingList.length;
        renderUpcomingSpotlight(false);
      }
    }
    if (deckAutoBarEl)
      deckAutoBarEl.style.width = `${Math.min((deckElapsedMs / DECK_INTERVAL_MS) * 100, 100).toFixed(2)}%`;
    requestAnimationFrame(tickDeckAutoCycle);
  })(performance.now());

  // ---- 8. 360° Round Orbital Calendar (Scroll Wheel + Drag + Click Sync) ----
  const MONTHS_SHORT = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC",
  ];
  const MONTHS_FULL = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const orbitalSvg = document.getElementById("orbitalSvg"),
    dialStageEl = document.getElementById("dialStage");
  const dialYearEl = document.getElementById("dialYear"),
    dialMonthEl = document.getElementById("dialMonth");
  const dialStatusEl = document.getElementById("dialStatus"),
    dialDegreeEl = document.getElementById("dialDegree");
  const consoleHeadingEl = document.getElementById("consoleHeading"),
    consoleBadgeEl = document.getElementById("consoleBadge");
  const consoleCardsEl = document.getElementById("consoleCards"),
    activeNodesLabelEl = document.getElementById("activeNodesLabel");
  const activeNodesListEl = document.getElementById("activeNodesList");
  const firstEvent = EVENTS[0];
  const years = [...new Set(EVENTS.map((e) => e.year))].sort((x, y) => y - x);
  const switcher = document.querySelector(".year-switcher");
  if (switcher && years.length)
    switcher.innerHTML = years
      .map(
        (y) =>
          `<button class="year-btn ${y === firstEvent.year ? "active" : ""}" type="button" data-year="${y}">${y} ${EVENTS.some((e) => e.year === y && e.status === "upcoming") ? "ORBIT" : "ARCHIVE"}</button>`,
      )
      .join("");
  const yearBtns = document.querySelectorAll(".year-btn");

  let selectedYear = firstEvent ? firstEvent.year : new Date().getFullYear(),
    selectedMonth = firstEvent ? firstEvent.month : 0;
  let currentNeedleDeg = 0,
    targetNeedleDeg = 0,
    dialAnimRaf = null;
  let isDialDragging = false,
    lastPointerAngle = 0,
    dragAccumDeg = 0,
    suppressNextClick = false;
  let wheelAccumulator = 0;

  const polarToXY = (cx, cy, r, deg) => {
    const rad = (deg - 90) * (Math.PI / 180);
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };
  const describeWedge = (cx, cy, ri, ro, s, e) => {
    const p1 = polarToXY(cx, cy, ro, s),
      p2 = polarToXY(cx, cy, ro, e),
      p3 = polarToXY(cx, cy, ri, e),
      p4 = polarToXY(cx, cy, ri, s);
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${ro} ${ro} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} A ${ri} ${ri} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
  };
  const eventsFor = (y, m) =>
    EVENTS.filter((ev) => ev.year === y && ev.month === m);
  const eventsForYear = (y) => EVENTS.filter((ev) => ev.year === y);
  const normalizeDeg = (d) => ((d % 360) + 360) % 360;

  function shortestAngleTo(from, target) {
    let diff = normalizeDeg(target) - normalizeDeg(from);
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return from + diff;
  }

  function applyNeedleTransform(deg) {
    const needle = orbitalSvg?.querySelector(".dial-needle");
    if (needle) needle.style.transform = `rotate(${deg.toFixed(2)}deg)`;
    if (dialDegreeEl)
      dialDegreeEl.textContent = `LONG ${String(Math.round(normalizeDeg(deg))).padStart(3, "0")}°`;
  }

  function animateNeedle() {
    currentNeedleDeg +=
      (targetNeedleDeg - currentNeedleDeg) * (isDialDragging ? 0.45 : 0.16);
    applyNeedleTransform(currentNeedleDeg);
    if (Math.abs(targetNeedleDeg - currentNeedleDeg) > 0.15) {
      dialAnimRaf = requestAnimationFrame(animateNeedle);
    } else {
      currentNeedleDeg = targetNeedleDeg;
      applyNeedleTransform(currentNeedleDeg);
      dialAnimRaf = null;
    }
  }

  function startNeedleAnim() {
    if (!dialAnimRaf) dialAnimRaf = requestAnimationFrame(animateNeedle);
  }

  function buildOrbitalDial() {
    if (!orbitalSvg) return;
    const cx = 210,
      cy = 210;
    let svg = `
          <defs>
            <radialGradient id="dialCoreGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#56c2ff" stop-opacity="0.12"/><stop offset="100%" stop-color="#030508" stop-opacity="0"/></radialGradient>
            <linearGradient id="needleGrad" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="#56c2ff" stop-opacity="0"/><stop offset="100%" stop-color="#7ad4ff" stop-opacity="0.95"/></linearGradient>
          </defs>
          <circle cx="${cx}" cy="${cy}" r="186" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
          <circle cx="${cx}" cy="${cy}" r="152" fill="none" stroke="rgba(86,194,255,0.2)" stroke-width="1" stroke-dasharray="3 5"/>
          <circle cx="${cx}" cy="${cy}" r="118" fill="url(#dialCoreGlow)" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
          <circle cx="${cx}" cy="${cy}" r="94"  fill="#030508" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
        `;
    for (let t = 0; t < 72; t++) {
      const deg = t * 5,
        maj = t % 6 === 0,
        pA = polarToXY(cx, cy, maj ? 186 : 189, deg),
        pB = polarToXY(cx, cy, maj ? 196 : 193, deg);
      svg += `<line x1="${pA.x.toFixed(1)}" y1="${pA.y.toFixed(1)}" x2="${pB.x.toFixed(1)}" y2="${pB.y.toFixed(1)}" stroke="${maj ? "rgba(86,194,255,0.45)" : "rgba(255,255,255,0.12)"}" stroke-width="${maj ? 1.2 : 0.8}"/>`;
    }
    for (let m = 0; m < 12; m++) {
      const cd = m * 30,
        has = eventsFor(selectedYear, m).length > 0,
        sel = m === selectedMonth;
      const wp = describeWedge(cx, cy, 118, 186, cd - 15, cd + 15),
        lp = polarToXY(cx, cy, 170, cd),
        np = polarToXY(cx, cy, 136, cd);
      svg += `<path class="month-wedge ${sel ? "is-selected" : ""}" data-month="${m}" d="${wp}" />`;
      svg += `<text class="month-label ${has ? "has-events" : ""} ${sel ? "is-selected" : ""}" x="${lp.x.toFixed(1)}" y="${lp.y.toFixed(1)}">${MONTHS_SHORT[m]}</text>`;
      svg += has
        ? `<circle class="node-pulse" cx="${np.x.toFixed(1)}" cy="${np.y.toFixed(1)}" r="5" fill="none" stroke="#56c2ff" stroke-width="1.2" pointer-events="none"/><circle cx="${np.x.toFixed(1)}" cy="${np.y.toFixed(1)}" r="${sel ? 5.2 : 4.2}" fill="${sel ? "#fff" : "#56c2ff"}" pointer-events="none"/>`
        : `<circle cx="${np.x.toFixed(1)}" cy="${np.y.toFixed(1)}" r="2" fill="${sel ? "#56c2ff" : "rgba(255,255,255,0.18)"}" pointer-events="none"/>`;
    }
    svg += `<g class="dial-needle" style="transform: rotate(${currentNeedleDeg.toFixed(2)}deg);transition:none;"><line x1="${cx}" y1="${cy - 94}" x2="${cx}" y2="${cy - 152}" stroke="url(#needleGrad)" stroke-width="1.8" stroke-linecap="round"/><polygon points="${cx},${cy - 158} ${cx - 4},${cy - 149} ${cx + 4},${cy - 149}" fill="#7ad4ff"/></g>`;
    orbitalSvg.innerHTML = svg;

    orbitalSvg.querySelectorAll(".month-wedge").forEach((w) => {
      w.addEventListener("click", () => {
        if (suppressNextClick) return;
        selectMonth(Number(w.dataset.month));
      });
    });
  }

  function renderCalendarConsole() {
    const list = eventsFor(selectedYear, selectedMonth),
      yearEvents = eventsForYear(selectedYear);
    dialYearEl.textContent = `${selectedYear} · SOLAR ORBIT`;
    dialMonthEl.textContent = MONTHS_FULL[selectedMonth];
    dialStatusEl.textContent =
      list.length > 0
        ? `${String(list.length).padStart(2, "0")} ${list.length === 1 ? "MISSION" : "MISSIONS"} LOCKED`
        : "ORBITAL STANDBY";
    dialDegreeEl.textContent = `LONG ${String(selectedMonth * 30).padStart(3, "0")}°`;
    consoleHeadingEl.innerHTML = `${MONTHS_FULL[selectedMonth]} <em>${selectedYear}</em>`;
    consoleBadgeEl.textContent =
      list.length > 0 ? `${list.length} SCHEDULED` : "NO LAUNCH";
    consoleBadgeEl.classList.toggle("past", list.length === 0);

    if (list.length > 0) {
      consoleCardsEl.innerHTML = list
        .map(
          (ev) => `
            <article class="orbit-event-card" data-ev-code="${ev.code}">
              <div class="orbit-card-thumb">${getEventPosterMarkup(ev, "")}</div>
              <div class="orbit-card-content">
                <div class="orbit-card-top">
                  <span class="badge ${ev.status === "past" ? "past" : ""}">${ev.status === "past" ? "ARCHIVE" : "UPCOMING"}</span>
                  <span class="card-code">${ev.code} · ${ev.prizePool}</span>
                </div>
                <h4 class="orbit-card-title">${ev.title}</h4>
                <p class="orbit-card-desc">${ev.summary}</p>
                <div class="orbit-card-meta"><span>${ev.date}</span><span>${ev.venue}</span></div>
                <div class="orbit-card-foot"><span>OPEN MISSION BRIEF →</span><span style="color:var(--muted);">${ev.teamSize}</span></div>
              </div>
            </article>
          `,
        )
        .join("");
      consoleCardsEl.querySelectorAll(".orbit-event-card").forEach((c) => {
        c.addEventListener("mousemove", (e) => {
          const r = c.getBoundingClientRect();
          c.style.setProperty("--mx", `${e.clientX - r.left}px`);
          c.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
        c.addEventListener("click", () => {
          const ev = EVENTS.find((i) => i.code === c.dataset.evCode);
          if (ev) window.openDossier(ev);
        });
      });
    } else {
      const nextInYear =
        yearEvents.find((ev) => ev.month > selectedMonth) || yearEvents[0];
      consoleCardsEl.innerHTML = `
            <div class="standby-box">
              <span class="standby-code">SECTOR ${MONTHS_SHORT[selectedMonth]} · ${selectedYear} // QUIET ORBIT</span>
              <h4>No missions scheduled for ${MONTHS_FULL[selectedMonth]} ${selectedYear}.</h4>
              <p>Ground station is in standby mode during this orbital sector. Scroll or spin the dial to a glowing sky-blue node, or jump to an active launch window.</p>
              ${nextInYear ? `<button class="pill-btn pill-outline" type="button" id="jumpNextActiveBtn" style="padding:0.65rem 1.25rem;font-size:0.8rem;">Jump to ${MONTHS_FULL[nextInYear.month]} (${nextInYear.code}) →</button>` : ""}
            </div>
          `;
      const jb = document.getElementById("jumpNextActiveBtn");
      if (jb && nextInYear)
        jb.addEventListener("click", () => selectMonth(nextInYear.month));
    }

    activeNodesLabelEl.textContent = `ACTIVE LAUNCH NODES · ${selectedYear}`;
    activeNodesListEl.innerHTML = yearEvents
      .map(
        (ev) => `
          <button class="node-chip ${ev.month === selectedMonth ? "is-active" : ""}" type="button" data-chip-month="${ev.month}" data-chip-code="${ev.code}">
            <span class="status-dot" style="width:5px;height:5px;"></span><span>${MONTHS_SHORT[ev.month]} · ${ev.title}</span>
          </button>
        `,
      )
      .join("");
    activeNodesListEl.querySelectorAll(".node-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const m = Number(chip.dataset.chipMonth);
        if (m === selectedMonth) {
          const ev = EVENTS.find((i) => i.code === chip.dataset.chipCode);
          if (ev) window.openDossier(ev);
        } else selectMonth(m);
      });
    });
  }

  function selectMonth(idx) {
    selectedMonth = ((idx % 12) + 12) % 12;
    targetNeedleDeg = shortestAngleTo(currentNeedleDeg, selectedMonth * 30);
    buildOrbitalDial();
    renderCalendarConsole();
    startNeedleAnim();
  }

  function selectYear(year) {
    selectedYear = year;
    yearBtns.forEach((b) =>
      b.classList.toggle("active", Number(b.dataset.year) === year),
    );
    const ye = eventsForYear(year);
    selectMonth(ye.length ? ye[0].month : 0);
  }

  function pointerAngleDeg(e) {
    const rect = dialStageEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  }

  if (dialStageEl) {
    dialStageEl.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const delta =
          Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        wheelAccumulator += delta;
        if (Math.abs(wheelAccumulator) >= 48) {
          const step = wheelAccumulator > 0 ? 1 : -1;
          wheelAccumulator = 0;
          selectMonth(selectedMonth + step);
        }
      },
      { passive: false },
    );

    dialStageEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isDialDragging = true;
      dragAccumDeg = 0;
      suppressNextClick = false;
      lastPointerAngle = pointerAngleDeg(e);
      dialStageEl.setPointerCapture(e.pointerId);
    });

    dialStageEl.addEventListener("pointermove", (e) => {
      if (!isDialDragging) return;
      const nowAngle = pointerAngleDeg(e);
      let delta = nowAngle - lastPointerAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      lastPointerAngle = nowAngle;
      dragAccumDeg += Math.abs(delta);
      if (dragAccumDeg > 7) suppressNextClick = true;

      currentNeedleDeg += delta;
      targetNeedleDeg = currentNeedleDeg;
      applyNeedleTransform(currentNeedleDeg);

      const liveMonth = Math.round(normalizeDeg(currentNeedleDeg) / 30) % 12;
      if (liveMonth !== selectedMonth) {
        selectedMonth = liveMonth;
        buildOrbitalDial();
        renderCalendarConsole();
      }
    });

    const releaseDial = () => {
      if (!isDialDragging) return;
      isDialDragging = false;
      selectMonth(Math.round(normalizeDeg(currentNeedleDeg) / 30) % 12);
      setTimeout(() => {
        suppressNextClick = false;
      }, 60);
    };
    dialStageEl.addEventListener("pointerup", releaseDial);
    dialStageEl.addEventListener("pointercancel", releaseDial);
  }

  yearBtns.forEach((b) =>
    b.addEventListener("click", () => selectYear(Number(b.dataset.year))),
  );
  document
    .getElementById("prevMonthBtn")
    .addEventListener("click", () => selectMonth(selectedMonth - 1));
  document
    .getElementById("nextMonthBtn")
    .addEventListener("click", () => selectMonth(selectedMonth + 1));
  buildOrbitalDial();
  renderCalendarConsole();

  // ---- 9. Next-Level Mission Briefing Dossier Engine ----
  const dossierBackdrop = document.getElementById("dossierBackdrop");
  const dossierScanline = document.getElementById("dossierScanline");
  const dossierVisual = document.getElementById("dossierVisual");
  const dossierPosterStage = document.getElementById("dossierPosterStage");
  const dossierPosterCard = document.getElementById("dossierPosterCard");
  const dossierPosterMount = document.getElementById("dossierPosterMount");
  const dossierHoloStage = document.getElementById("dossierHoloStage");
  const dossierCanvas = document.getElementById("dossier3d");
  const visualModeBtns = document.querySelectorAll("[data-vmode]");
  const briefTabBtns = document.querySelectorAll("[data-btab]");
  const briefPanels = document.querySelectorAll("[data-bpanel]");
  let activeDossierEvent = null,
    activeVisualMode = "poster";

  dossierPosterStage.addEventListener("mousemove", (e) => {
    if (activeVisualMode !== "poster") return;
    const r = dossierPosterCard.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -12,
      ry = ((e.clientX - r.left) / r.width - 0.5) * 14;
    dossierPosterCard.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.015)`;
  });
  dossierPosterStage.addEventListener("mouseleave", () => {
    dossierPosterCard.style.transform = "rotateX(0deg) rotateY(0deg) scale(1)";
  });

  const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*",
    scrambles = new WeakMap();
  function scrambleReveal(el, text, ms = 420) {
    if (!el) return;
    if (scrambles.has(el)) cancelAnimationFrame(scrambles.get(el));
    const t0 = performance.now();
    (function step(now) {
      const p = Math.min((now - t0) / ms, 1),
        lock = Math.floor(p * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        out +=
          i < lock || c === " " || c === "·" || c === "'"
            ? c
            : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
      }
      el.textContent = out;
      if (p < 1) scrambles.set(el, requestAnimationFrame(step));
      else el.textContent = text;
    })(t0);
  }

  const holoEngine = (function createHoloEngine() {
    const noop = { setModel() {}, resize() {}, start() {}, stop() {} };
    if (!dossierCanvas || !window.THREE) return noop;
    try {
      const renderer = new THREE.WebGLRenderer({
        canvas: dossierCanvas,
        alpha: true,
        antialias: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new THREE.Scene(),
        camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      let camZ = 8.2;
      const targetCamZ = 4.55;
      camera.position.set(0, 0.15, camZ);
      const root = new THREE.Group();
      scene.add(root);
      let modelGroup = null,
        secRing = null,
        nodes = [],
        rafId = null;
      let drag = false,
        lx = 0,
        ly = 0,
        vx = 0,
        vy = 0,
        trx = 0.28,
        tryY = 0.4;

      dossierVisual.addEventListener("pointerdown", (e) => {
        if (activeVisualMode !== "holo") return;
        drag = true;
        lx = e.clientX;
        ly = e.clientY;
        dossierVisual.setPointerCapture(e.pointerId);
      });
      dossierVisual.addEventListener("pointermove", (e) => {
        if (!drag || activeVisualMode !== "holo") return;
        vy = (e.clientX - lx) * 0.011;
        vx = (e.clientY - ly) * 0.011;
        lx = e.clientX;
        ly = e.clientY;
        tryY += vy;
        trx = Math.max(-1.1, Math.min(1.1, trx + vx));
      });
      const endD = () => {
        drag = false;
      };
      dossierVisual.addEventListener("pointerup", endD);
      dossierVisual.addEventListener("pointercancel", endD);

      const makeRing = (r, col, op, segs = 96) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        }
        return new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({
            color: col,
            transparent: true,
            opacity: op,
          }),
        );
      };

      function buildModel(type) {
        if (modelGroup) {
          root.remove(modelGroup);
          modelGroup.traverse((c) => {
            if (c.geometry) c.geometry.dispose();
            if (c.material)
              (Array.isArray(c.material) ? c.material : [c.material]).forEach(
                (m) => m.dispose(),
              );
          });
        }
        modelGroup = new THREE.Group();
        secRing = null;
        nodes = [];
        const sw = new THREE.MeshBasicMaterial({
          color: 0x56c2ff,
          wireframe: true,
          transparent: true,
          opacity: 0.55,
        });
        const ww = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          wireframe: true,
          transparent: true,
          opacity: 0.25,
        });
        const sc = new THREE.MeshBasicMaterial({
          color: 0x0b1f36,
          transparent: true,
          opacity: 0.72,
        });

        if (type === "cubesat") {
          const ch = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.92, 0.92),
            sc,
          );
          const fr = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(0.94, 0.94, 0.94)),
            new THREE.LineBasicMaterial({ color: 0x7ad4ff }),
          );
          const wg = new THREE.BoxGeometry(1.18, 0.03, 0.52);
          const wL = new THREE.LineSegments(
            new THREE.EdgesGeometry(wg),
            new THREE.LineBasicMaterial({ color: 0x56c2ff }),
          );
          wL.position.x = -1.12;
          const fL = new THREE.Mesh(
            wg,
            new THREE.MeshBasicMaterial({
              color: 0x56c2ff,
              transparent: true,
              opacity: 0.14,
            }),
          );
          fL.position.x = -1.12;
          const wR = wL.clone();
          wR.position.x = 1.12;
          const fR = fL.clone();
          fR.position.x = 1.12;
          const ant = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0.47, 0),
              new THREE.Vector3(0, 1.25, 0),
            ]),
            new THREE.LineBasicMaterial({ color: 0xffffff }),
          );
          const tip = new THREE.Mesh(
            new THREE.SphereGeometry(0.055, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0x7ad4ff }),
          );
          tip.position.y = 1.25;
          nodes.push(tip);
          const orb = makeRing(1.85, 0x56c2ff, 0.28);
          orb.rotation.set(0.45, 0.2, 0.3);
          secRing = orb;
          modelGroup.add(
            ch,
            fr,
            new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), sw),
            wL,
            fL,
            wR,
            fR,
            ant,
            tip,
            orb,
          );
        } else if (type === "radar") {
          const dp = [];
          for (let i = 0; i <= 14; i++) {
            const r = (i / 14) * 1.15;
            dp.push(new THREE.Vector2(r, r * r * 0.42 - 0.35));
          }
          const fn = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.09, 0),
            new THREE.MeshBasicMaterial({ color: 0xffffff }),
          );
          fn.position.y = 0.65;
          nodes.push(fn);
          const br = makeRing(1.38, 0xffffff, 0.2);
          br.position.y = -0.55;
          const w1 = makeRing(0.55, 0x7ad4ff, 0.55);
          w1.position.y = 0.95;
          const w2 = makeRing(0.95, 0x56c2ff, 0.32);
          w2.position.y = 1.25;
          secRing = w2;
          modelGroup.add(
            new THREE.Mesh(new THREE.LatheGeometry(dp, 28), sw),
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, -0.35, 0),
                new THREE.Vector3(0, 0.65, 0),
              ]),
              new THREE.LineBasicMaterial({ color: 0xffffff }),
            ),
            fn,
            br,
            w1,
            w2,
          );
        } else if (type === "prism") {
          const rA = makeRing(1.58, 0x56c2ff, 0.48);
          rA.rotation.set(0.75, 0.3, 0);
          secRing = rA;
          const rB = makeRing(1.75, 0xffffff, 0.22);
          rB.rotation.set(-0.6, 0.5, 0.4);
          const b = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xffffff }),
          );
          b.position.set(1.58, 0, 0);
          rA.add(b);
          nodes.push(b);
          modelGroup.add(
            new THREE.LineSegments(
              new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.15, 0)),
              new THREE.LineBasicMaterial({ color: 0x7ad4ff }),
            ),
            new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 0), sw),
            rA,
            rB,
          );
        } else if (type === "rift") {
          const rW = new THREE.MeshBasicMaterial({
            color: 0xf87171,
            wireframe: true,
            transparent: true,
            opacity: 0.55,
          });
          const or = makeRing(1.65, 0x56c2ff, 0.45);
          or.rotation.set(0.65, 0.2, 0);
          secRing = or;
          modelGroup.add(
            new THREE.Mesh(new THREE.TorusKnotGeometry(0.74, 0.2, 96, 14), rW),
            or,
          );
        } else {
          const r1 = makeRing(1.54, 0x7ad4ff, 0.5);
          r1.rotation.set(0.55, 0.18, 0.25);
          secRing = r1;
          const r2 = makeRing(1.82, 0xffffff, 0.2);
          r2.rotation.set(-0.62, -0.35, 0.4);
          const d = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 14, 14),
            new THREE.MeshBasicMaterial({ color: 0xffffff }),
          );
          d.position.set(1.54, 0, 0);
          r1.add(d);
          nodes.push(d);
          modelGroup.add(
            new THREE.Mesh(new THREE.IcosahedronGeometry(1.06, 1), sw),
            new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 1), sc),
            new THREE.Mesh(new THREE.IcosahedronGeometry(0.78, 0), ww),
            r1,
            r2,
          );
        }
        root.add(modelGroup);
        camZ = 8.4;
        trx = 0.24;
        tryY = 0.35;
        root.rotation.set(trx, tryY, 0);
      }

      function resize() {
        const r = dossierVisual.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) return;
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
      }
      function animate(now) {
        rafId = requestAnimationFrame(animate);
        if (activeVisualMode !== "holo") return;
        camZ += (targetCamZ - camZ) * 0.085;
        camera.position.z = camZ;
        if (!drag) {
          vx *= 0.92;
          vy *= 0.92;
          tryY += 0.0055 + vy;
          trx = Math.max(-1.1, Math.min(1.1, trx + vx));
        }
        root.rotation.y += (tryY - root.rotation.y) * 0.12;
        root.rotation.x += (trx - root.rotation.x) * 0.12;
        if (secRing) secRing.rotation.y += 0.012;
        const s = 1 + 0.18 * Math.sin(now * 0.005);
        for (const n of nodes) n.scale.setScalar(s);
        renderer.render(scene, camera);
      }
      window.addEventListener("resize", () => {
        if (dossierOpen) resize();
      });
      return {
        setModel: buildModel,
        resize,
        start() {
          resize();
          if (!rafId) rafId = requestAnimationFrame(animate);
        },
        stop() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        },
      };
    } catch {
      return noop;
    }
  })();

  function setVisualMode(mode) {
    activeVisualMode = mode === "holo" ? "holo" : "poster";
    visualModeBtns.forEach((b) =>
      b.classList.toggle("active", b.dataset.vmode === activeVisualMode),
    );
    dossierPosterStage.classList.toggle(
      "is-hidden",
      activeVisualMode !== "poster",
    );
    dossierHoloStage.classList.toggle("is-hidden", activeVisualMode !== "holo");
    dossierVisual.classList.toggle("is-holo-mode", activeVisualMode === "holo");
    if (activeVisualMode === "holo")
      requestAnimationFrame(() => holoEngine.start());
    else holoEngine.stop();
  }
  function setBriefTab(key) {
    briefTabBtns.forEach((b) =>
      b.classList.toggle("active", b.dataset.btab === key),
    );
    briefPanels.forEach((p) =>
      p.classList.toggle("active", p.dataset.bpanel === key),
    );
  }
  visualModeBtns.forEach((b) =>
    b.addEventListener("click", () => setVisualMode(b.dataset.vmode)),
  );
  briefTabBtns.forEach((b) =>
    b.addEventListener("click", () => setBriefTab(b.dataset.btab)),
  );

  function computeCountdown(iso) {
    const diff = Math.max(0, new Date(iso).getTime() - Date.now());
    return {
      days: String(Math.floor(diff / 86400000)).padStart(2, "0"),
      hours: String(Math.floor((diff % 86400000) / 3600000)).padStart(2, "0"),
      mins: String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0"),
      secs: String(Math.floor((diff % 60000) / 1000)).padStart(2, "0"),
    };
  }
  function updateAllCountdowns() {
    const up = upcomingList[activeUpcomingIndex] || EVENTS[0],
      sp = computeCountdown(up.isoDate);
    document.getElementById("spotDays").textContent = sp.days;
    document.getElementById("spotHours").textContent = sp.hours;
    document.getElementById("spotMins").textContent = sp.mins;
    document.getElementById("spotSecs").textContent = sp.secs;
    if (activeDossierEvent && activeDossierEvent.status === "upcoming") {
      const dr = computeCountdown(activeDossierEvent.isoDate);
      document.getElementById("cdDays").textContent = dr.days;
      document.getElementById("cdHours").textContent = dr.hours;
      document.getElementById("cdMins").textContent = dr.mins;
      document.getElementById("cdSecs").textContent = dr.secs;
    }
  }

  function downloadEventIcs(ev) {
    const start = new Date(ev.isoDate),
      end = new Date(start.getTime() + (ev.durationHours || 3) * 3600000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//NEXUS MUJ//Mission Log//EN",
      "BEGIN:VEVENT",
      `UID:${ev.code}@nexusmuj.in`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${ev.title} (${ev.code}) - NEXUS MUJ`,
      `LOCATION:${ev.venue}, Manipal University Jaipur`,
      `DESCRIPTION:${ev.summary.replace(/\n/g, " ")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" }),
      url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ev.code.toLowerCase()}-${ev.shortName.toLowerCase().replace(/\s+/g, "-")}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function setElText(id, val) {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.textContent = val;
  }

  function populateDossier(ev) {
    activeDossierEvent = ev;
    const badge = document.getElementById("dossierBadge");
    if (badge) {
      badge.textContent =
        ev.status === "past" ? "PAST ARCHIVE" : "UPCOMING · LIVE";
      badge.classList.toggle("past", ev.status === "past");
    }
    setElText(
      "dossierOrbitalStatus",
      ev.status === "upcoming" ? "ACTIVE LOCK" : "ARCHIVE LOG",
    );
    setElText("dossierHudCoords", ev.coords || "26.8432° N, 75.5649° E");

    if (dossierPosterMount)
      dossierPosterMount.innerHTML = getEventPosterMarkup(ev, "");
    if (dossierPosterCard)
      dossierPosterCard.style.transform =
        "rotateX(0deg) rotateY(0deg) scale(1)";
    holoEngine.setModel(ev.modelType || "geodesic");

    setElText("dossierSummary", ev.summary || "");
    setElText("dossierDateLabel", `T-MINUS · ${(ev.date || "").toUpperCase()}`);
    setElText("dossierPrize", ev.prizePool || "TBD");
    setElText("dossierFormat", ev.format || "Mission");
    setElText("dossierVenue", ev.venue || "MUJ Campus");
    setElText("dossierSquad", ev.teamSize || "Open");
    setElText("dossierNotes", ev.notes || "");
    setElText(
      "dossierEligibility",
      ev.eligibility || "Open to All MUJ Students",
    );
    setElText("dossierContact", ev.contact || "events@nexusmuj.in");

    const objsEl = document.getElementById("dossierObjectives");
    if (objsEl)
      objsEl.innerHTML = (ev.objectives || [])
        .map((i) => `<li>${i}</li>`)
        .join("");

    const tlEl = document.getElementById("dossierTimeline");
    if (tlEl)
      tlEl.innerHTML = (ev.timeline || [])
        .map(
          (s) =>
            `<div class="timeline-step"><div class="timeline-phase">${s.phase}</div><h4>${s.title}</h4><p>${s.desc}</p></div>`,
        )
        .join("");

    const rulesEl = document.getElementById("dossierRules");
    if (rulesEl)
      rulesEl.innerHTML = (ev.rules || []).map((r) => `<li>${r}</li>`).join("");

    const cdWrap = document.getElementById("dossierCountdownWrap");
    if (cdWrap)
      cdWrap.style.display = ev.status === "upcoming" ? "block" : "none";

    const regBtn = document.getElementById("dossierRegister");
    if (regBtn) {
      if (ev.status === "upcoming" && ev.registerUrl) {
        regBtn.href = ev.registerUrl;
        regBtn.style.display = "inline-flex";
      } else regBtn.style.display = "none";
    }

    if (dossierScanline) {
      dossierScanline.classList.remove("is-sweeping");
      void dossierScanline.offsetWidth;
      dossierScanline.classList.add("is-sweeping");
    }

    scrambleReveal(
      document.getElementById("dossierCode"),
      `${ev.code} · ${(ev.date || "").toUpperCase()}`,
      360,
    );
    scrambleReveal(document.getElementById("dossierTitle"), ev.title, 460);
    setBriefTab("overview");
    setVisualMode("poster");
    updateAllCountdowns();
  }

  window.openDossier = function openDossier(ev) {
    if (!ev || !dossierBackdrop) return;
    dossierOpen = true;
    populateDossier(ev);
    dossierBackdrop.classList.add("open");
    dossierBackdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  function stepDossier(delta) {
    if (!activeDossierEvent) return;
    const idx = EVENTS.findIndex((i) => i.code === activeDossierEvent.code);
    if (idx !== -1)
      populateDossier(EVENTS[(idx + delta + EVENTS.length) % EVENTS.length]);
  }

  window.closeDossier = function closeDossier() {
    dossierOpen = false;
    activeDossierEvent = null;
    if (dossierBackdrop) {
      dossierBackdrop.classList.remove("open");
      dossierBackdrop.setAttribute("aria-hidden", "true");
    }
    document.body.style.overflow = "";
    holoEngine.stop();
  };

  document
    .getElementById("dossierPrevBtn")
    .addEventListener("click", () => stepDossier(-1));
  document
    .getElementById("dossierNextBtn")
    .addEventListener("click", () => stepDossier(1));
  document
    .getElementById("dossierClose")
    .addEventListener("click", window.closeDossier);
  dossierBackdrop.addEventListener("click", (e) => {
    if (e.target === dossierBackdrop) window.closeDossier();
  });
  document.getElementById("dossierIcsBtn").addEventListener("click", () => {
    if (activeDossierEvent) downloadEventIcs(activeDossierEvent);
  });

  const copyBtn = document.getElementById("dossierCopyBtn");
  copyBtn.addEventListener("click", () => {
    if (!activeDossierEvent) return;
    const url = `${window.location.origin}${window.location.pathname}?mission=${activeDossierEvent.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    const orig = copyBtn.textContent;
    copyBtn.textContent = "Copied ✓";
    setTimeout(() => {
      copyBtn.textContent = orig;
    }, 1600);
  });

  window.addEventListener("keydown", (e) => {
    if (!dossierOpen) return;
    if (e.key === "Escape") window.closeDossier();
    if (e.key === "ArrowRight") stepDossier(1);
    if (e.key === "ArrowLeft") stepDossier(-1);
  });

  const hashMatch = window.location.search.match(/[?&]mission=(EVT-\d+)/i);
  if (hashMatch) {
    const target = EVENTS.find(
      (i) => i.code.toUpperCase() === hashMatch[1].toUpperCase(),
    );
    if (target) setTimeout(() => window.openDossier(target), 400);
  }

  // ---- 10. In-Page Registration Modal Controller ----
  (function initInPageRegistration() {
    const regBackdrop = document.getElementById("regBackdrop");
    const regForm = document.getElementById("regForm");
    const regSuccess = document.getElementById("regSuccess");
    const regEventBadge = document.getElementById("regEventBadge");
    const regHeading = document.getElementById("regHeading");
    const regPassId = document.getElementById("regPassId");
    const regPassMeta = document.getElementById("regPassMeta");
    let currentRegTarget = { code: "NEXUS", title: "NEXUS Club Membership" };

    function openRegistration(ev) {
      currentRegTarget = ev || {
        code: "NEXUS",
        title: "NEXUS Club Membership",
      };
      regEventBadge.textContent = `${currentRegTarget.code} · IN-PAGE REGISTRATION`;
      regHeading.innerHTML = `${currentRegTarget.title} <em>entry.</em>`;
      regForm.reset();
      regForm.style.display = "flex";
      regSuccess.classList.remove("is-visible");
      regBackdrop.classList.add("open");
      regBackdrop.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    function closeRegistration() {
      regBackdrop.classList.remove("open");
      regBackdrop.setAttribute("aria-hidden", "true");
      if (!dossierOpen) document.body.style.overflow = "";
    }

    const spotRegBtn = document.getElementById("spotRegister");
    if (spotRegBtn)
      spotRegBtn.addEventListener("click", (e) => {
        e.preventDefault();
        openRegistration(upcomingList[activeUpcomingIndex] || EVENTS[0]);
      });

    const dossierRegBtn = document.getElementById("dossierRegister");
    if (dossierRegBtn)
      dossierRegBtn.addEventListener("click", (e) => {
        e.preventDefault();
        openRegistration(activeDossierEvent || EVENTS[0]);
      });

    regForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(regForm).entries());
      const rand = Math.floor(1000 + Math.random() * 9000);
      const passId = `NX-${currentRegTarget.code.replace(/[^A-Z0-9]/g, "")}-${rand}`;
      const saved = JSON.parse(
        localStorage.getItem("nexus_registrations") || "[]",
      );
      saved.push({
        passId,
        event: currentRegTarget.title,
        ...data,
        submittedAt: new Date().toISOString(),
      });
      localStorage.setItem("nexus_registrations", JSON.stringify(saved));
      regPassId.textContent = passId;
      regPassMeta.innerHTML = `${data.name} (${data.regNo})<br>${data.email} · +91 ${data.phone}<br>${data.branch}${data.team ? " · Squad: " + data.team : ""}`;
      regForm.style.display = "none";
      regSuccess.classList.add("is-visible");
    });

    document
      .getElementById("regClose")
      .addEventListener("click", closeRegistration);
    document
      .getElementById("regDoneBtn")
      .addEventListener("click", closeRegistration);
    regBackdrop.addEventListener("click", (e) => {
      if (e.target === regBackdrop) closeRegistration();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && regBackdrop.classList.contains("open"))
        closeRegistration();
    });
  })();

  if (upcomingList.length) renderUpcomingSpotlight(true);
  else document.getElementById("upcoming-events").style.display = "none";
  setInterval(updateAllCountdowns, 1000);
}
