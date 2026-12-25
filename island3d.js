import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Shows a 3D island inside a box on the page.
// camPos: higher 2nd number = looks down more, smaller 3rd number = bigger island
// shift:  push the island to the right (0 = centre, 0.3 = far right)
// screens: play real videos on 3D screens. Key = material name in Blender, value = video file.
function videoScreens(root, screens) {
  const videos = [];
  root.traverse((m) => {
    if (!m.isMesh || !screens[m.material.name]) return;
    const v = document.createElement('video');
    v.src = screens[m.material.name];
    v.muted = true; v.loop = true; v.playsInline = true;
    const tex = new THREE.VideoTexture(v);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;                              // same as the picture Blender put there
    v.addEventListener('loadedmetadata', () => {    // crop so the video fills the 16:9 screen
      const r = (v.videoWidth / v.videoHeight) / (16 / 9);
      if (r > 1) { tex.repeat.set(1 / r, 1); tex.offset.set((1 - 1 / r) / 2, 0); }
      else       { tex.repeat.set(1, r);     tex.offset.set(0, (1 - r) / 2); }
    });
    m.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });   // glows like a real screen
    videos.push(v);
  });
  return videos;
}

function mountIsland(hostId, o) {
  const host = document.getElementById(hostId);
  if (!host) return;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, o.far || 100);   // far: how far the camera can see
  const camPos = new THREE.Vector3(...o.camPos);
  const lookAt = new THREE.Vector3(...o.lookAt);

  scene.add(new THREE.HemisphereLight(o.sky, o.ground, 1.6));
  const sun = new THREE.DirectionalLight(o.sun, o.sunPower);
  sun.position.set(4, 8, 5);
  scene.add(sun);

  const pivot = new THREE.Group();
  scene.add(pivot);

  // fog: far things fade into the sky colour (near things stay sharp)
  if (o.fog) scene.fog = new THREE.Fog(o.fog[0], o.fog[1], o.fog[2]);
  // backdrop: a far-away world behind the island (it does not sway with the island)
  let backMixer = null;
  if (o.backdrop) new GLTFLoader().load(o.backdrop, (g) => {
    scene.add(g.scene);
    if (g.animations.length) {   // backdrop can move too (lights, birds, coins...)
      backMixer = new THREE.AnimationMixer(g.scene);
      g.animations.forEach((clip) => backMixer.clipAction(clip).play());
    }
  });
  // skies: a sky colour + fog colour for each stop; it blends while the camera slides
  // each entry: [top colour, bottom colour, fog colour]
  const skyCols = o.skies ? o.skies.map((s) => s.map((c) => new THREE.Color(c))) : null;
  let skyCtx = null, skyTex = null;
  function paintSky(f) {
    const i = Math.max(0, Math.min(skyCols.length - 1, f));
    const a = Math.floor(i), b = Math.min(a + 1, skyCols.length - 1), u = i - a;
    const mix = (j) => skyCols[a][j].clone().lerp(skyCols[b][j], u);
    const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#' + mix(0).getHexString());
    grad.addColorStop(1, '#' + mix(1).getHexString());
    skyCtx.fillStyle = grad;
    skyCtx.fillRect(0, 0, 2, 256);
    skyTex.needsUpdate = true;
    scene.fog.color.copy(mix(2));
  }
  if (skyCols) {
    const c = document.createElement('canvas'); c.width = 2; c.height = 256;
    skyCtx = c.getContext('2d');
    skyTex = new THREE.CanvasTexture(c);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = skyTex;
    scene.fog = new THREE.Fog(0xffffff, o.skyFog[0], o.skyFog[1]);
    paintSky(0);
  }
  // sparkles: soft glowing lights floating up slowly
  let sparkles = null;
  if (o.sparkles) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.3, 'rgba(255,255,255,0.6)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 64, 64);
    const n = o.sparkles.count, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 16 - 5;
      pos[i * 3 + 2] = -Math.random() * 36 + 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sparkles = new THREE.Points(geo, new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(c), color: o.sparkles.color, size: o.sparkles.size || 0.35,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));
    scene.add(sparkles);
  }

  let mixer = null;
  let videos = [];          // videos on the 3D screens (My Edits page)
  const pops = [];          // things that grow when a tab is clicked (Education page)
  let activeTab = null;
  if (o.tabPops) {
    document.querySelectorAll('.tab[data-tab]').forEach((btn) => {
      if (btn.classList.contains('active')) activeTab = btn.dataset.tab;
      btn.addEventListener('click', () => { activeTab = btn.dataset.tab; });
    });
  }
  new GLTFLoader().load(o.model, (gltf) => {
    pivot.add(gltf.scene);
    // play every animation inside the file
    mixer = new THREE.AnimationMixer(gltf.scene);
    gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
    if (o.tabPops) {
      for (const [tab, name] of Object.entries(o.tabPops)) {
        const obj = gltf.scene.getObjectByName(name);
        if (!obj) continue;
        obj.userData.size = 0.001;
        obj.scale.setScalar(0.001);
        obj.visible = false;
        pops.push({ tab, obj });
      }
    }
    if (o.screens) {
      videos = videoScreens(gltf.scene, o.screens);
      if (visible) videos.forEach((v) => v.play().catch(() => {}));
    }
    if (o.stops) {   // move each world further apart (each one keeps its own animation)
      gltf.scene.children
        .filter((c) => c.name.startsWith('Proj'))
        .sort((a, b) => a.position.x - b.position.x)
        .forEach((p, k) => {
          const g = new THREE.Group();
          g.position.x = k * SPREAD - p.position.x;
          gltf.scene.add(g);
          g.add(p);
        });
    }
  });

  // gentle mouse follow
  let mx = 0, my = 0;
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
  });

  // stops: several worlds in one file (Projects page). They are spread far apart,
  // so only one is on screen, and the camera slides to the next one.
  const SPREAD = o.spread || 32;         // distance between worlds on the website
  let focusX = 0, targetX = 0, small = false;
  if (o.stops) {
    document.addEventListener('project-change', (e) => { targetX = e.detail * SPREAD; });
  }
  function placeCamera() {
    camera.position.copy(camPos).multiplyScalar(small ? 1.7 : 1);
    camera.position.x += focusX;
    camera.lookAt(lookAt.x + focusX, lookAt.y, lookAt.z);
  }

  // fit the camera to the canvas: big + shifted right on computers, centred on phones
  const canvas = renderer.domElement;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    small = w < 700;
    placeCamera();
    if (small) camera.clearViewOffset();
    else camera.setViewOffset(w, h, -w * o.shift, 0, w, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  // only animate when this island is on screen (saves battery)
  let visible = true;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    videos.forEach((v) => (visible ? v.play().catch(() => {}) : v.pause()));   // stop videos on other pages
  }).observe(host);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);   // no big jumps after a slow frame
    if (!visible || document.hidden) return;
    const t = clock.elapsedTime;
    if (mixer) mixer.update(dt);
    if (backMixer) backMixer.update(dt);
    if (sparkles) {   // drift up, start again at the bottom
      const p = sparkles.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) + dt * (0.25 + (i % 5) * 0.08);
        if (y > 11) y = -5;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.1);
      }
      p.needsUpdate = true;
    }
    for (const p of pops) {   // grow the pop for the open tab, shrink the others
      const target = p.tab === activeTab ? 1 : 0.001;
      p.obj.userData.size += (target - p.obj.userData.size) * (1 - Math.exp(-dt * 8));
      p.obj.scale.setScalar(p.obj.userData.size);
      p.obj.visible = p.obj.userData.size > 0.01;
    }
    if (o.stops && Math.abs(targetX - focusX) > 0.001) {   // slide to the next world
      focusX += (targetX - focusX) * (1 - Math.exp(-dt * 3.5));
      if (Math.abs(targetX - focusX) < 0.002) focusX = targetX;
      placeCamera();
      if (skyCols) paintSky(focusX / SPREAD);   // sky + fog change with the world
    }
    if (!o.still) {
      pivot.rotation.y += ((Math.sin(t * 0.15) * o.sway + mx * 0.25) - pivot.rotation.y) * 0.05;
      pivot.rotation.x += (my * 0.08 - pivot.rotation.x) * 0.05;
      pivot.position.y = Math.sin(t * 0.8) * 0.08;   // floating bob
    }
    renderer.render(scene, camera);
  });
}

