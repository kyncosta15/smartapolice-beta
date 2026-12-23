// @ts-nocheck
// Cena 3D "operação viva" das páginas públicas (sede, frota, galpão e equipe), portada do protótipo.
// Este módulo só é carregado sob demanda (import dinâmico), junto com o Three.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface OperationSceneHandle {
  /** Leva a câmera até a parada indicada. */
  go: (index: number) => void;
  /** Para a animação e libera GPU, geometrias, materiais e o canvas. */
  dispose: () => void;
}

interface Options {
  /** Sem animação contínua (prefers-reduced-motion): a cena fica parada e só gira ao arrastar. */
  calm?: boolean;
  onStop?: (index: number) => void;
}

/** Monta a cena dentro de `art`. Retorna null quando o navegador não oferece WebGL. */
export function mountOperationScene(art: HTMLElement, { calm = false, onStop }: Options = {}): OperationSceneHandle | null {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  let disposed = false;

  let dpr = Math.min(Math.max(devicePixelRatio * 1.5, 2), 2.5);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  art.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9eefb);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xaebbe0, 1.1));
  const sun = new THREE.DirectionalLight(0xfff4e4, 2.1);
  sun.position.set(14, 24, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);

  // ---------- materiais e formas ----------
  const cache = {};
  const mat = (c, rough = 0.6, metal = 0) => cache[c + '/' + rough + '/' + metal] ||= new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
  const WHITE = mat(0xffffff, 0.5), PALE = mat(0xdfe6f7), GROUND = mat(0xe4eaf8, 0.95), ROAD = mat(0xb9c6ea, 0.9),
    LINE = mat(0xffffff, 0.8), BLUE = mat(0x0b63f3, 0.4), NAVY = mat(0x272d37, 0.4), DARK = mat(0x1a2036, 0.6),
    GLASS = mat(0x6f95ee, 0.12, 0.5), GREEN = mat(0x72c7a0, 0.8), WOOD = mat(0x9a7556, 0.9),
    BOX = mat(0xdcb47c, 0.85), SKIN = mat(0xe9b793, 0.7);

  const add = (p, geo, m, x = 0, y = 0, z = 0, shadow = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; p.add(o); return o;
  };
  const geos = {};
  const box = (p, w, h, d, m, x, y, z, r = 0.04, shadow = true) => {
    const k = [w, h, d, r].join();
    geos[k] ||= new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    return add(p, geos[k], m, x, y, z, shadow);
  };
  const cyl = (p, r, h, m, x, y, z, seg = 24) => add(p, new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z);
  const group = (x = 0, z = 0, ry = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); return g; };

  // ---------- chão e rua ----------
  add(scene, new THREE.PlaneGeometry(300, 300), GROUND, 0, 0, 0, false).rotation.x = -Math.PI / 2;
  const HX = 11, HZ = 9, RAD = 3.2;
  const path = new THREE.CurvePath();
  const v3 = (x, z) => new THREE.Vector3(x, 0, z);
  const line = (a, b) => path.add(new THREE.LineCurve3(a, b));
  const bend = (a, c, b) => path.add(new THREE.QuadraticBezierCurve3(a, c, b));
  line(v3(-HX + RAD, HZ), v3(HX - RAD, HZ)); bend(v3(HX - RAD, HZ), v3(HX, HZ), v3(HX, HZ - RAD));
  line(v3(HX, HZ - RAD), v3(HX, -HZ + RAD)); bend(v3(HX, -HZ + RAD), v3(HX, -HZ), v3(HX - RAD, -HZ));
  line(v3(HX - RAD, -HZ), v3(-HX + RAD, -HZ)); bend(v3(-HX + RAD, -HZ), v3(-HX, -HZ), v3(-HX, -HZ + RAD));
  line(v3(-HX, -HZ + RAD), v3(-HX, HZ - RAD)); bend(v3(-HX, HZ - RAD), v3(-HX, HZ), v3(-HX + RAD, HZ));
  const LEN = path.getLength();
  for (let i = 0; i < 260; i++) {
    const u = i / 260, p = path.getPointAt(u), t = path.getTangentAt(u);
    const s = box(scene, LEN / 260 + 0.12, 0.04, 2.3, ROAD, p.x, 0.02, p.z, 0.01, false);
    s.rotation.y = Math.atan2(-t.z, t.x); s.position.y += i % 2 * 0.0006;
    if (i % 5 === 0) box(scene, 0.42, 0.01, 0.07, LINE, p.x, 0.05, p.z, 0.005, false).rotation.y = s.rotation.y;
  }

  // ---------- sombra de contato (textura pronta, custo quase zero) ----------
  const soft = document.createElement('canvas'); soft.width = soft.height = 128;
  const sc = soft.getContext('2d'); sc.filter = 'blur(12px)'; sc.fillStyle = '#000'; sc.fillRect(28, 28, 72, 72);
  const contactMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soft), color: 0x4a5a96, transparent: true, opacity: 0.22, depthWrite: false });
  const contact = (parent, x, z, w, d, y = 0.06) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.75, d * 1.75), contactMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.flat = true; parent.add(m);
  };

  // ---------- veículos (frente no +X) ----------
  const wheels = [];
  const wheel = (g, x, z, r = 0.2) => {
    const w = group(0, 0, 0, g); w.position.set(x, r, z); wheels.push(w);
    cyl(w, r, 0.15, DARK, 0, 0, 0).rotation.x = Math.PI / 2;
    cyl(w, r * 0.48, 0.17, PALE, 0, 0, 0).rotation.x = Math.PI / 2;
    box(w, r * 0.9, 0.04, 0.18, NAVY, 0, 0, 0, 0.01, false);
  };
  function truck(cab = BLUE) {
    const g = new THREE.Group();
    box(g, 1.7, 0.95, 0.86, WHITE, -0.4, 0.92, 0, 0.07);
    box(g, 1.72, 0.13, 0.88, cab, -0.4, 0.66, 0, 0.02);
    box(g, 0.62, 0.8, 0.82, cab, 0.84, 0.76, 0, 0.16);
    box(g, 0.2, 0.3, 0.84, GLASS, 1.08, 0.94, 0, 0.04);
    box(g, 2.45, 0.12, 0.6, DARK, 0.02, 0.36, 0);
    [-1, -0.5, 0.86].forEach(x => [-0.4, 0.4].forEach(z => wheel(g, x, z, 0.22)));
    contact(g, 0, 0, 2.6, 0.95, 0.02);
    return g;
  }
  function car(body = WHITE) {
    const g = new THREE.Group();
    box(g, 1.3, 0.3, 0.68, body, 0, 0.36, 0, 0.14);
    box(g, 0.74, 0.28, 0.62, GLASS, -0.08, 0.62, 0, 0.13);
    box(g, 0.5, 0.06, 0.6, body, -0.1, 0.77, 0, 0.03);
    box(g, 0.04, 0.08, 0.44, BLUE, 0.66, 0.38, 0);
    [-0.4, 0.4].forEach(x => [-0.33, 0.33].forEach(z => wheel(g, x, z, 0.16)));
    contact(g, 0, 0, 1.4, 0.75, 0.02);
    return g;
  }
  const traffic = [[truck(BLUE), 0.02], [car(BLUE), 0.17], [truck(NAVY), 0.36], [car(NAVY), 0.52], [truck(BLUE), 0.68], [car(WHITE), 0.85]]
    .map(([o, u]) => { scene.add(o); return { o, u }; });
  const rolling = wheels.slice();

  // ---------- sede com o selo SmartControl ----------
  const hq = group(-1.2, -1.6);
  box(hq, 4.2, 0.18, 3.6, PALE, 0, 0.09, 0);
  box(hq, 3.2, 3.2, 2.4, WHITE, 0, 1.78, 0, 0.1);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) box(hq, 0.4, 0.45, 0.05, GLASS, -1.2 + c * 0.6, 0.75 + r * 0.7, 1.21, 0.02, false);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box(hq, 0.05, 0.45, 0.45, GLASS, 1.61, 0.75 + r * 0.7, -0.7 + c * 0.7, 0.02, false);
  box(hq, 3.4, 0.16, 2.6, BLUE, 0, 3.46, 0);
  const seal = group(-1.2, -1.6);
  seal.position.y = 4.8;
  box(seal, 1.3, 1.3, 0.28, BLUE, 0, 0, 0, 0.14);
  // símbolo oficial, extrudado do SVG da marca
  const mark = new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="M60,2 L110,20 L110,35 L50,35 L38,45 L50,55 L110,55 L110,60 C110,89 90,108 60,119 C40.5627,111.873 25.3232,101.388 17.0015,87 L70,87 L82,77 L70,67 L10.4058,67 C10.1372,64.7345 10,62.4015 10,60 L10,20 Z"/></svg>');
  SVGLoader.createShapes(mark.paths[0]).forEach(shape => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 24 });
    g.translate(-60, -60.5, -7); g.scale(0.0078, 0.0078, 0.0078); g.rotateX(Math.PI); g.translate(0, 0, 0.17);
    add(seal, g, WHITE);
  });

  // ---------- galpão segurado ----------
  const wh = group(5.2, -2.6);
  box(wh, 5.4, 2, 4.2, WHITE, 0, 1, 0, 0.06);
  box(wh, 5.5, 0.22, 4.3, BLUE, 0, 2.05, 0);
  for (let i = 0; i < 3; i++) {
    const tooth = new THREE.Shape(); tooth.moveTo(0, 0); tooth.lineTo(1.7, 0); tooth.lineTo(0, 0.7); tooth.closePath();
    add(wh, new THREE.ExtrudeGeometry(tooth, { depth: 4.1, bevelEnabled: false }), PALE, -2.6 + i * 1.77, 2.16, -2.05);
    box(wh, 0.06, 0.5, 3.7, GLASS, -2.58 + i * 1.77, 2.45, 0, 0.01, false);
  }
  [-1.7, 0, 1.7].forEach(x => { box(wh, 1.15, 1.35, 0.08, NAVY, x, 0.72, 2.11); box(wh, 0.95, 1.15, 0.08, DARK, x, 0.62, 2.14, 0.02, false); });
  const pallet = (x, z, n = 2, m = BOX) => {
    const g = group(x, z);
    box(g, 0.72, 0.1, 0.62, WOOD, 0, 0.09, 0);
    for (let i = 0; i < n; i++) box(g, 0.6, 0.34, 0.5, m, 0, 0.31 + i * 0.35, 0);
  };
  pallet(6.9, 1.4, 2); pallet(7.9, 1.4, 1); pallet(6.9, 2.4, 1, BLUE); pallet(8, 2.6, 3); pallet(3.4, 1.1, 1);

  // empilhadeira em vaivém
  const lift = group(4.6, 2);
  box(lift, 0.75, 0.42, 0.55, BLUE, 0, 0.4, 0, 0.12);
  [[-0.28, -0.24], [-0.28, 0.24], [0.18, -0.24], [0.18, 0.24]].forEach(([x, z]) => box(lift, 0.05, 0.62, 0.05, DARK, x, 0.9, z));
  box(lift, 0.6, 0.06, 0.6, DARK, -0.05, 1.23, 0);
  [-0.18, 0.18].forEach(z => { box(lift, 0.07, 1.2, 0.07, DARK, 0.45, 0.68, z); box(lift, 0.55, 0.05, 0.1, DARK, 0.72, 0.16, z); });
  const load = box(lift, 0.46, 0.36, 0.48, BOX, 0.74, 0.4, 0);
  [-0.22, 0.24].forEach(x => [-0.3, 0.3].forEach(z => wheel(lift, x, z, 0.15)));

  // ---------- pátio da frota ----------
  const lot = group(-5.6, 3.8);
  box(lot, 6, 0.03, 4, PALE, 0, 0.015, 0, 0.01, false);
  for (let i = 0; i <= 4; i++) box(lot, 0.06, 0.012, 2.2, LINE, -2.8 + i * 1.4, 0.04, -0.7, 0.005, false);
  [[-2.1, car(WHITE)], [-0.7, car(BLUE)], [0.7, car(WHITE)]].forEach(([x, c]) => { c.position.set(x, 0.03, -0.7); c.rotation.y = Math.PI / 2; lot.add(c); });
  const parked = truck(NAVY); parked.position.set(-0.6, 0.03, 1.2); lot.add(parked);

  // ---------- equipe andando ----------
  const people = [BLUE, NAVY, BLUE, NAVY, WHITE].map((m, i) => {
    const g = group(0, 0);
    add(g, new THREE.CapsuleGeometry(0.15, 0.24, 6, 16), m, 0, 0.42, 0);
    add(g, new THREE.SphereGeometry(0.13, 20, 16), SKIN, 0, 0.82, 0);
    return { g, x: -3.2 + i * 1.1, z: 1.5 + (i % 2) * 0.9, s: 0.5 + i * 0.13, o: i * 2.1 };
  });

  // ---------- vizinhança ----------
  const tower = (x, z, w, h, d) => {
    const g = group(x, z);
    box(g, w, h, d, WHITE, 0, h / 2, 0, 0.08);
    for (let y = 0.5; y < h - 0.3; y += 0.55) box(g, w + 0.02, 0.2, d + 0.02, PALE, 0, y, 0, 0.02, false);
  };
  tower(-7.4, -5, 2, 3, 2); tower(-5, -5.8, 1.5, 2, 1.6); tower(-7.6, -1.6, 1.6, 1.6, 1.8);
  tower(-15.5, -6, 3, 4, 3); tower(-15, 4, 3, 2.4, 4); tower(15.5, -5, 3, 3, 4); tower(15, 5, 3.4, 1.8, 3);
  tower(-6, -13.5, 4, 2.6, 3); tower(3, -14, 3, 4.4, 3); tower(9, 13.5, 4, 2, 3); tower(-5, 13.8, 3, 3, 3);
  const tree = (x, z, k = 1) => {
    const g = group(x, z); g.scale.setScalar(k);
    cyl(g, 0.07, 0.5, WOOD, 0, 0.25, 0, 8);
    add(g, new THREE.SphereGeometry(0.38, 20, 16), GREEN, 0, 0.75, 0);
  };
  [[-9, 6.8], [-9.1, 1], [-9, -7], [-3, -7], [-1, -7.1], [1.4, -7], [9, -7], [9.1, 1.2], [9, 6.6], [6.4, 6.8], [4.6, 6.8], [2.8, 6.8], [1.6, 3.8], [-13, 0], [13, -1], [13, 9], [-13, 10], [0, 12], [-12, -11], [12, -11]]
    .forEach(([x, z], i) => tree(x, z, 0.85 + (i % 3) * 0.16));

  contact(scene, -1.2, -1.6, 3.4, 2.6, 0.2); contact(scene, 5.2, -2.6, 5.6, 4.4);
  [[-7.4, -5, 2, 2], [-5, -5.8, 1.5, 1.6], [-7.6, -1.6, 1.6, 1.8], [-15.5, -6, 3, 3], [-15, 4, 3, 4], [15.5, -5, 3, 4], [15, 5, 3.4, 3], [-6, -13.5, 4, 3], [3, -14, 3, 3], [9, 13.5, 4, 3], [-5, 13.8, 3, 3]]
    .forEach(([x, z, w, d]) => contact(scene, x, z, w, d, 0.012));

  // ---------- marcadores ----------
  const pins = [];
  const pin = (x, y, z, m = BLUE) => {
    const g = group(x, z); g.position.y = y; pins.push({ g, y });
    add(g, new THREE.SphereGeometry(0.3, 24, 18), m, 0, 0.45, 0);
    add(g, new THREE.ConeGeometry(0.24, 0.42, 24), m, 0, 0.14, 0).rotation.x = Math.PI;
    add(g, new THREE.SphereGeometry(0.12, 16, 12), WHITE, 0, 0.45, 0.24, false);
  };
  pin(5.2, 3.3, -2.6, NAVY); pin(-7.7, 1.2, 3.1); pin(-1.9, 1.4, 1.9);
  const ring = add(scene, new THREE.TorusGeometry(1, 0.01, 8, 160), new THREE.MeshBasicMaterial({ color: 0x0b63f3 }), 0, 0.09, 0, false);
  ring.rotation.x = Math.PI / 2;

  // ---------- junta peças do mesmo material: muito menos chamadas de desenho ----------
  const merge = (root, skip = new Set()) => {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), bins = new Map(), used = [];
    const walk = o => {
      if (o !== root && (skip.has(o) || o.userData.flat)) return;
      if (o.isMesh) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
        for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
        const k = o.material.uuid + o.castShadow;
        if (!bins.has(k)) bins.set(k, { m: o.material, cast: o.castShadow, list: [] });
        bins.get(k).list.push(g); used.push(o);
      }
      o.children.forEach(walk);
    };
    walk(root);
    used.forEach(o => o.removeFromParent());
    bins.forEach(({ m, cast, list }) => add(root, mergeGeometries(list), m, 0, 0, 0, cast));
  };
  // primeiro o que se mexe (cada um por si), depois o cenário parado
  const spinning = new Set(rolling);
  rolling.forEach(w => merge(w));
  traffic.forEach(v => merge(v.o, spinning));
  people.forEach(p => merge(p.g));
  pins.forEach(p => merge(p.g));
  merge(seal);
  load.removeFromParent();
  merge(lift, spinning);
  lift.add(load);
  merge(scene, new Set([...traffic.map(v => v.o), ...people.map(p => p.g), ...pins.map(p => p.g), lift, seal, ring]));

  // ---------- roteiro da câmera ----------
  const stops = [
    { at: [0, 0.8, 0.3], w: 10.8, az: 0.72, el: 0.66, r: 0 },
    { at: [-5.6, 0.5, 3.8], w: 4.2, az: 0.3, el: 0.6, r: 3.6, ring: [-5.6, 3.8] },
    { at: [5.2, 1.2, -1.2], w: 4.8, az: 0.55, el: 0.62, r: 4, ring: [5.2, -2.4] },
    { at: [-1.2, 1.9, -0.8], w: 4.6, az: 1.0, el: 0.56, r: 3, ring: [-1.2, -1.6] },
  ];
  const HOLD = 6, MOVE = 2.4;
  let cur = 0, since = MOVE, from = null, userAz = 0, drag = null, mx = 0, my = 0;
  const here = { at: new THREE.Vector3(...stops[0].at), w: stops[0].w, az: stops[0].az, el: stops[0].el };
  const goal = new THREE.Vector3();

  const go = i => {
    if (disposed || !stops[i]) return;
    cur = i; since = 0;
    from = { at: here.at.clone(), w: here.w, az: here.az, el: here.el };
    onStop?.(i);
    if (calm) { since = MOVE; frame(0); }
  };
  onStop?.(0);

  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { drag = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', () => { drag = null; });
  el.addEventListener('pointermove', e => {
    const b = el.getBoundingClientRect();
    mx = (e.clientX - b.left) / b.width - 0.5; my = (e.clientY - b.top) / b.height - 0.5;
    if (drag !== null) { userAz -= (e.clientX - drag) * 0.006; drag = e.clientX; if (calm) frame(0); }
  });
  el.addEventListener('pointerleave', () => { mx = my = 0; });

  const resize = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };

  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  let last = 0, time = 0, cx = 0, cy = 0, spent = 0, count = 0;
  function frame(ms) {
    const real = last && ms ? Math.min((ms - last) / 1000, 0.5) : 0, dt = Math.min(real, 0.05); if (ms) last = ms;
    if (!calm) { time += dt; since += real; if (since > HOLD + MOVE && drag === null) go((cur + 1) % stops.length); }
    const s = stops[cur], k = from && !calm ? ease(Math.min(since / MOVE, 1)) : 1, a = from || s;
    goal.set(...s.at);
    if (from) here.at.lerpVectors(from.at, goal, k); else here.at.copy(goal);
    here.w = a.w + (s.w - a.w) * k; here.az = a.az + (s.az - a.az) * k; here.el = a.el + (s.el - a.el) * k;

    cx += (mx - cx) * 0.04; cy += (my - cy) * 0.04;
    const az = here.az + userAz + (calm ? 0 : Math.sin(time * 0.18) * 0.09 + cx * 0.12);
    const elev = here.el + (calm ? 0 : cy * 0.06);
    const t = Math.tan(THREE.MathUtils.degToRad(10)), wide = camera.aspect > 1.2;
    const dist = wide ? here.w * 0.72 / t : here.w / (t * camera.aspect);
    camera.position.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)).multiplyScalar(dist).add(here.at);
    camera.lookAt(here.at);
    const vw = el.clientWidth || 1, vh = el.clientHeight || 1;
    camera.setViewOffset(vw, vh, wide ? 0 : vw * 0.03, wide ? 0 : -vh * 0.015, vw, vh);

    traffic.forEach(v => {
      v.u = (v.u + dt * 1.9 / LEN) % 1;
      const p = path.getPointAt(v.u), d = path.getTangentAt(v.u);
      v.o.position.set(p.x + d.z * 0.5, 0.05, p.z - d.x * 0.5);
      v.o.rotation.y = Math.atan2(-d.z, d.x);
    });
    rolling.forEach(w => { w.rotation.z -= dt * 9; });
    lift.position.x = 4.9 + Math.sin(time * 0.6) * 1.2;
    load.position.y = 0.4 + Math.max(0, Math.cos(time * 0.6)) * 0.35;
    people.forEach(p => {
      const ph = time * p.s + p.o;
      p.g.position.set(p.x + Math.sin(ph) * 1.1, Math.abs(Math.sin(ph * 7)) * 0.05, p.z + Math.cos(ph * 0.7) * 0.5);
    });
    pins.forEach((p, i) => { p.g.position.y = p.y + Math.sin(time * 2.4 + i) * 0.14; p.g.rotation.y = az; });
    seal.rotation.y = az + Math.sin(time * 0.9) * 0.35;
    seal.position.y = 4.8 + Math.sin(time * 1.4) * 0.12;
    ring.visible = !!s.ring && k > 0.6;
    if (s.ring) { ring.position.set(s.ring[0], 0.09, s.ring[1]); ring.scale.setScalar(s.r * (1 + Math.sin(time * 3) * 0.025)); }

    renderer.render(scene, camera);
    // se a máquina não der conta, baixa a resolução uma vez
    if (dpr > 1.5 && real && real < 0.2) { spent += real; if (++count === 60) { if (spent / count > 0.03) { dpr = 1.5; renderer.setPixelRatio(dpr); resize(); } spent = 0; count = 0; } }
  }
  const observer = new ResizeObserver(() => { if (!disposed) { resize(); frame(0); } });
  observer.observe(el);
  resize();
  if (calm) frame(0); else renderer.setAnimationLoop(frame);

  return {
    go,
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse(o => {
        o.geometry?.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { x.map?.dispose(); x.dispose(); });
      });
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
