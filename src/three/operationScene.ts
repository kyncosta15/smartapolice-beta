// @ts-nocheck
// Cena 3D "operação viva" da tela de entrada: frota rodando, galpão segurado, sede e equipe andando,
// com a câmera passeando entre os pontos. Portada por inteiro do mockup aprovado (scene-unica.js).
// Este módulo só é carregado sob demanda (import dinâmico), junto com o Three.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface OperationSceneHandle {
  /** Leva a câmera até a parada indicada. */
  go: (index: number) => void;
  /** Pausa (true) ou retoma (false) a animação. */
  pause: (paused: boolean) => void;
  /** Para a animação e libera GPU, geometrias, materiais, texturas e o canvas. */
  dispose: () => void;
}

interface Options {
  /** Chamado sempre que a câmera parte para uma parada (pelo passeio automático ou por go). */
  onStop?: (index: number) => void;
}

/** Monta a cena dentro de `art`. Retorna null quando o navegador não oferece WebGL. */
export function mountOperationScene(art: HTMLElement, { onStop }: Options = {}): OperationSceneHandle | null {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  // A cena anima sempre, mesmo com "reduzir movimento" ligado (decisão do produto); quem quiser parar usa o botão de pausa.
  const calm = false;
  let paused = false, disposed = false;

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
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aaad8, 0.85));
  const sun = new THREE.DirectionalLight(0xfff4e4, 2.1);
  sun.position.set(14, 24, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.7);
  fill.position.set(-16, 10, -6);
  scene.add(fill);

  // ---------- materiais ----------
  const cache = {};
  const mat = (c, rough = 0.6, metal = 0) => cache[c + '/' + rough + '/' + metal] ||= new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
  const paint = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.12 });
  const glassMat = (c, rough = 0.06) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: 0.65, clearcoat: 1, envMapIntensity: 1.8 });
  const WHITE = mat(0xfbfcff, 0.55), PALE = mat(0xdbe2f4, 0.6), STEEL = mat(0xa9b4d2, 0.35, 0.7), GROUND = mat(0xe6ecf9, 0.95),
    PAVE = mat(0xf0f3fc, 0.9), CURB = mat(0xcdd6ee, 0.8), ROAD = mat(0xaab7de, 0.92), LINE = mat(0xffffff, 0.8),
    BLUE = paint(0x0b63f3), NAVY = paint(0x272d37), PEARL = paint(0xf4f6fd), DARK = mat(0x1a2036, 0.55), TIRE = mat(0x151a28, 0.85),
    GLASS = glassMat(0x3f62c4), SKY = glassMat(0x9db8f5, 0.1), GREEN = mat(0x6cc49b, 0.85), GREEN2 = mat(0x8fd6b0, 0.85),
    LAWN = mat(0xcfeadd, 0.95), WOOD = mat(0x9a7556, 0.9), BOX = mat(0xd9ae74, 0.85), TAPE = mat(0xf1d9ae, 0.7),
    SKIN = mat(0xe6b08a, 0.7), HAIR = mat(0x3a2c28, 0.8), RED = mat(0xe5484d, 0.4), AMBER = mat(0xf5a524, 0.45), SOLAR = glassMat(0x1d3478, 0.2),
    LAMP = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.9 });

  // tudo o que é criado fica anotado para ser liberado ao sair da tela
  const geoBin = new Set(), matBin = new Set();
  const add = (p, geo, m, x = 0, y = 0, z = 0, shadow = true) => {
    geoBin.add(geo); matBin.add(m);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; p.add(o); return o;
  };
  const geos = {};
  const memo = (k, f) => geos[k] ||= f();
  const box = (p, w, h, d, m, x, y, z, r = 0.04, shadow = true) =>
    add(p, memo(['b', w, h, d, r].join(), () => r < 0.02 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, r < 0.05 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), m, x, y, z, shadow);
  const cyl = (p, r, h, m, x, y, z, seg = 18, shadow = true) => add(p, memo(['c', r, h, seg].join(), () => new THREE.CylinderGeometry(r, r, h, seg)), m, x, y, z, shadow);
  const ball = (p, r, m, x, y, z, shadow = true) => add(p, memo('s' + r, () => new THREE.SphereGeometry(r, r < 0.15 ? 12 : 18, r < 0.15 ? 9 : 13)), m, x, y, z, shadow);
  const cap = (p, r, l, m, x, y, z) => add(p, memo(['k', r, l].join(), () => new THREE.CapsuleGeometry(r, l, 4, 10)), m, x, y, z);
  const group = (x = 0, z = 0, ry = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); return g; };
  // perfil lateral (x, y) extrudado na largura, com cantos chanfrados
  const prof = (p, draw, width, m, bevel = 0.045) => {
    const s = new THREE.Shape(); draw(s);
    const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 12 });
    g.translate(0, 0, -(width - bevel * 2) / 2);
    return add(p, g, m);
  };
  const slab = (w, d, r, h, m, x, y, z) => {
    const s = new THREE.Shape(), a = w / 2, b = d / 2;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    const o = add(scene, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 16 }), m, x, y, z, false);
    o.rotation.x = -Math.PI / 2; return o;
  };

  // ---------- chão, quadra e rua ----------
  add(scene, new THREE.PlaneGeometry(300, 300), GROUND, 0, 0, 0, false).rotation.x = -Math.PI / 2;
  const HX = 11, HZ = 9, RAD = 3.2;
  slab(HX * 2 - 2.5, HZ * 2 - 2.5, 2.2, 0.035, CURB, 0, 0, 0);
  slab(HX * 2 - 2.8, HZ * 2 - 2.8, 2.05, 0.03, PAVE, 0, 0.012, 0);
  slab(4.6, 2.6, 0.8, 0.012, LAWN, 0.4, 0.04, 5.9); slab(2.2, 4.4, 0.8, 0.012, LAWN, -8, 0.04, -4.2); slab(5.4, 1.6, 0.6, 0.012, LAWN, 4.8, 0.04, -6.6);
  const path = new THREE.CurvePath();
  const v3 = (x, z) => new THREE.Vector3(x, 0, z);
  const line = (a, b) => path.add(new THREE.LineCurve3(a, b));
  const bend = (a, c, b) => path.add(new THREE.QuadraticBezierCurve3(a, c, b));
  line(v3(-HX + RAD, HZ), v3(HX - RAD, HZ)); bend(v3(HX - RAD, HZ), v3(HX, HZ), v3(HX, HZ - RAD));
  line(v3(HX, HZ - RAD), v3(HX, -HZ + RAD)); bend(v3(HX, -HZ + RAD), v3(HX, -HZ), v3(HX - RAD, -HZ));
  line(v3(HX - RAD, -HZ), v3(-HX + RAD, -HZ)); bend(v3(-HX + RAD, -HZ), v3(-HX, -HZ), v3(-HX, -HZ + RAD));
  line(v3(-HX, -HZ + RAD), v3(-HX, HZ - RAD)); bend(v3(-HX, HZ - RAD), v3(-HX, HZ), v3(-HX + RAD, HZ));
  const LEN = path.getLength();
  // faixa contínua que acompanha o trajeto (sem emendas)
  const ribbon = (off, width, m, y) => {
    const pos = [], nor = [], N = 480;
    const at = (i, o) => { const u = (i % N) / N, p = path.getPointAt(u), t = path.getTangentAt(u); return [p.x + t.z * o, y, p.z - t.x * o]; };
    for (let i = 0; i < N; i++) {
      const a = at(i, off - width / 2), b = at(i, off + width / 2), c = at(i + 1, off - width / 2), d = at(i + 1, off + width / 2);
      for (const v of [a, b, c, b, d, c]) { pos.push(...v); nor.push(0, 1, 0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    add(scene, g, m, 0, 0, 0, false).material.side = THREE.DoubleSide;
  };
  ribbon(0, 2.3, ROAD, 0.05); ribbon(1.22, 0.14, CURB, 0.058); ribbon(-1.22, 0.14, CURB, 0.058);
  ribbon(1.02, 0.035, LINE, 0.056); ribbon(-1.02, 0.035, LINE, 0.056);
  for (let i = 0; i < 64; i++) {
    const u = i / 64, p = path.getPointAt(u), t = path.getTangentAt(u);
    box(scene, 0.45, 0.008, 0.06, LINE, p.x, 0.056, p.z, 0.004, false).rotation.y = Math.atan2(-t.z, t.x);
  }
  for (let i = 0; i < 7; i++) box(scene, 0.22, 0.008, 1.7, LINE, 1.1 + i * 0.4, 0.06, 9, 0.004, false);

  // ---------- sombra de contato (textura pronta, custo quase zero) ----------
  const soft = document.createElement('canvas'); soft.width = soft.height = 128;
  const sc = soft.getContext('2d'); sc.filter = 'blur(12px)'; sc.fillStyle = '#000'; sc.fillRect(28, 28, 72, 72);
  const contactMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soft), color: 0x3c4c8c, transparent: true, opacity: 0.28, depthWrite: false });
  const contact = (parent, x, z, w, d, y = 0.066) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.75, d * 1.75), contactMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.flat = true; parent.add(m);
  };

  // ---------- veículos (frente no +X) ----------
  const wheels = [];
  const wheel = (g, x, z, r = 0.2) => {
    const w = group(0, 0, 0, g); w.position.set(x, r, z); wheels.push(w);
    const side = Math.sign(z) || 1;
    add(w, memo('t' + r, () => new THREE.TorusGeometry(r * 0.74, r * 0.26, 10, 22)), TIRE);
    cyl(w, r * 0.62, 0.09, DARK, 0, 0, 0).rotation.x = Math.PI / 2;
    add(w, memo('a' + r, () => new THREE.TorusGeometry(r * 0.52, r * 0.07, 5, 18)), STEEL, 0, 0, side * 0.052, false);
    for (let i = 0; i < 5; i++) { const s = box(w, r * 0.11, r * 1.02, 0.02, STEEL, 0, 0, side * 0.052, 0.006, false); s.rotation.z = i * Math.PI / 5; }
    cyl(w, r * 0.16, 0.13, PALE, 0, 0, side * 0.01, 12, false).rotation.x = Math.PI / 2;
  };
  function car(body = PEARL) {
    const g = new THREE.Group();
    prof(g, s => {
      s.moveTo(-0.7, 0.19); s.lineTo(-0.635, 0.19); s.absarc(-0.43, 0.19, 0.205, Math.PI, 0, true); s.lineTo(0.225, 0.19); s.absarc(0.43, 0.19, 0.205, Math.PI, 0, true);
      s.lineTo(0.68, 0.19); s.quadraticCurveTo(0.735, 0.22, 0.72, 0.34); s.quadraticCurveTo(0.7, 0.44, 0.56, 0.46); s.lineTo(0.3, 0.51); s.lineTo(-0.52, 0.53);
      s.quadraticCurveTo(-0.71, 0.53, -0.72, 0.38); s.closePath();
    }, 0.72, body);
    prof(g, s => { s.moveTo(-0.5, 0.5); s.quadraticCurveTo(-0.36, 0.76, -0.2, 0.79); s.lineTo(0.02, 0.79); s.quadraticCurveTo(0.14, 0.76, 0.37, 0.5); s.closePath(); }, 0.62, GLASS);
    prof(g, s => { s.moveTo(-0.31, 0.75); s.quadraticCurveTo(-0.1, 0.845, 0.1, 0.75); s.closePath(); }, 0.6, body, 0.02);
    [-0.1].forEach(x => [-0.31, 0.31].forEach(z => box(g, 0.05, 0.27, 0.025, body, x, 0.63, z, 0.008)));
    [-0.39, 0.39].forEach(z => box(g, 0.08, 0.06, 0.1, body, 0.27, 0.54, z, 0.025));
    [-0.34, 0.34].forEach(z => { box(g, 0.13, 0.012, 0.012, STEEL, -0.02, 0.44, z * 1.065, 0.003, false); box(g, 0.13, 0.012, 0.012, STEEL, -0.36, 0.44, z * 1.065, 0.003, false); });
    [-0.23, 0.23].forEach(z => { box(g, 0.05, 0.055, 0.15, LAMP, 0.69, 0.385, z, 0.02, false); box(g, 0.05, 0.05, 0.15, RED, -0.695, 0.43, z, 0.018, false); });
    box(g, 0.05, 0.08, 0.26, DARK, 0.7, 0.3, 0, 0.02, false);
    box(g, 0.1, 0.09, 0.62, DARK, 0.66, 0.225, 0, 0.035); box(g, 0.1, 0.09, 0.62, DARK, -0.66, 0.225, 0, 0.035);
    box(g, 0.46, 0.09, 0.56, DARK, 0, 0.2, 0, 0.02);
    [-0.43, 0.43].forEach(x => [-0.31, 0.31].forEach(z => wheel(g, x, z, 0.175)));
    contact(g, 0, 0, 1.45, 0.76, 0.012);
    return g;
  }
  function truck(cab = BLUE) {
    const g = new THREE.Group();
    // baú com frisos, portas e friso na cor da cabine
    box(g, 1.78, 1.02, 0.92, PEARL, -0.42, 0.98, 0, 0.05);
    for (let i = 0; i < 9; i++) [-0.463, 0.463].forEach(z => box(g, 0.018, 0.88, 0.008, PALE, -1.18 + i * 0.19, 1, z, 0.003, false));
    [-0.466, 0.466].forEach(z => box(g, 1.74, 0.09, 0.012, cab, -0.42, 0.66, z, 0.004, false));
    box(g, 0.012, 0.9, 0.012, STEEL, -1.315, 0.98, 0, 0.003, false);
    [-0.2, 0.2].forEach(z => box(g, 0.02, 0.8, 0.02, STEEL, -1.318, 0.98, z, 0.006, false));
    prof(g, s => {
      s.moveTo(0.56, 0.36); s.lineTo(0.7, 0.36); s.absarc(0.92, 0.36, 0.25, Math.PI, 0, true); s.lineTo(1.24, 0.36); s.quadraticCurveTo(1.3, 0.38, 1.29, 0.5);
      s.lineTo(1.25, 0.82); s.lineTo(1.1, 1.18); s.quadraticCurveTo(1.04, 1.3, 0.88, 1.3); s.lineTo(0.64, 1.3); s.quadraticCurveTo(0.56, 1.3, 0.56, 1.2); s.closePath();
    }, 0.86, cab, 0.07);
    prof(g, s => { s.moveTo(0.86, 0.86); s.lineTo(1.252, 0.85); s.lineTo(1.115, 1.175); s.quadraticCurveTo(1.09, 1.21, 1.04, 1.21); s.lineTo(0.86, 1.21); s.closePath(); }, 0.875, GLASS, 0.015);
    prof(g, s => { s.moveTo(0.62, 1.32); s.quadraticCurveTo(0.64, 1.47, 0.82, 1.45); s.quadraticCurveTo(0.98, 1.4, 1.02, 1.32); s.closePath(); }, 0.74, cab, 0.03);
    [-0.5, 0.5].forEach(z => { box(g, 0.04, 0.16, 0.06, DARK, 1.17, 0.98, z, 0.015); box(g, 0.02, 0.02, 0.09, DARK, 1.15, 1.04, z * 0.93, 0.005, false); });
    [-0.3, 0.3].forEach(z => box(g, 0.05, 0.07, 0.18, LAMP, 1.29, 0.5, z, 0.022, false));
    for (let i = 0; i < 4; i++) box(g, 0.03, 0.018, 0.36, STEEL, 1.292, 0.6 + i * 0.05, 0, 0.006, false);
    box(g, 0.16, 0.13, 0.9, DARK, 1.24, 0.36, 0, 0.05);
    box(g, 2.3, 0.1, 0.5, DARK, -0.12, 0.4, 0);
    [-0.36, 0.36].forEach(z => cyl(g, 0.13, 0.42, STEEL, 0.18, 0.36, z, 20).rotation.z = Math.PI / 2);
    [-0.44, 0.44].forEach(z => { box(g, 0.98, 0.06, 0.16, DARK, -0.8, 0.51, z * 0.93, 0.025); box(g, 0.03, 0.05, 0.1, RED, -1.33, 0.46, z * 0.78, 0.008, false); box(g, 0.05, 0.05, 0.015, AMBER, -0.2, 0.52, z * 1.06, 0.006, false); });
    [-1.04, -0.56, 0.92].forEach(x => [-0.4, 0.4].forEach(z => wheel(g, x, z, 0.22)));
    contact(g, 0, 0, 2.7, 1, 0.012);
    return g;
  }
  const traffic = [[truck(BLUE), 0.02], [car(BLUE), 0.17], [truck(NAVY), 0.36], [car(NAVY), 0.52], [truck(BLUE), 0.68], [car(PEARL), 0.85]]
    .map(([o, u]) => { scene.add(o); return { o, u }; });
  const rolling = wheels.slice();

  // ---------- sede com o selo SmartControl ----------
  const hq = group(-1.2, -1.6);
  box(hq, 4.3, 0.14, 3.7, CURB, 0, 0.1, 0, 0.05);
  box(hq, 3.1, 3.2, 2.3, SKY, 0, 1.76, 0, 0.05);
  for (let r = 0; r <= 4; r++) box(hq, 3.26, 0.09, 2.46, WHITE, 0, 0.2 + r * 0.8, 0, 0.03);
  for (let c = 0; c <= 8; c++) [-1.165, 1.165].forEach(z => box(hq, 0.035, 3.2, 0.05, WHITE, -1.54 + c * 0.385, 1.76, z, 0.012, false));
  for (let c = 0; c <= 6; c++) [-1.565, 1.565].forEach(x => box(hq, 0.05, 3.2, 0.035, WHITE, x, 1.76, -1.14 + c * 0.38, 0.012, false));
  // entrada
  box(hq, 1.2, 0.66, 0.06, GLASS, 0, 0.51, 1.2, 0.01); box(hq, 0.03, 0.66, 0.03, STEEL, 0, 0.51, 1.24, 0.008, false);
  box(hq, 1.7, 0.09, 0.66, BLUE, 0, 0.93, 1.48, 0.035);
  [-0.76, 0.76].forEach(x => cyl(hq, 0.028, 0.76, STEEL, x, 0.53, 1.74, 10));
  for (let i = 0; i < 3; i++) box(hq, 1.7 - i * 0.12, 0.04, 0.5 - i * 0.14, PALE, 0, 0.19 + i * 0.04, 1.55 - i * 0.05, 0.012);
  // cobertura
  box(hq, 3.36, 0.14, 2.56, BLUE, 0, 3.49, 0, 0.04);
  box(hq, 3.0, 0.04, 2.2, PALE, 0, 3.57, 0, 0.01);
  [[-1, -0.6], [-0.3, -0.65], [1.05, 0.6]].forEach(([x, z]) => { box(hq, 0.46, 0.24, 0.4, WHITE, x, 3.71, z, 0.05); cyl(hq, 0.13, 0.02, DARK, x, 3.84, z, 16, false); });
  const seal = group(-1.2, -1.6);
  seal.position.y = 4.8;
  box(seal, 1.3, 1.3, 0.28, BLUE, 0, 0, 0, 0.16);
  // símbolo oficial, extrudado do SVG da marca
  const mark = new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="M60,2 L110,20 L110,35 L50,35 L38,45 L50,55 L110,55 L110,60 C110,89 90,108 60,119 C40.5627,111.873 25.3232,101.388 17.0015,87 L70,87 L82,77 L70,67 L10.4058,67 C10.1372,64.7345 10,62.4015 10,60 L10,20 Z"/></svg>');
  SVGLoader.createShapes(mark.paths[0]).forEach(shape => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 24 });
    g.translate(-60, -60.5, -7); g.scale(0.0078, 0.0078, 0.0078); g.rotateX(Math.PI); g.translate(0, 0, 0.17);
    add(seal, g, WHITE);
  });

  // ---------- galpão segurado ----------
  const wh = group(5.2, -2.6);
  box(wh, 5.56, 0.16, 4.36, CURB, 0, 0.1, 0, 0.04);
  box(wh, 5.4, 1.9, 4.2, WHITE, 0, 1.1, 0, 0.04);
  for (let x = -2.5; x <= 2.51; x += 0.25) box(wh, 0.03, 1.6, 0.02, PALE, x, 1.05, -2.105, 0.008, false);
  for (let z = -1.9; z <= 1.91; z += 0.25) [-2.705, 2.705].forEach(x => box(wh, 0.02, 1.6, 0.03, PALE, x, 1.05, z, 0.008, false));
  box(wh, 5.5, 0.2, 4.3, BLUE, 0, 2.09, 0, 0.035);
  box(wh, 5.2, 0.05, 4, PALE, 0, 2.2, 0, 0.01);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const x = -2 + c * 0.86, z = -1.35 + r * 1.0;
    const p = box(wh, 0.76, 0.035, 0.62, SOLAR, x, 2.36, z, 0.008); p.rotation.x = 0.3;
    box(wh, 0.78, 0.02, 0.02, STEEL, x, 2.36, z, 0.005, false);
    box(wh, 0.02, 0.16, 0.02, STEEL, x, 2.29, z - 0.2, 0.005, false);
  }
  [-1.5, 1.5].forEach(x => box(wh, 1.3, 0.12, 0.36, SKY, x, 2.26, 1.62, 0.05));
  [-1.7, 0, 1.7].forEach(x => {
    box(wh, 1.2, 1.36, 0.05, NAVY, x, 0.86, 2.11, 0.015);
    for (let i = 0; i < 10; i++) box(wh, 1.02, 0.1, 0.025, STEEL, x, 0.33 + i * 0.115, 2.14, 0.008, false);
    box(wh, 1.34, 0.06, 0.34, BLUE, x, 1.63, 2.24, 0.022);
    [-0.56, 0.56].forEach(dx => box(wh, 0.09, 0.22, 0.09, DARK, x + dx, 0.32, 2.17, 0.02));
    box(wh, 0.09, 0.05, 0.03, LAMP, x, 1.52, 2.14, 0.008, false);
    for (let i = 0; i < 3; i++) box(wh, 0.03, 0.008, 0.9, LINE, x - 0.62 + (i ? 1.24 : 0), 0.047, 2.65, 0.003, false);
  });
  const caixa = (g, y) => { box(g, 0.58, 0.33, 0.48, BOX, 0, y, 0, 0.025); box(g, 0.12, 0.006, 0.49, TAPE, 0, y + 0.166, 0, 0.001, false); box(g, 0.12, 0.33, 0.006, TAPE, 0, y, 0.241, 0.001, false); };
  const pallet = (x, z, n = 2) => {
    const g = group(x, z);
    for (let i = 0; i < 4; i++) box(g, 0.14, 0.03, 0.62, WOOD, -0.29 + i * 0.193, 0.15, 0, 0.006);
    [-0.25, 0, 0.25].forEach(dz => box(g, 0.72, 0.07, 0.08, WOOD, 0, 0.095, dz, 0.01));
    for (let i = 0; i < n; i++) caixa(g, 0.34 + i * 0.335);
    contact(scene, x, z, 0.75, 0.65);
  };
  pallet(6.9, 1.4, 2); pallet(7.9, 1.4, 1); pallet(6.9, 2.4, 1); pallet(8, 2.6, 3); pallet(3.4, 1.1, 1);

  // empilhadeira em vaivém
  const lift = group(4.6, 2);
  prof(lift, s => { s.moveTo(-0.45, 0.2); s.lineTo(0.34, 0.2); s.lineTo(0.34, 0.52); s.lineTo(0.14, 0.62); s.lineTo(-0.2, 0.62); s.quadraticCurveTo(-0.46, 0.62, -0.45, 0.42); s.closePath(); }, 0.56, BLUE, 0.05);
  box(lift, 0.2, 0.08, 0.3, DARK, -0.18, 0.66, 0, 0.03); box(lift, 0.06, 0.24, 0.3, DARK, -0.28, 0.79, 0, 0.025);
  cap(lift, 0.09, 0.16, AMBER, -0.14, 0.86, 0); ball(lift, 0.085, SKIN, -0.14, 1.09, 0); ball(lift, 0.09, AMBER, -0.14, 1.13, 0);
  [[-0.3, -0.24], [-0.3, 0.24], [0.2, -0.24], [0.2, 0.24]].forEach(([x, z]) => cyl(lift, 0.022, 0.72, DARK, x, 0.98, z, 8));
  box(lift, 0.62, 0.05, 0.6, DARK, -0.05, 1.35, 0); cyl(lift, 0.05, 0.07, AMBER, -0.28, 1.41, 0, 12);
  [-0.17, 0.17].forEach(z => { box(lift, 0.06, 1.3, 0.06, STEEL, 0.43, 0.73, z, 0.012); box(lift, 0.55, 0.035, 0.09, DARK, 0.74, 0.17, z, 0.008); box(lift, 0.035, 0.42, 0.09, DARK, 0.48, 0.38, z, 0.008); });
  box(lift, 0.05, 0.05, 0.4, STEEL, 0.43, 1.32, 0, 0.01);
  const load = box(lift, 0.46, 0.34, 0.46, BOX, 0.74, 0.4, 0, 0.025);
  [-0.26, 0.2].forEach(x => [-0.3, 0.3].forEach(z => wheel(lift, x, z, 0.15)));
  contact(lift, 0.1, 0, 1.1, 0.7, 0.066);

  // ---------- pátio da frota ----------
  const lot = group(-5.6, 3.8);
  box(lot, 6, 0.02, 4.2, ROAD, 0, 0.048, 0, 0.008, false);
  for (let i = 0; i <= 4; i++) box(lot, 0.045, 0.008, 2.1, LINE, -2.8 + i * 1.4, 0.062, -0.75, 0.003, false);
  [-2.1, -0.7, 0.7, 2.1].forEach(x => box(lot, 0.62, 0.07, 0.09, CURB, x, 0.09, -1.72, 0.03));
  [[-2.1, car(PEARL)], [-0.7, car(BLUE)], [0.7, car(PEARL)]].forEach(([x, c]) => { c.position.set(x, 0.048, -0.75); c.rotation.y = Math.PI / 2; lot.add(c); });
  const parked = truck(NAVY); parked.position.set(-0.6, 0.048, 1.2); lot.add(parked);

  // ---------- equipe andando: quadril, joelho, ombro e cotovelo articulados ----------
  const junta = (pai, x, y, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); pai.add(j); return j; };
  const pessoa = (camisa, calca, rota, vel, espera, paradas = [0]) => {
    const g = group(rota[0][0], rota[0][1]); g.scale.setScalar(1.18);
    const corpo = junta(g, 0, 0, 0);
    cap(corpo, 0.115, 0.17, camisa, 0, 0.6, 0).scale.z = 0.7;
    cap(corpo, 0.092, 0.05, calca, 0, 0.45, 0).scale.z = 0.75;
    cyl(corpo, 0.038, 0.08, SKIN, 0, 0.8, 0, 10);
    ball(corpo, 0.105, SKIN, 0, 0.9, 0);
    add(corpo, memo('cabelo', () => new THREE.SphereGeometry(0.114, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), HAIR, 0, 0.912, -0.006).rotation.x = -0.28;
    const pernas = [-0.065, 0.065].map(x => {
      const quadril = junta(corpo, x, 0.43);
      cap(quadril, 0.052, 0.11, calca, 0, -0.095, 0);
      const joelho = junta(quadril, 0, -0.19);
      cap(joelho, 0.044, 0.12, calca, 0, -0.095, 0);
      box(joelho, 0.085, 0.052, 0.16, DARK, 0, -0.205, 0.028, 0.024);
      return { quadril, joelho };
    });
    const bracos = [-0.158, 0.158].map(x => {
      const ombro = junta(corpo, x, 0.71); ombro.rotation.z = x * 0.7;
      cap(ombro, 0.038, 0.1, camisa, 0, -0.08, 0);
      const cotovelo = junta(ombro, 0, -0.165);
      cap(cotovelo, 0.031, 0.1, SKIN, 0, -0.07, 0);
      ball(cotovelo, 0.034, SKIN, 0, -0.15, 0);
      return { ombro, cotovelo };
    });
    contact(g, 0, 0, 0.3, 0.26, 0.058);
    const pontos = rota.map(([x, z]) => new THREE.Vector2(x, z));
    return { g, corpo, pernas, bracos, pontos, vel, espera, paradas, alvo: 1, parado: 0, passo: vel * 7, forca: 1 };
  };
  const people = [
    pessoa(BLUE, NAVY, [[-1.2, 0.85], [-1.5, 2.4], [-2.2, 3.4], [-2.25, 5.1], [-1.5, 3.2]], 0.62, 1.6, [0, 3]),
    pessoa(NAVY, DARK, [[-0.2, 1.5], [1.9, 2.7], [2.4, 4.2], [0.3, 4.2]], 0.55, 2.2, [0, 2]),
    pessoa(PEARL, NAVY, [[2.3, 0.55], [6.2, 0.55]], 0.7, 1.8, [0, 1]),
    pessoa(BLUE, DARK, [[6, 3.5], [3.1, 3.5], [3, 5], [6.6, 4.8]], 0.66, 1.4, [0, 2]),
    pessoa(NAVY, NAVY, [[-7.6, 6.85], [-2.6, 6.95]], 0.75, 0.6, [0, 1]),
    pessoa(PEARL, DARK, [[-7.6, 0.5], [-4, 0.55], [-3.9, 1.35], [-7.5, 1.3]], 0.5, 1.5, [2]),
  ];
  const dir = new THREE.Vector2();
  const andar = (p, dt) => {
    if (p.parado > 0) p.parado -= dt;
    const alvo = p.pontos[p.alvo];
    dir.set(alvo.x - p.g.position.x, alvo.y - p.g.position.z);
    const dist = dir.length(), rumo = Math.atan2(dir.x, dir.y);
    // vira aos poucos para o próximo ponto
    const giro = Math.atan2(Math.sin(rumo - p.g.rotation.y), Math.cos(rumo - p.g.rotation.y));
    p.g.rotation.y += giro * Math.min(1, dt * 7);
    let anda = 0;
    if (p.parado <= 0) {
      anda = Math.min(dist, p.vel * dt);
      if (dist > 0) { p.g.position.x += dir.x / dist * anda; p.g.position.z += dir.y / dist * anda; }
      if (dist - anda < 0.03) { if (p.paradas.includes(p.alvo)) p.parado = p.espera; p.alvo = (p.alvo + 1) % p.pontos.length; }
    }
    if (!dt) return;
    p.passo += anda * 10.5; // passada proporcional à distância: o pé não patina
    p.forca += ((p.parado > 0 ? 0 : 1) - p.forca) * Math.min(1, dt * 8);
    const f = p.forca, seno = Math.sin(p.passo);
    p.pernas.forEach((l, i) => {
      const fase = p.passo + i * Math.PI;
      l.quadril.rotation.x = Math.sin(fase) * 0.62 * f;
      l.joelho.rotation.x = Math.max(0, -Math.cos(fase)) * 0.95 * f;
    });
    p.bracos.forEach((b, i) => {
      b.ombro.rotation.x = -Math.sin(p.passo + i * Math.PI) * 0.55 * f;
      b.cotovelo.rotation.x = -0.18 - Math.max(0, -b.ombro.rotation.x) * 0.7;
    });
    p.corpo.position.y = Math.abs(Math.cos(p.passo)) * 0.028 * f;
    p.corpo.rotation.set(0.07 * f, seno * 0.07 * f, 0);
  };

  // ---------- vizinhança ----------
  const tower = (x, z, w, h, d) => {
    const g = group(x, z);
    box(g, w - 0.1, h, d - 0.1, SKY, 0, h / 2, 0, 0.03);
    for (let y = 0.06; y < h; y += 0.55) box(g, w, 0.17, d, WHITE, 0, y + 0.03, 0, 0.025, false);
    for (let k = -w / 2 + 0.06; k <= w / 2; k += (w - 0.12) / Math.round(w / 0.5)) [-d / 2 + 0.03, d / 2 - 0.03].forEach(e => box(g, 0.07, h, 0.05, WHITE, k, h / 2, e, 0.012, false));
    for (let k = -d / 2 + 0.06; k <= d / 2; k += (d - 0.12) / Math.round(d / 0.5)) [-w / 2 + 0.03, w / 2 - 0.03].forEach(e => box(g, 0.05, h, 0.07, WHITE, e, h / 2, k, 0.012, false));
    box(g, w + 0.04, 0.16, d + 0.04, WHITE, 0, h + 0.04, 0, 0.04);
    box(g, w - 0.24, 0.04, d - 0.24, PALE, 0, h + 0.13, 0, 0.01);
    box(g, w * 0.34, 0.26, d * 0.3, CURB, -w * 0.18, h + 0.27, -d * 0.15, 0.05);
    cyl(g, 0.16, 0.16, STEEL, w * 0.24, h + 0.23, d * 0.18, 16);
  };
  const vizinhos = [[-7.4, -5, 2, 3, 2], [-5, -5.8, 1.5, 2, 1.6], [-7.6, -1.6, 1.6, 1.6, 1.8], [-15.5, -6, 3, 4, 3], [-15, 4, 3, 2.4, 4], [15.5, -5, 3, 3, 4], [15, 5, 3.4, 1.8, 3],
    [-6, -13.5, 4, 2.6, 3], [3, -14, 3, 4.4, 3], [9, 13.5, 4, 2, 3], [-5, 13.8, 3, 3, 3]];
  vizinhos.forEach(v => tower(...v));
  const tree = (x, z, k = 1) => {
    const g = group(x, z); g.scale.setScalar(k);
    cyl(g, 0.055, 0.6, WOOD, 0, 0.3, 0, 10);
    [[0, 0.8, 0, 0.33, GREEN], [-0.2, 0.68, 0.1, 0.23, GREEN2], [0.21, 0.72, -0.06, 0.24, GREEN], [0.03, 1.08, 0.02, 0.22, GREEN2], [0.06, 0.74, 0.2, 0.2, GREEN2]]
      .forEach(([dx, y, dz, r, m]) => ball(g, r, m, dx, y, dz));
    contact(scene, x, z, 0.55 * k, 0.55 * k);
  };
  [[-9, 6.8], [-9.1, 1], [-9, -7], [-3, -7], [-1, -7.1], [1.4, -7], [9, -7], [9.1, 1.2], [9, 6.6], [6.4, 6.8], [4.6, 6.8], [-0.9, 6.2], [1.6, 3.8], [-8, -4.4], [-8.1, -3], [-13, 0], [13, -1], [13, 9], [-13, 10], [0, 12], [-12, -11], [12, -11]]
    .forEach(([x, z], i) => tree(x, z, 0.82 + (i % 3) * 0.17));
  [[0, 5.6], [0.7, 6.4], [1.7, 5.7], [3, -6.6], [4, -6.5], [5.6, -6.7], [6.8, -6.5], [-2.8, 1], [0.6, 1]].forEach(([x, z], i) => { ball(scene, 0.2 + (i % 3) * 0.04, i % 2 ? GREEN : GREEN2, x, 0.14, z).scale.y = 0.75; });
  // postes e bancos
  [[-8.7, 8.2, 0], [-2, 7.4, 0], [5.4, 7.6, 0], [9.4, 4, 1], [9.4, -3.6, 1], [5, -7.6, 2], [-5.2, -7.6, 2], [-9.4, -0.4, 3]].forEach(([x, z, q]) => {
    const g = group(x, z, -q * Math.PI / 2);
    cyl(g, 0.03, 1.5, STEEL, 0, 0.78, 0, 10); box(g, 0.05, 0.05, 0.4, STEEL, 0, 1.53, 0.18, 0.015); box(g, 0.13, 0.06, 0.24, DARK, 0, 1.52, 0.4, 0.025); box(g, 0.09, 0.015, 0.18, LAMP, 0, 1.485, 0.4, 0.004, false);
  });
  [[0.4, 4.75], [2.2, 6.5]].forEach(([x, z]) => { const g = group(x, z); box(g, 0.8, 0.05, 0.24, WOOD, 0, 0.28, 0, 0.012); box(g, 0.8, 0.2, 0.04, WOOD, 0, 0.45, -0.12, 0.012); [-0.32, 0.32].forEach(dx => box(g, 0.05, 0.25, 0.22, DARK, dx, 0.14, 0, 0.012)); });

  contact(scene, -1.2, -1.6, 3.4, 2.6, 0.18); contact(scene, 5.2, -2.6, 5.6, 4.4);
  vizinhos.forEach(([x, z, w, , d]) => contact(scene, x, z, w, d, 0.05));

  // ---------- marcadores ----------
  const pins = [];
  const pin = (x, y, z, m = BLUE) => {
    const g = group(x, z); g.position.y = y; pins.push({ g, y });
    add(g, new THREE.SphereGeometry(0.3, 24, 18), m, 0, 0.45, 0);
    add(g, new THREE.ConeGeometry(0.24, 0.42, 24), m, 0, 0.14, 0).rotation.x = Math.PI;
    add(g, new THREE.SphereGeometry(0.12, 16, 12), WHITE, 0, 0.45, 0.24, false);
  };
  pin(5.2, 3.3, -2.6, NAVY); pin(-7.7, 1.2, 3.1); pin(-1.9, 1.4, 1.9);
  // sinalizador de área: halo suave, aro fino, arcos girando e onda de pulso
  const desenho = draw => {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const x = c.getContext('2d'); x.translate(512, 512); x.strokeStyle = x.fillStyle = '#0b63f3'; x.lineCap = 'round'; draw(x);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const arco = (x, r, a, b, w, alfa = 1) => { x.globalAlpha = alfa; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, a, b); x.stroke(); };
  const ring = new THREE.Group(); scene.add(ring);
  const camada = (tex, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; ring.add(m); return m;
  };
  // no canvas, o raio 1 da cena equivale a 445 px
  const halo = camada(desenho(x => {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 445);
    g.addColorStop(0, 'rgba(11,99,243,0)'); g.addColorStop(0.55, 'rgba(11,99,243,.02)'); g.addColorStop(1, 'rgba(11,99,243,.2)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 445, 0, 7); x.fill();
    arco(x, 445, 0, 7, 5, 0.75);
  }), 0.072);
  const arcos = camada(desenho(x => {
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      arco(x, 478, a, a + 0.62, 11);
      x.globalAlpha = 1; x.beginPath(); x.arc(Math.cos(a + 0.62) * 478, Math.sin(a + 0.62) * 478, 15, 0, 7); x.fill();
    }
    for (let i = 0; i < 90; i++) { const a = i * Math.PI / 45; arco(x, 420, a, a + 0.012, 7, 0.35); }
  }), 0.074);
  const onda = camada(desenho(x => { arco(x, 445, 0, 7, 22, 0.14); arco(x, 445, 0, 7, 7, 0.6); }), 0.07);
  let ringA = 0;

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
    bins.forEach(({ m, cast, list }) => { add(root, mergeGeometries(list), m, 0, 0, 0, cast); list.forEach(g => g.dispose()); });
  };
  // primeiro o que se mexe (cada um por si), depois o cenário parado
  const spinning = new Set(rolling);
  rolling.forEach(w => merge(w));
  traffic.forEach(v => merge(v.o, spinning));
  people.forEach(p => {
    const juntas = new Set();
    p.pernas.forEach(l => { merge(l.joelho); merge(l.quadril, new Set([l.joelho])); juntas.add(l.quadril); });
    p.bracos.forEach(b => { merge(b.cotovelo); merge(b.ombro, new Set([b.cotovelo])); juntas.add(b.ombro); });
    merge(p.corpo, juntas);
  });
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
    onStop?.(cur);
  };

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
    const real = last && ms ? Math.min((ms - last) / 1000, 0.5) : 0, dt = paused ? 0 : Math.min(real, 0.05); if (ms) last = ms;
    if (drag === null) userAz += dt * 0.11; // giro contínuo
    time += dt; since += real; if (!paused && since > HOLD + MOVE && drag === null) go((cur + 1) % stops.length);
    const s = stops[cur], k = from && !calm ? ease(Math.min(since / MOVE, 1)) : 1, a = from || s;
    goal.set(...s.at);
    if (from) here.at.lerpVectors(from.at, goal, k); else here.at.copy(goal);
    here.w = a.w + (s.w - a.w) * k; here.az = a.az + (s.az - a.az) * k; here.el = a.el + (s.el - a.el) * k;

    cx += (mx - cx) * 0.04; cy += (my - cy) * 0.04;
    const az = here.az + userAz + (calm ? 0 : Math.sin(time * 0.18) * 0.09 + cx * 0.12);
    const elev = here.el + (calm ? 0 : cy * 0.06);
    const t = Math.tan(THREE.MathUtils.degToRad(10)), wide = camera.aspect > 1.2;
    const dist = (wide ? here.w * 0.72 / t : here.w / (t * camera.aspect)) * (el.clientWidth < 600 ? 1.5 : 1);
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
    people.forEach(p => andar(p, dt));
    pins.forEach((p, i) => { p.g.position.y = p.y + Math.sin(time * 2.4 + i) * 0.14; p.g.rotation.y = az; });
    seal.rotation.y = az + Math.sin(time * 0.9) * 0.35;
    seal.position.y = 4.8 + Math.sin(time * 1.4) * 0.12;
    const chegou = !!s.ring && k > 0.55;
    ringA += ((chegou ? 1 : 0) - ringA) * (ms && real ? Math.min(1, real * 6) : 0);
    if (chegou) ring.position.set(s.ring[0], 0, s.ring[1]);
    ring.visible = ringA > 0.01;
    if (ring.visible) {
      if (s.ring) ring.scale.set(s.r, 1, s.r);
      const abre = 0.82 + 0.18 * (1 - (1 - ringA) ** 3), fase = (time * 0.42) % 1;
      halo.scale.setScalar(abre); arcos.scale.setScalar(abre); arcos.rotation.z = time * 0.35;
      onda.scale.setScalar(0.55 + fase * 0.62);
      halo.material.opacity = ringA; arcos.material.opacity = ringA; onda.material.opacity = ringA * Math.sin(fase * Math.PI);
    }

    renderer.render(scene, camera);
    // se a máquina não der conta, baixa a resolução uma vez
    if (dpr > 1.5 && real && real < 0.2) { spent += real; if (++count === 60) { if (spent / count > 0.03) { dpr = 1.5; renderer.setPixelRatio(dpr); resize(); } spent = 0; count = 0; } }
  }
  const observer = new ResizeObserver(() => { if (!disposed) { resize(); frame(0); } });
  observer.observe(el);
  resize();
  renderer.setAnimationLoop(frame);
  // só no ambiente de desenvolvimento: deixa a conferência automática ler câmera e equipe
  if (import.meta.env.DEV) window.__operationScene = { camera, people };

  return {
    go,
    pause(value) { paused = !!value; },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse(o => {
        if (o.geometry) geoBin.add(o.geometry);
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach(x => matBin.add(x));
      });
      geoBin.forEach(g => g.dispose());
      matBin.forEach(m => { m.map?.dispose(); m.dispose(); });
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
      if (import.meta.env.DEV) delete window.__operationScene;
    },
  };
}