// First page: beach island in the sea (stays still, only the characters move)
mountIsland('beach-bg', {
  model: 'models/beach.glb',
  camPos: [0, 6.5, 10.5], lookAt: [0, 1.2, 0], shift: 0.22, sway: 0, still: true,
  sky: 0xffffff, ground: 0xb09070, sun: 0xfff4e0, sunPower: 2.6,
});

// Who am I page: sunset island with the house
mountIsland('island-bg', {
  model: 'models/island.glb',
  camPos: [0, 8.5, 11], lookAt: [0, 1.0, 0], shift: 0.24, sway: 0.35,
  backdrop: 'models/mountains.glb',
  fog: [0xf4b994, 25, 100],
  sparkles: { count: 120, color: 0xffd9a0, size: 0.35 },
  sky: 0xffe2c4, ground: 0x8a5a4a, sun: 0xffe0bd, sunPower: 2.4,
});

// Projects page: one mini world per project, the camera slides between them
mountIsland('projects-bg', {
  model: 'models/projects.glb',
  camPos: [0, 8.5, 13.5], lookAt: [0, 0.6, 0], shift: 0.22, sway: 0, still: true,
  stops: [0, 12, 24, 36, 48, 60], spread: 80,
  backdrop: 'models/projects_back.glb',
  skies: [
    [0x7f93c9, 0xe9cfd6, 0xc3cbe6],   // 1 Network Lab: city at dusk
    [0x7cc4ff, 0xe6f6ff, 0xcfe8ff],   // 2 CodeQuest: bright game world
    [0x0b1626, 0x1d3a4c, 0x16263a],   // 3 Cyber Security: dark digital city
    [0xffbf8f, 0xfff0de, 0xffe2c8],   // 4 Laptop Store: warm shopping street
    [0x8ccdf2, 0xeffaff, 0xdff1fb],   // 5 Cisco Network: hills + telecom towers
    [0x1d1530, 0x4a3866, 0x3b2d52],   // 6 Haunted House: spooky night
  ],
  skyFog: [22, 85],
  sky: 0xffffff, ground: 0x9a8a7a, sun: 0xffffff, sunPower: 2.4,
});

