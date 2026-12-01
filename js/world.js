/*
 * The 3D world behind the portfolio.
 * Scroll moves the camera along a curved path through space:
 *   hero → glowing AI core with orbit rings
 *   middle → a data network with pulses travelling along its links
 *   all the way → floating wireframe shapes, starfield and a neon grid floor
 * The pointer tilts the camera slightly. Exact scroll drives the page;
 * a smoothed copy drives the camera so the flight glides.
 * Falls back to a CSS background when WebGL is unavailable, and renders a
 * still frame (no animation loop) when the visitor prefers reduced motion.
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.getElementById('world');
const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

if (!canvas || !hasWebGL()) {
  root.classList.add('no-webgl');
} else {
  try {
    start();
  } catch (err) {
    console.warn('3D world disabled:', err);
    root.classList.add('no-webgl');
  }
}

function radialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function start() {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060f, 0.011);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);

  const CYAN = new THREE.Color('#22d3ee');
  const VIOLET = new THREE.Color('#8b5cf6');
  const PINK = new THREE.Color('#f472b6');
  const WHITE = new THREE.Color('#e7e9f5');
  const accents = [CYAN, VIOLET, PINK];
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const dot = radialTexture([[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]);

  const DEPTH = 300; // length of the journey along -z

  /* ── Starfield ── */
  const STARS = small ? 1500 : 3400;
  const sp = new Float32Array(STARS * 3);
  const sc = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    sp[i * 3] = (Math.random() - 0.5) * 280;
    sp[i * 3 + 1] = (Math.random() - 0.5) * 180;
    sp[i * 3 + 2] = 70 - Math.random() * (DEPTH + 120);
    const col = Math.random() < 0.62 ? WHITE : accents[(Math.random() * 3) | 0];
    sc.set([col.r, col.g, col.b], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.75, map: dot, vertexColors: true, opacity: 0.9, ...additive }));
  scene.add(stars);

  /* ── The core (hero) ── */
  const core = new THREE.Group();
  scene.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture([[0, 'rgba(139,92,246,.6)'], [0.35, 'rgba(34,211,238,.18)'], [1, 'rgba(0,0,0,0)']]),
    ...additive,
  }));
  halo.scale.set(36, 36, 1);
  const shellGeo = new THREE.IcosahedronGeometry(6, 1);
  const shell = new THREE.Mesh(shellGeo, new THREE.MeshBasicMaterial({ color: VIOLET, wireframe: true, opacity: 0.55, ...additive }));
  // Vertex markers as tiny instanced spheres (round on every GPU, unlike large point sprites)
  const seen = new Set();
  const verts = [];
  const pos = shellGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(2)},${pos.getY(i).toFixed(2)},${pos.getZ(i).toFixed(2)}`;
    if (!seen.has(key)) { seen.add(key); verts.push(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i))); }
  }
  const shellPts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf5d0fe, ...additive }), verts.length);
  const m4 = new THREE.Matrix4();
  verts.forEach((v, i) => shellPts.setMatrixAt(i, m4.makeTranslation(v.x, v.y, v.z)));
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(3.3, 0), new THREE.MeshBasicMaterial({ color: CYAN, wireframe: true, opacity: 0.95, ...additive }));
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 0.18, ...additive }));
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(10, 0.05, 8, 200), new THREE.MeshBasicMaterial({ color: CYAN, opacity: 0.65, ...additive }));
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(12.6, 0.035, 8, 200), new THREE.MeshBasicMaterial({ color: PINK, opacity: 0.5, ...additive }));
  const ringAHolder = new THREE.Group(); ringAHolder.rotation.set(Math.PI / 2.3, 0, 0.2); ringAHolder.add(ringA);
  const ringBHolder = new THREE.Group(); ringBHolder.rotation.set(Math.PI / 1.75, 0.45, 0); ringBHolder.add(ringB);
  core.add(halo, shell, shellPts, inner, heart, ringAHolder, ringBHolder);

  const moons = accents.map((color, i) => {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color, ...additive }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, opacity: 0.9, ...additive }));
    glow.scale.set(2.4, 2.4, 1);
    mesh.add(glow);
    core.add(mesh);
    return { mesh, r: 10 + i * 1.3, speed: 0.32 + i * 0.13, phase: i * 2.1, tilt: 0.35 + i * 0.35 };
  });

  /* ── Data network along the journey ── */
  const NODES = small ? 70 : 140;
  const nodes = [];
  for (let i = 0; i < NODES; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 12 + Math.random() * 34;
    nodes.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.62, -24 - Math.random() * (DEPTH - 20)));
  }
  const edgeKeys = new Set();
  const edges = [];
  nodes.forEach((n, i) => {
    nodes
      .map((m, j) => [j, n.distanceToSquared(m)])
      .filter(([j]) => j !== i)
      .sort((x, y) => x[1] - y[1])
      .slice(0, 2)
      .forEach(([j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!edgeKeys.has(key)) { edgeKeys.add(key); edges.push([i, j]); }
      });
  });
  const lp = new Float32Array(edges.length * 6);
  edges.forEach(([i, j], k) => lp.set([nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z], k * 6));
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: VIOLET, opacity: 0.3, ...additive });
  scene.add(new THREE.LineSegments(lineGeo, lineMat));

  const np = new Float32Array(NODES * 3);
  nodes.forEach((n, i) => np.set([n.x, n.y, n.z], i * 3));
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.BufferAttribute(np, 3));
  scene.add(new THREE.Points(nodeGeo, new THREE.PointsMaterial({ size: 1.5, map: dot, color: CYAN, opacity: 0.9, ...additive })));

  const PULSES = small ? 50 : 110;
  const pulses = Array.from({ length: PULSES }, () => ({ e: (Math.random() * edges.length) | 0, t: Math.random(), v: 0.18 + Math.random() * 0.4 }));
  const pp = new Float32Array(PULSES * 3);
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pulseMat = new THREE.PointsMaterial({ size: 1.25, map: dot, color: PINK, ...additive });
  scene.add(new THREE.Points(pulseGeo, pulseMat));

  /* ── Floating wireframe shapes ── */
  const geos = [
    new THREE.TorusKnotGeometry(2.1, 0.5, 56, 6),
    new THREE.OctahedronGeometry(2.6, 0),
    new THREE.TorusGeometry(2.4, 0.6, 6, 22),
    new THREE.DodecahedronGeometry(2.4, 0),
    new THREE.BoxGeometry(3, 3, 3),
    new THREE.TetrahedronGeometry(2.8, 0),
  ];
  const SHAPES = small ? 10 : 20;
  const shapes = [];
  for (let i = 0; i < SHAPES; i++) {
    const m = new THREE.Mesh(geos[i % geos.length], new THREE.MeshBasicMaterial({ color: accents[i % 3], wireframe: true, opacity: 0.38, ...additive }));
    const side = i < 4 ? 1 : i % 2 ? 1 : -1; // first shapes stay right of the hero text
    m.position.set(side * (22 + Math.random() * 20), (Math.random() - 0.5) * 26, -18 - (i / SHAPES) * (DEPTH - 20) - Math.random() * 6);
    m.userData = { spin: new THREE.Vector3(Math.random() * 0.4, Math.random() * 0.4, Math.random() * 0.2), phase: Math.random() * Math.PI * 2, y: m.position.y };
    shapes.push(m);
    scene.add(m);
  }

  /* ── Neon grid floor ── */
  const grid = new THREE.GridHelper(700, 140, 0x8b5cf6, 0x1e1b4b);
  grid.position.set(0, -22, -DEPTH / 2);
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  grid.material.depthWrite = false;
  scene.add(grid);

  /* ── Camera path (separate endpoints for phones) ── */
  let path;
  let coreDim = 1;
  const coreMats = [];
  core.traverse((o) => { if (o.material && !coreMats.includes(o.material)) { o.material.userData.base = o.material.opacity; coreMats.push(o.material); } });
  const coreHome = new THREE.Vector3();
  function buildPath(phone) {
    const sway = phone ? 3 : 7;
    const pts = [];
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2.2) * sway, Math.cos(t * Math.PI * 1.6) * 2.4 - t * 3, (phone ? 40 : 32) - t * DEPTH));
    }
    path = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  }

  function layout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const phone = w < 768;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = phone ? 68 : 58;
    camera.updateProjectionMatrix();
    buildPath(phone);
    coreHome.set(phone ? 7 : 12, phone ? 13 : 0.5, -4);
    core.position.copy(coreHome);
    core.scale.setScalar(phone ? 0.62 : 1);
    coreDim = phone ? 0.4 : 1;
  }
  layout();
  window.addEventListener('resize', layout);

  /* ── Input ── */
  let scrollP = 0, smoothP = 0, mx = 0, my = 0, smx = 0, smy = 0;
  function readScroll() {
    const max = root.scrollHeight - window.innerHeight;
    scrollP = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  window.addEventListener('scroll', () => { readScroll(); if (!running) still(); }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  readScroll();
  smoothP = scrollP;

  /* ── Frame update ── */
  const look = new THREE.Vector3();
  const col = new THREE.Color();
  function update(t, k, dt = 0) {
    smoothP += (scrollP - smoothP) * k;
    smx += (mx - smx) * k;
    smy += (my - smy) * k;

    const p = Math.min(0.999, smoothP);
    path.getPointAt(p, camera.position);
    path.getPointAt(Math.min(1, p + 0.04), look);
    camera.position.x += smx * 2.2;
    camera.position.y -= smy * 1.4;
    look.x += smx * 4;
    look.y -= smy * 2.5;
    camera.lookAt(look);

    shell.rotation.set(t * 0.05, t * 0.12, 0);
    shellPts.rotation.copy(shell.rotation);
    inner.rotation.set(t * 0.1, -t * 0.3, t * 0.15);
    const beat = 1 + Math.sin(t * 1.7) * 0.05;
    inner.scale.setScalar(beat);
    heart.scale.setScalar(1 + Math.sin(t * 1.7 + 0.6) * 0.12);
    // Fade the core out as the camera flies past it, so its rings never fill the screen
    const fade = Math.min(1, Math.max(0, (camera.position.z - core.position.z - 14) / 16)) * coreDim;
    core.visible = fade > 0.01;
    coreMats.forEach((m) => { m.opacity = m.userData.base * fade; });
    halo.material.opacity = (0.75 + Math.sin(t * 1.7) * 0.2) * fade;
    ringA.rotation.z = t * 0.22;
    ringB.rotation.z = -t * 0.15;
    core.position.y = coreHome.y + Math.sin(t * 0.6) * 0.5;
    moons.forEach((m) => {
      const a = t * m.speed + m.phase;
      m.mesh.position.set(Math.cos(a) * m.r, Math.sin(a) * m.r * Math.sin(m.tilt), Math.sin(a) * m.r * Math.cos(m.tilt));
      m.mesh.rotation.set(t, t * 0.7, 0);
    });

    // Colour drifts cyan → violet → pink across the journey
    if (p < 0.5) col.copy(CYAN).lerp(VIOLET, p * 2); else col.copy(VIOLET).lerp(PINK, (p - 0.5) * 2);
    lineMat.color.copy(col);

    for (let i = 0; i < PULSES; i++) {
      const pu = pulses[i];
      pu.t += pu.v * dt * 0.6;
      if (pu.t > 1) { pu.t = 0; pu.e = (Math.random() * edges.length) | 0; }
      const [a, b] = edges[pu.e];
      const A = nodes[a], B = nodes[b];
      pp[i * 3] = A.x + (B.x - A.x) * pu.t;
      pp[i * 3 + 1] = A.y + (B.y - A.y) * pu.t;
      pp[i * 3 + 2] = A.z + (B.z - A.z) * pu.t;
    }
    pulseGeo.attributes.position.needsUpdate = true;

    shapes.forEach((m) => {
      const s = m.userData.spin;
      m.rotation.set(t * s.x, t * s.y, t * s.z);
      m.position.y = m.userData.y + Math.sin(t * 0.5 + m.userData.phase) * 1.2;
      // fade out as the camera approaches so shapes never sit on top of text
      const d = camera.position.distanceTo(m.position);
      m.material.opacity = 0.26 * Math.min(1, Math.max(0, (d - 14) / 26));
    });
    stars.rotation.z = t * 0.004;
  }

  /* ── Loop control ── */
  const clock = new THREE.Clock();
  let running = false;
  let raf = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    update(clock.elapsedTime, 1 - Math.pow(0.002, dt), dt); // frame-rate independent smoothing
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function still() {
    update(4, 1); // jump straight to the exact scroll position, fixed pose
    renderer.render(scene, camera);
  }
  function play() {
    if (running || reduceMotion.matches || document.hidden) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  reduceMotion.addEventListener?.('change', () => (reduceMotion.matches ? (stop(), still()) : play()));
  window.addEventListener('resize', () => { if (!running) still(); });

  still();
  play();
  requestAnimationFrame(() => root.classList.add('webgl-ready'));
}
