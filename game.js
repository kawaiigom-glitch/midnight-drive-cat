// Midnight Drive with Cat — 3D Web Edition (Three.js + Web Audio API)
(() => {
  if (typeof THREE === "undefined") {
    alert("Three.js 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해주세요.");
    return;
  }

  const container = document.getElementById("game-container");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.05, 350);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // ==========================================
  // 1. Web Audio API 절차적 사운드 매니저
  // ==========================================
  let audioCtx = null;
  let currentBgm = "lofi_night";
  let bgmTimer = null;
  let bgmStep = 0;

  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      startBgmLoop();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function playTone(freq, dur, vol = 0.08, type = "sine") {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function playCatMeow() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.55);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.56);
  }

  function playCarHorn() {
    if (!audioCtx) return;
    [0, 0.16].forEach((offset) => {
      setTimeout(() => {
        playTone(340, 0.12, 0.05, "sawtooth");
        playTone(425, 0.12, 0.04, "sawtooth");
      }, offset * 1000);
    });
  }

  function startBgmLoop() {
    if (bgmTimer) clearInterval(bgmTimer);
    const chords = {
      lofi_night: [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [293.7, 349.2, 440.0, 523.3], [196.0, 246.9, 293.7, 349.2]],
      city_pop: [[349.2, 440.0, 523.3, 659.3], [329.6, 392.0, 493.9, 587.3], [293.7, 349.2, 440.0, 523.3], [261.6, 329.6, 392.0, 493.9]],
      rainy_jazz: [[293.7, 349.2, 440.0, 659.3], [196.0, 329.6, 440.0, 493.9], [261.6, 329.6, 493.9, 587.3], [220.0, 277.2, 392.0, 523.3]]
    };
    bgmTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== "running") return;
      const list = chords[currentBgm] || chords.lofi_night;
      const chord = list[Math.floor(bgmStep / 4) % list.length];
      const note = chord[bgmStep % 4];
      const wave = currentBgm === "city_pop" ? "triangle" : "sine";
      playTone(note, 0.55, 0.06, wave);
      if (bgmStep % 4 === 0) playTone(chord[0] * 0.5, 0.9, 0.07, "sine");
      bgmStep++;
    }, currentBgm === "city_pop" ? 260 : 420);
  }

  window.addEventListener("pointerdown", ensureAudio, { once: true });
  window.addEventListener("keydown", ensureAudio, { once: true });

  // ==========================================
  // 2. 조명 & 하늘/배경 테마
  // ==========================================
  const ambientLight = new THREE.AmbientLight(0x8899bb, 0.7);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xaabbff, 0.7);
  dirLight.position.set(15, 25, -15);
  scene.add(dirLight);

  let currentSky = "midnight";
  let currentEnv = "forest";

  const skyGroup = new THREE.Group();
  scene.add(skyGroup);

  function box(w, h, d, color, emissive = 0x000000) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.8 });
    return new THREE.Mesh(geo, mat);
  }

  const horizonBand = box(600, 38, 1, 0x1e284d, 0x101830);
  horizonBand.position.set(0, 14, -220);
  skyGroup.add(horizonBand);

  const midBand = box(600, 45, 1, 0x141c38, 0x0a1024);
  midBand.position.set(0, 52, -225);
  skyGroup.add(midBand);

  const celestial = new THREE.Mesh(
    new THREE.SphereGeometry(6, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff5cc })
  );
  celestial.position.set(35, 48, -170);
  skyGroup.add(celestial);

  const clouds = [];
  [[-60, 46, -180], [-20, 58, -195], [22, 52, -185], [65, 44, -175]].forEach(([x, y, z]) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    const c1 = box(20, 4, 5, 0xffffff, 0x333333);
    const c2 = box(12, 3.5, 4, 0xffffff, 0x333333);
    c2.position.set(-2, 3, 0);
    cg.add(c1, c2);
    skyGroup.add(cg);
    clouds.push(c1, c2);
  });

  const starsGroup = new THREE.Group();
  for (let i = 0; i < 65; i++) {
    const s = box(0.7, 0.7, 0.7, 0xffffff, 0xaaaaaa);
    s.position.set((Math.random() - 0.5) * 200, 20 + Math.random() * 55, -100 - Math.random() * 100);
    starsGroup.add(s);
  }
  skyGroup.add(starsGroup);

  const horizonGround = box(500, 0.5, 450, 0x0a1014);
  horizonGround.position.set(0, -0.45, -100);
  scene.add(horizonGround);

  const cityGroup = new THREE.Group();
  for (let i = -12; i <= 12; i++) {
    if (Math.abs(i) < 3) continue;
    const h = 14 + Math.random() * 26;
    const w = 6 + Math.random() * 4;
    const b = box(w, h, 8, 0x101420);
    b.position.set(i * 8.5, h * 0.5, -150 - Math.random() * 20);
    for (let k = 0; k < 2; k++) {
      const win = box(w * 0.55, 0.8, 0.2, 0xffd966, 0xaa8833);
      win.position.set(0, (Math.random() - 0.5) * h * 0.6, 4.1);
      b.add(win);
    }
    cityGroup.add(b);
  }
  scene.add(cityGroup);

  function applySkyTheme(theme) {
    currentSky = theme;
    const cfg = {
      midnight: { bg: 0x0d1226, mid: 0x141c38, hor: 0x1e284d, cloud: 0x283252, cel: 0xfff5cc, ground: 0x0a1014, stars: true, light: 0.6 },
      sunset: { bg: 0x8c381f, mid: 0xe06b29, hor: 0xffad42, cloud: 0xffc785, cel: 0xff852e, ground: 0x241712, stars: false, light: 0.9 },
      dawn: { bg: 0x3d75c2, mid: 0x85c2f0, hor: 0xfad1bd, cloud: 0xfff5f0, cel: 0xfff5d1, ground: 0x1c301f, stars: false, light: 1.05 }
    }[theme];

    scene.background = new THREE.Color(cfg.bg);
    scene.fog = new THREE.FogExp2(cfg.hor, 0.0065);
    midBand.material.color.setHex(cfg.mid);
    midBand.material.emissive.setHex(cfg.mid);
    horizonBand.material.color.setHex(cfg.hor);
    horizonBand.material.emissive.setHex(cfg.hor);
    clouds.forEach((c) => { c.material.color.setHex(cfg.cloud); c.material.emissive.setHex(cfg.cloud); });
    celestial.material.color.setHex(cfg.cel);
    horizonGround.material.color.setHex(cfg.ground);
    starsGroup.visible = cfg.stars;
    dirLight.intensity = cfg.light;
  }

  // ==========================================
  // 3. 무한 도로 청크 & 테마 풍경
  // ==========================================
  const CHUNK_LEN = 30;
  const CHUNK_COUNT = 8;
  const chunks = [];

  function buildChunkProps(chunk, env) {
    if (chunk.propsGroup) chunk.remove(chunk.propsGroup);
    const pg = new THREE.Group();
    chunk.propsGroup = pg;
    chunk.add(pg);

    if (env === "beach") {
      const sandL = box(120, 0.5, CHUNK_LEN, 0xe0c98f);
      sandL.position.set(-67, -0.15, 0);
      const sandR = box(10, 0.5, CHUNK_LEN, 0xe0c98f);
      sandR.position.set(12, -0.15, 0);
      const ocean = box(160, 0.25, CHUNK_LEN, 0x1f8cc7, 0x0a3859);
      ocean.position.set(97, -0.22, 0);
      const foam = box(1.5, 0.28, CHUNK_LEN, 0xebf7ff, 0x557788);
      foam.position.set(16.5, -0.18, 0);
      pg.add(sandL, sandR, ocean, foam);

      [-8, 8].forEach((z) => {
        [-10.5, 10].forEach((x) => {
          const palm = new THREE.Group();
          palm.position.set(x, 0, z);
          const trunk = box(0.45, 4.5, 0.45, 0x7a5733);
          trunk.position.y = 2.25;
          palm.add(trunk);
          for (let i = 0; i < 5; i++) {
            const leaf = box(2.6, 0.16, 0.6, 0x2e9e42);
            leaf.position.set(0, 4.5, 0);
            leaf.rotation.y = (i * Math.PI * 2) / 5;
            leaf.rotation.z = -0.22;
            palm.add(leaf);
          }
          pg.add(palm);
        });
      });
    } else if (env === "cherry") {
      const gL = box(120, 0.5, CHUNK_LEN, 0x427a3d);
      gL.position.set(-67, -0.15, 0);
      const gR = box(120, 0.5, CHUNK_LEN, 0x427a3d);
      gR.position.set(67, -0.15, 0);
      pg.add(gL, gR);

      [-8, 8].forEach((z) => {
        [-11, 11].forEach((x) => {
          const tree = new THREE.Group();
          tree.position.set(x, 0, z);
          const trunk = box(0.65, 2.8, 0.65, 0x52382e);
          trunk.position.y = 1.4;
          const c1 = box(3.4, 2.0, 3.4, 0xfab8d1);
          c1.position.y = 3.6;
          const c2 = box(2.2, 1.6, 2.2, 0xffdbe8);
          c2.position.set(0.7, 4.4, 0);
          tree.add(trunk, c1, c2);
          pg.add(tree);
        });
      });
    } else {
      const gL = box(120, 0.5, CHUNK_LEN, 0x142914);
      gL.position.set(-67, -0.15, 0);
      const gR = box(120, 0.5, CHUNK_LEN, 0x142914);
      gR.position.set(67, -0.15, 0);
      pg.add(gL, gR);

      [-8, 8].forEach((z) => {
        [-11, 11].forEach((x) => {
          const tree = new THREE.Group();
          tree.position.set(x, 0, z);
          const trunk = box(0.7, 2.4, 0.7, 0x59381f);
          trunk.position.y = 1.2;
          const l1 = box(3.0, 1.2, 3.0, 0x1f522e);
          l1.position.y = 2.8;
          const l2 = box(2.0, 1.1, 2.0, 0x2e6b3d);
          l2.position.y = 3.9;
          tree.add(trunk, l1, l2);
          pg.add(tree);
        });
      });
    }
  }

  for (let i = 0; i < CHUNK_COUNT; i++) {
    const ch = new THREE.Group();
    ch.position.set(0, 0, 30 - i * CHUNK_LEN);

    const asphalt = box(14, 0.4, CHUNK_LEN, 0x1f1f24);
    asphalt.position.y = -0.2;
    ch.add(asphalt);

    for (let d = 0; d < 5; d++) {
      const dash = box(0.35, 0.02, 2.5, 0xffd933, 0xaa8811);
      dash.position.set(0, 0.02, -CHUNK_LEN * 0.5 + (d + 0.5) * (CHUNK_LEN / 5));
      ch.add(dash);
    }

    [-7.3, 7.3].forEach((rx) => {
      const rail = box(0.2, 0.6, CHUNK_LEN, 0x808c99);
      rail.position.set(rx, 0.3, 0);
      ch.add(rail);
    });

    const side = i % 2 === 0 ? -8.2 : 8.2;
    const pole = box(0.25, 6.8, 0.25, 0x40404d);
    pole.position.set(side, 3.4, 0);
    const lamp = box(0.6, 0.2, 0.4, 0xffbf73, 0xffaa44);
    lamp.position.set(side + (i % 2 === 0 ? 1.2 : -1.2), 6.7, 0);
    ch.add(pole, lamp);

    buildChunkProps(ch, "forest");
    scene.add(ch);
    chunks.push(ch);
  }

  // ==========================================
  // 4. 환경 파티클 (참새 / 갈매기 / 벚꽃잎)
  // ==========================================
  const ambientGroup = new THREE.Group();
  scene.add(ambientGroup);
  let ambientItems = [];

  function applyEnvTheme(env) {
    currentEnv = env;
    chunks.forEach((c) => buildChunkProps(c, env));

    while (ambientGroup.children.length) ambientGroup.remove(ambientGroup.children[0]);
    ambientItems = [];

    if (env === "cherry") {
      for (let i = 0; i < 40; i++) {
        const p = box(0.18, 0.04, 0.18, 0xffbfd6, 0x552233);
        p.position.set((Math.random() - 0.5) * 30, 1 + Math.random() * 11, -5 - Math.random() * 50);
        ambientGroup.add(p);
        ambientItems.push({ type: "petal", mesh: p, fall: 1.5 + Math.random() * 1.5, phase: Math.random() * 6 });
      }
    } else {
      const isGull = env === "beach";
      const count = isGull ? 7 : 8;
      for (let i = 0; i < count; i++) {
        const g = new THREE.Group();
        const sc = isGull ? 1.3 : 0.75;
        const body = box(0.25 * sc, 0.2 * sc, 0.55 * sc, isGull ? 0xf5f5fa : 0x7a5738);
        const lw = box(0.65 * sc, 0.05 * sc, 0.28 * sc, isGull ? 0xc2c7d4 : 0x5c3d24);
        lw.position.x = -0.35 * sc;
        const rw = box(0.65 * sc, 0.05 * sc, 0.28 * sc, isGull ? 0xc2c7d4 : 0x5c3d24);
        rw.position.x = 0.35 * sc;
        g.add(body, lw, rw);
        g.position.set((Math.random() - 0.5) * 34, 4.5 + Math.random() * 8, -15 - Math.random() * 55);
        ambientGroup.add(g);
        ambientItems.push({
          type: "bird",
          mesh: g,
          lw,
          rw,
          vx: (i % 2 === 0 ? 1 : -1) * (3.5 + Math.random() * 3),
          flap: isGull ? 8 : 18,
          phase: Math.random() * 6
        });
      }
    }
  }

  // ==========================================
  // 5. 플레이어 차량 & 조수석 고양이
  // ==========================================
  const vehicle = new THREE.Group();
  vehicle.position.set(3.2, 0, 0);
  scene.add(vehicle);

  const doorL = box(0.12, 0.38, 3.9, 0x2e6b73);
  doorL.position.set(-0.86, 0.48, -0.35);
  const doorR = box(0.12, 0.38, 3.9, 0x2e6b73);
  doorR.position.set(0.86, 0.48, -0.35);
  const floor = box(1.62, 0.08, 1.6, 0x1a1a1f);
  floor.position.set(0, 0.26, -0.15);
  const hood = box(1.72, 0.18, 1.35, 0x2e6b73);
  hood.position.set(0, 0.72, -1.55);
  const trunk = box(1.72, 0.22, 0.95, 0x2e6b73);
  trunk.position.set(0, 0.74, 1.05);
  const rearBumper = box(1.92, 0.14, 0.18, 0xdee3eb);
  rearBumper.position.set(0, 0.35, 1.62);
  const dash = box(1.8, 0.28, 0.6, 0x1f1f24);
  dash.position.set(0, 0.72, -0.9);
  const seatL = box(0.52, 0.65, 0.18, 0x2e292e);
  seatL.position.set(-0.45, 0.65, 0.25);
  const seatR = box(0.52, 0.65, 0.18, 0x2e292e);
  seatR.position.set(0.45, 0.65, 0.25);

  const tailMatL = new THREE.MeshBasicMaterial({ color: 0x991111 });
  const tailMatR = new THREE.MeshBasicMaterial({ color: 0x991111 });
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.05), tailMatL);
  tailL.position.set(-0.65, 0.58, 1.58);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.05), tailMatR);
  tailR.position.set(0.65, 0.58, 1.58);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.45, 0.90, -0.45);
  wheelPivot.rotation.x = -0.4;
  const wheelRim = box(0.42, 0.42, 0.04, 0x2b2b30);
  wheelPivot.add(wheelRim);

  vehicle.add(doorL, doorR, floor, hood, trunk, rearBumper, dash, seatL, seatR, tailL, tailR, wheelPivot);

  function createCatModel() {
    const cat = new THREE.Group();
    const body = box(0.28, 0.22, 0.42, 0xeb9438);
    body.position.y = 0.12;
    const chest = box(0.24, 0.13, 0.18, 0xf5f0e6);
    chest.position.set(0, 0.086, -0.126);
    const head = new THREE.Group();
    head.position.set(0, 0.25, -0.18);
    const skull = box(0.26, 0.20, 0.22, 0xeb9438);
    const muzzle = box(0.14, 0.09, 0.08, 0xf5f0e6);
    muzzle.position.set(0, -0.04, -0.12);
    const nose = box(0.04, 0.03, 0.03, 0xf5a6b3);
    nose.position.set(0, -0.015, -0.155);
    const earL = box(0.07, 0.08, 0.04, 0xeb9438);
    earL.position.set(-0.08, 0.13, -0.02);
    const earR = box(0.07, 0.08, 0.04, 0xeb9438);
    earR.position.set(0.08, 0.13, -0.02);
    const eyeL = box(0.045, 0.045, 0.02, 0x2e592e, 0x1a331a);
    eyeL.position.set(-0.07, 0.02, -0.115);
    const eyeR = box(0.045, 0.045, 0.02, 0x2e592e, 0x1a331a);
    eyeR.position.set(0.07, 0.02, -0.115);
    head.add(skull, muzzle, nose, earL, earR, eyeL, eyeR);

    const tail = box(0.06, 0.06, 0.25, 0xeb9438);
    tail.position.set(0, 0.12, 0.24);
    cat.add(body, chest, head, tail);
    cat.userData = { head, tail, isCat: true };
    return cat;
  }

  const cat = createCatModel();
  cat.position.set(0.45, 0.42, -0.02);
  cat.rotation.y = 0.6;
  vehicle.add(cat);

  // ==========================================
  // 6. 반대편 차선 트래픽 (회피 + 클락션 + 날아감)
  // ==========================================
  const oncomingCars = [];
  let spawnTimer = 0;

  function spawnOncomingCar() {
    const cg = new THREE.Group();
    const colors = [0xd14740, 0x4073c7, 0xe0b840, 0xd9d9e0, 0x735294, 0x479e6b];
    const col = colors[Math.floor(Math.random() * colors.length)];
    const body = box(1.75, 0.42, 3.8, col);
    body.position.y = 0.42;
    const cabin = box(1.5, 0.45, 1.9, 0x262b38);
    cabin.position.y = 0.85;
    const headL = box(0.28, 0.14, 0.06, 0xfff2bf, 0xffdd88);
    headL.position.set(-0.58, 0.48, 1.91);
    const headR = box(0.28, 0.14, 0.06, 0xfff2bf, 0xffdd88);
    headR.position.set(0.58, 0.48, 1.91);
    cg.add(body, cabin, headL, headR);

    const laneX = -3.6 + Math.random() * 0.8;
    cg.position.set(laneX, 0, -145);
    scene.add(cg);
    oncomingCars.push({
      mesh: cg,
      baseX: laneX,
      targetX: laneX,
      speed: 16 + Math.random() * 9,
      swerving: false,
      honked: false,
      launched: false,
      vel: new THREE.Vector3(),
      ang: new THREE.Vector3(),
      timer: 0
    });
  }

  // ==========================================
  // 7. 게임 상태 & UI 연동
  // ==========================================
  let isManual = false;
  let isParked = false;
  let isSightseeing = false;
  let speedKmh = 80;
  let steerInput = 0;
  let orbitYaw = 0;
  let orbitPitch = 0;
  let isRightDown = false;
  let mouseNormX = 0;
  let mouseNormY = 0;

  let catInteractCount = 0;
  let carLaunchCount = 0;
  let coins = 0;
  let secretRadio = false;
  let eventTimer = 0;
  let nextEventDelay = 18;
  let catEventState = 0;

  const collectedMemories = new Set();
  const albumPhotos = {};
  const unlockedAchs = new Set();

  const keys = {};
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if ((e.code === "Tab" || e.code === "KeyC") && !isParked) {
      e.preventDefault();
      isManual = !isManual;
      const badge = document.getElementById("mode-badge");
      badge.className = `mode-badge ${isManual ? "manual" : "auto"}`;
      badge.textContent = isManual ? "MANUAL DRIVE · 3인칭 시점" : "AUTO CRUISE · 1인칭 콕핏";
    }
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });

  window.addEventListener("contextmenu", (e) => e.preventDefault());
  window.addEventListener("mousedown", (e) => { if (e.button === 2) isRightDown = true; });
  window.addEventListener("mouseup", (e) => { if (e.button === 2) isRightDown = false; });
  window.addEventListener("mousemove", (e) => {
    mouseNormX = e.clientX / window.innerWidth - 0.5;
    mouseNormY = e.clientY / window.innerHeight - 0.5;
    if (isRightDown && isManual) {
      orbitYaw -= e.movementX * 0.005;
      orbitPitch = Math.max(-0.25, Math.min(0.45, orbitPitch - e.movementY * 0.004));
    }
  });

  const dialogues = [
    "바람이 참 시원하다냥... 창밖을 느껴봐냥.",
    "오늘 하루도 정말 고생 많았다냥, 집사야.",
    "골골골... 너와 함께하는 드라이브가 제일 좋다냥.",
    "가끔은 목적지 없이 이렇게 달리는 것도 낭만이다냥.",
    "직접 운전하는 집사의 옆모습, 꽤 멋지다냥!"
  ];
  let dlgIdx = 0;
  let bubbleTimeout = null;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  window.addEventListener("click", (e) => {
    if (e.target.closest("button") || e.target.closest(".modal-panel") || e.target.closest(".album-slot")) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(cat.children, true);
    if (hits.length > 0) {
      ensureAudio();
      playCatMeow();
      const sb = document.getElementById("speech-bubble");
      document.getElementById("speech-text").textContent = dialogues[dlgIdx++ % dialogues.length];
      sb.classList.remove("hidden");
      clearTimeout(bubbleTimeout);
      bubbleTimeout = setTimeout(() => sb.classList.add("hidden"), 3500);

      catInteractCount++;
      if (catInteractCount >= 10) unlockAch("cat_10", "고양이와 10번 대화하기", 150);
      refreshAchUI();
    }
  });

  document.querySelectorAll("[data-bgm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ensureAudio();
      document.querySelectorAll("[data-bgm]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentBgm = btn.dataset.bgm;
      startBgmLoop();
    });
  });

  document.querySelectorAll("[data-sky]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-sky]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applySkyTheme(btn.dataset.sky);
    });
  });

  document.querySelectorAll("[data-env]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-env]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyEnvTheme(btn.dataset.env);
    });
  });

  function showToast(msg) {
    const t = document.getElementById("toast-card");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 4000);
  }

  function unlockAch(id, title, reward) {
    if (unlockedAchs.has(id)) return;
    unlockedAchs.add(id);
    coins += reward;
    document.getElementById("coin-badge").textContent = `${coins} 코인`;
    document.getElementById("btn-ach").textContent = `업적 (${unlockedAchs.size}/5)`;
    showToast(`★ 업적 달성! [${title}] +${reward} 코인`);
    refreshAchUI();
  }

  function refreshAchUI() {
    const items = [
      ["album_1", `첫 풍경 기록 (${Math.min(collectedMemories.size, 1)}/1)  ·  +100 코인`],
      ["album_9", `풍경 앨범 완성 (${collectedMemories.size}/9)  ·  +500 코인`],
      ["cat_10", `고양이와 대화 (${Math.min(catInteractCount, 10)}/10)  ·  +150 코인`],
      ["car_5", `반대편 차 날리기 (${Math.min(carLaunchCount, 5)}/5)  ·  +200 코인`],
      ["speed_200", `200 km/h 질주 (104.2 FM)  ·  +100 코인`]
    ];
    const list = document.getElementById("ach-list");
    list.innerHTML = "";
    items.forEach(([id, label]) => {
      const done = unlockedAchs.has(id);
      const div = document.createElement("div");
      div.className = `ach-row ${done ? "done" : ""}`;
      div.textContent = done ? `[완료] ${label}` : label;
      list.appendChild(div);
    });
  }

  function captureStudioPhoto(key) {
    const [sky, env] = key.split("_");
    const studio = new THREE.Scene();
    const skyColors = {
      midnight: { top: 0x0d142e, hor: 0x24335c },
      sunset: { top: 0xd15c29, hor: 0xffb84d },
      dawn: { top: 0x5294e0, hor: 0xfad6c2 }
    }[sky];
    const groundCols = { forest: 0x1f4724, beach: 0xe6cc8f, cherry: 0x478542 }[env];

    studio.background = new THREE.Color(skyColors.top);
    studio.add(new THREE.AmbientLight(0xffffff, 0.9));
    const pl = new THREE.PointLight(0xffffff, 1.5, 30);
    pl.position.set(1, 4, 2);
    studio.add(pl);

    const g = box(40, 0.4, 40, groundCols);
    g.position.set(0, -0.2, -4);
    const back = box(45, 22, 0.5, skyColors.hor, skyColors.hor);
    back.position.set(0, 8, -16);
    studio.add(g, back);

    if (env === "beach") {
      const oc = box(40, 0.42, 12, 0x1f94d1, 0x0d4066);
      oc.position.set(0, -0.15, -10);
      const fm = box(40, 0.44, 0.8, 0xf2faff, 0x666666);
      fm.position.set(0, -0.14, -4.2);
      studio.add(oc, fm);
    } else if (env === "cherry") {
      const sk = box(4.5, 3.2, 2, 0xfab8d1, 0x442233);
      sk.position.set(-2.5, 2.2, -7);
      studio.add(sk);
    } else {
      const pn = box(3.2, 4, 2, 0x245c33);
      pn.position.set(2.5, 2, -7);
      studio.add(pn);
    }

    const studioCat = createCatModel();
    studioCat.position.set((Math.random() - 0.5) * 0.6, 0, -1.2 - Math.random() * 0.3);
    studioCat.rotation.y = Math.PI + (Math.random() - 0.5) * 0.5;
    studio.add(studioCat);

    const pCam = new THREE.PerspectiveCamera(44 + Math.random() * 10, 512 / 288, 0.1, 100);
    pCam.position.set((Math.random() - 0.5) * 0.3, 0.45 + Math.random() * 0.2, 0);
    pCam.lookAt(studioCat.position.x, 0.26, studioCat.position.z);

    const rt = new THREE.WebGLRenderTarget(512, 288);
    renderer.setRenderTarget(rt);
    renderer.render(studio, pCam);
    const pixels = new Uint8Array(512 * 288 * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, 512, 288, pixels);
    renderer.setRenderTarget(null);
    rt.dispose();

    const c2d = document.createElement("canvas");
    c2d.width = 512;
    c2d.height = 288;
    const ctx = c2d.getContext("2d");
    const imgData = ctx.createImageData(512, 288);
    for (let y = 0; y < 288; y++) {
      for (let x = 0; x < 512; x++) {
        const src = ((287 - y) * 512 + x) * 4;
        const dst = (y * 512 + x) * 4;
        imgData.data[dst] = pixels[src];
        imgData.data[dst + 1] = pixels[src + 1];
        imgData.data[dst + 2] = pixels[src + 2];
        imgData.data[dst + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    albumPhotos[key] = c2d.toDataURL("image/png");
    refreshAlbumUI();
  }

  function refreshAlbumUI() {
    const count = collectedMemories.size;
    document.getElementById("btn-album").textContent = `풍경 앨범 (${count}/9)`;
    document.getElementById("album-title").textContent = count >= 9 ? "고양이의 풍경 앨범 (9/9 완성!)" : `고양이의 풍경 앨범 (${count}/9)`;

    const grid = document.getElementById("album-grid");
    grid.innerHTML = "";
    const skies = [["midnight", "밤"], ["sunset", "노을"], ["dawn", "새벽"]];
    const envs = [["forest", "숲길"], ["beach", "해변"], ["cherry", "벚꽃길"]];

    skies.forEach(([sk, sl]) => {
      envs.forEach(([ev, el]) => {
        const key = `${sk}_${ev}`;
        const has = collectedMemories.has(key);
        const slot = document.createElement("div");
        slot.className = `album-slot ${has ? "collected" : ""}`;
        if (has && albumPhotos[key]) {
          const img = document.createElement("img");
          img.src = albumPhotos[key];
          slot.appendChild(img);
        }
        const span = document.createElement("span");
        span.textContent = has ? `${sl} × ${el}` : `${sl} × ${el} (미수집)`;
        slot.appendChild(span);
        slot.addEventListener("click", () => {
          if (albumPhotos[key]) {
            document.getElementById("viewer-img").src = albumPhotos[key];
            document.getElementById("viewer-caption").textContent = `[${sl} × ${el}] 고양이와 함께한 드라이브 추억`;
            document.getElementById("photo-viewer").classList.remove("hidden");
          }
        });
        grid.appendChild(slot);
      });
    });
  }

  document.getElementById("btn-album").addEventListener("click", () => document.getElementById("album-panel").classList.toggle("hidden"));
  document.getElementById("close-album").addEventListener("click", () => document.getElementById("album-panel").classList.add("hidden"));
  document.getElementById("close-viewer").addEventListener("click", () => document.getElementById("photo-viewer").classList.add("hidden"));
  document.getElementById("btn-ach").addEventListener("click", () => document.getElementById("ach-panel").classList.toggle("hidden"));
  document.getElementById("close-ach").addEventListener("click", () => document.getElementById("ach-panel").classList.add("hidden"));

  document.getElementById("cat-event-btn").addEventListener("click", () => {
    const card = document.getElementById("cat-event-card");
    const txt = document.getElementById("cat-event-text");
    const btn = document.getElementById("cat-event-btn");

    if (catEventState === 1) {
      catEventState = 2;
      isParked = true;
      isSightseeing = true;
      const key = `${currentSky}_${currentEnv}`;
      if (!collectedMemories.has(key)) {
        collectedMemories.add(key);
        captureStudioPhoto(key);
        unlockAch("album_1", "첫 풍경 기록", 100);
        if (collectedMemories.size >= 9) unlockAch("album_9", "풍경 앨범 9/9 완성", 500);
      }
      txt.textContent = "잠깐 차 세우고 밖에 구경하고 싶다냥~";
      btn.textContent = "다시 출발하기";
    } else if (catEventState === 2) {
      catEventState = 0;
      isParked = false;
      isSightseeing = false;
      eventTimer = 0;
      nextEventDelay = 30;
      card.classList.add("hidden");
    }
  });

  applySkyTheme("midnight");
  applyEnvTheme("forest");
  refreshAlbumUI();
  refreshAchUI();

  let prevTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;
    const t = now / 1000;

    if (catEventState === 0) {
      eventTimer += dt;
      if (eventTimer >= nextEventDelay) {
        catEventState = 1;
        playCatMeow();
        document.getElementById("cat-event-text").textContent = "나 할 말이 있다냥!";
        document.getElementById("cat-event-btn").textContent = "확인";
        document.getElementById("cat-event-card").classList.remove("hidden");
      }
    }

    let targetSpeed = 80;
    let targetSteer = 0;
    let braking = false;

    if (isParked) {
      targetSpeed = 0;
      vehicle.position.x = THREE.MathUtils.lerp(vehicle.position.x, 4.6, dt * 2.2);
      braking = speedKmh > 2;
    } else if (isManual) {
      if (keys.KeyA || keys.ArrowLeft) targetSteer -= 1;
      if (keys.KeyD || keys.ArrowRight) targetSteer += 1;
      const boost = keys.ShiftLeft || keys.ShiftRight;
      if (keys.KeyS || keys.ArrowDown) {
        targetSpeed = 25;
        braking = true;
      } else if (boost) {
        targetSpeed = 200;
      } else if (keys.KeyW || keys.ArrowUp) {
        targetSpeed = 135;
      } else {
        targetSpeed = 80;
      }
    } else {
      vehicle.position.x = THREE.MathUtils.lerp(vehicle.position.x, 3.2, dt * 2.5);
    }

    speedKmh = THREE.MathUtils.lerp(speedKmh, targetSpeed, dt * (isParked ? 3.5 : 2.8));
    steerInput = THREE.MathUtils.lerp(steerInput, targetSteer, dt * 8);

    if (isManual && !isParked) {
      vehicle.position.x = THREE.MathUtils.clamp(vehicle.position.x + steerInput * 5.2 * dt, -5.0, 5.0);
    }

    vehicle.rotation.y = THREE.MathUtils.lerp(vehicle.rotation.y, -steerInput * 0.08, dt * 6);
    vehicle.rotation.z = THREE.MathUtils.lerp(vehicle.rotation.z, -steerInput * 0.04, dt * 6);
    wheelPivot.rotation.z = isManual ? -steerInput * 1.8 : Math.sin(t * 0.9) * 0.1;

    tailMatL.color.setHex(braking ? 0xff2222 : 0x991111);
    tailMatR.color.setHex(braking ? 0xff2222 : 0x991111);

    if (speedKmh >= 195) {
      secretRadio = true;
      unlockAch("speed_200", "200 km/h 질주 & 104.2 FM 해금", 100);
    }

    document.getElementById("speed-text").innerHTML = `${Math.round(speedKmh)} <span class="unit">km/h</span>`;
    document.getElementById("radio-text").textContent = `${secretRadio ? "104.2 FM [SECRET]" : "98.7 FM"} · ${isManual ? "MANUAL" : "CRUISE"}`;

    const scrollZ = (speedKmh / 3.6) * dt;
    chunks.forEach((c) => {
      c.position.z += scrollZ;
      if (c.position.z > 35) c.position.z -= CHUNK_COUNT * CHUNK_LEN;
    });

    const targetCatPos = isSightseeing ? new THREE.Vector3(2.2, 0.02, -1.3) : new THREE.Vector3(0.45, 0.42, -0.02);
    cat.position.lerp(targetCatPos, dt * 3.5);
    cat.userData.tail.rotation.y = Math.sin(t * 2) * 0.35;
    if (isSightseeing) {
      cat.rotation.y = Math.sin(t * 1.1) * 0.7;
    } else {
      cat.rotation.y = THREE.MathUtils.lerp(cat.rotation.y, 0.6, dt * 4);
    }

    ambientItems.forEach((it) => {
      if (it.type === "petal") {
        it.mesh.position.y -= it.fall * dt;
        it.mesh.position.x += Math.sin(t * 2.5 + it.phase) * 1.5 * dt;
        it.mesh.position.z += scrollZ * 0.45;
        it.mesh.rotation.x += dt * 1.5;
        if (it.mesh.position.y < 0.2 || it.mesh.position.z > 5) {
          it.mesh.position.set((Math.random() - 0.5) * 30, 9 + Math.random() * 4, -15 - Math.random() * 40);
        }
      } else {
        it.mesh.position.x += it.vx * dt;
        if (it.mesh.position.x > 25) it.mesh.position.x = -25;
        if (it.mesh.position.x < -25) it.mesh.position.x = 25;
        const flap = Math.sin(t * it.flap + it.phase) * 0.6;
        it.lw.rotation.z = flap;
        it.rw.rotation.z = -flap;
      }
    });

    spawnTimer += dt;
    if (spawnTimer > 1.8) {
      spawnTimer = 0;
      if (Math.random() < 0.75) spawnOncomingCar();
    }

    for (let i = oncomingCars.length - 1; i >= 0; i--) {
      const oc = oncomingCars[i];
      if (oc.launched) {
        oc.timer += dt;
        oc.vel.y -= 15 * dt;
        oc.mesh.position.addScaledVector(oc.vel, dt);
        oc.mesh.rotation.x += oc.ang.x * dt;
        oc.mesh.rotation.y += oc.ang.y * dt;
        if (oc.timer > 2.5) {
          scene.remove(oc.mesh);
          oncomingCars.splice(i, 1);
        }
        continue;
      }

      oc.mesh.position.z += (scrollZ + oc.speed * dt);
      const dz = oc.mesh.position.z - vehicle.position.z;
      const dx = Math.abs(oc.mesh.position.x - vehicle.position.x);

      if (Math.abs(dz) < 3.0 && dx < 1.75) {
        oc.launched = true;
        const side = oc.mesh.position.x >= vehicle.position.x ? 1 : -1;
        oc.vel.set(side * 14, 16, -8);
        oc.ang.set(5, 4, 6);
        if (!oc.honked) { oc.honked = true; playCarHorn(); }
        carLaunchCount++;
        if (carLaunchCount >= 5) unlockAch("car_5", "반대편 차 5번 날리기", 200);
        refreshAchUI();
        continue;
      }

      if (dz < 2.5 && dz > -45 && dx < 2.7) {
        if (!oc.swerving && !oc.honked) { oc.honked = true; playCarHorn(); }
        oc.swerving = true;
        oc.targetX = vehicle.position.x > -4.2 ? -5.4 : 2.6;
      }
      oc.mesh.position.x = THREE.MathUtils.lerp(oc.mesh.position.x, oc.targetX, dt * (oc.swerving ? 10 : 3));

      if (oc.mesh.position.z > 25) {
        scene.remove(oc.mesh);
        oncomingCars.splice(i, 1);
      }
    }

    if (!isRightDown) {
      orbitYaw = THREE.MathUtils.lerp(orbitYaw, 0, dt * 3.5);
      orbitPitch = THREE.MathUtils.lerp(orbitPitch, 0, dt * 3.5);
    }

    if (isManual) {
      const dist = 4.5;
      const camOffset = new THREE.Vector3(
        Math.sin(orbitYaw) * dist,
        2.25 + orbitPitch * 2.5,
        Math.cos(orbitYaw) * dist
      );
      camera.position.lerp(vehicle.position.clone().add(camOffset), dt * 6);
      camera.lookAt(vehicle.position.x, vehicle.position.y + 0.9, vehicle.position.z - 2);
    } else {
      const fpPos = vehicle.position.clone().add(new THREE.Vector3(-0.45, 1.18, -0.05));
      camera.position.lerp(fpPos, dt * 8);
      camera.rotation.set(-mouseNormY * 0.4, -mouseNormX * 0.9, 0, "YXZ");
    }

    camera.fov = THREE.MathUtils.lerp(camera.fov, THREE.MathUtils.lerp(62, 78, (speedKmh - 25) / 175), dt * 4);
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
  }

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(animate);
})();