// My Edits page: drive-in cinema at night, my edits play on the two screens
mountIsland('edits-bg', {
  model: 'models/edits_cinema.glb',
  camPos: [0, 6.5, 10.5], lookAt: [0, 1.0, 0], shift: 0.22, sway: 0.25,
  screens: { ScreenRE: 'videos/resident-evil.mp4', ScreenPG: 'videos/pragmata.mp4' },
  backdrop: 'models/edits_back.glb',
  fog: [0x221f4a, 22, 85],
  sparkles: { count: 60, color: 0xffe9a8, size: 0.18 },
  sky: 0x8fa0ff, ground: 0x302040, sun: 0xc8d4ff, sunPower: 1.6,
});

// Education page: my school and APU joined by a bridge (morning)
mountIsland('edu-bg', {
  model: 'models/edu_journey.glb',
  camPos: [0, 7.6, 14.5], lookAt: [0, 0.4, 0], shift: 0.29, sway: 0.2,
  tabPops: { 'tab-cert': 'CertPop', 'tab-skills': 'SkillsPop' },
  backdrop: 'models/edu_back.glb',
  fog: [0xdcecf3, 25, 100],
  sky: 0xffffff, ground: 0xb5a58a, sun: 0xfff1dc, sunPower: 2.4,
});

// Contact page: golden evening by the sea, lighthouse + post office around the postcard
mountIsland('contact-bg', {
  model: 'models/contact.glb',
  camPos: [0, 4, 16], lookAt: [0, 1, 0], shift: 0, sway: 0, still: true, far: 300,
  fog: [0xf7b46a, 30, 140],
  sky: 0xffe2c4, ground: 0x6a4a3a, sun: 0xffd9a8, sunPower: 2.4,
});