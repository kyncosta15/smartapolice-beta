// @ts-nocheck
// Veículos 3D (caminhão, carro e moto) giráveis, com pontos de informação — portado do protótipo.
// Carregado sob demanda pelo modal do veículo, junto com o Three.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type VehicleKind = 'truck' | 'car' | 'motorcycle';

export interface VehicleSpotInfo {
  name: string;
  title: string;
  text: string;
}

export interface VehicleViewerHandle {
  /** Para a animação e libera GPU, geometrias, materiais e o canvas. */
  dispose: () => void;
}

interface Options {
  /** Sem giro automático (prefers-reduced-motion); o usuário ainda pode arrastar. */
  calm?: boolean;
  onSpot?: (info: VehicleSpotInfo | null) => void;
}

const std = (color, roughness = 0.35, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const PAINT = new THREE.MeshPhysicalMaterial({ color: 0x0b63f3, roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 });
const TEAL = new THREE.MeshPhysicalMaterial({ color: 0x1292bd, roughness: 0.26, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
const PEARL = new THREE.MeshPhysicalMaterial({ color: 0xeef2f8, roughness: 0.22, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 });
const WHITE = new THREE.MeshPhysicalMaterial({ color: 0xf4f6fb, roughness: 0.3, metalness: 0.05, clearcoat: 0.8 });
const GRAPH = std(0x272d37, 0.45, 0.35), RUBBER = std(0x14171d, 0.92, 0), CHROME = std(0xd9dee8, 0.16, 0.95),
  GLASS = new THREE.MeshPhysicalMaterial({ color: 0x1b3358, roughness: 0.04, metalness: 0.6, clearcoat: 1 }),
  LAMP = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c4, emissiveIntensity: 0.75 }),
  TAIL = new THREE.MeshStandardMaterial({ color: 0xd9304a, emissive: 0x8a0f22, emissiveIntensity: 0.6 }),
  AMBER = std(0xf2a33a, 0.3), SEAT = std(0x2b2f38, 0.8, 0);

const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, w, h, d, m, x, y, z, r = 0.03) => add(p, new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.02, h / 2.02, d / 2.02)), m, x, y, z);
const cylZ = (p, r, len, m, x, y, z, seg = 40) => { const o = add(p, new THREE.CylinderGeometry(r, r, len, seg), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };
const tube = (p, pts, r, m) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v))), 48, r, 14), m);
const torus = (p, R, r, m, x, y, z, arc = Math.PI * 2) => add(p, new THREE.TorusGeometry(R, r, 16, 64, arc), m, x, y, z);
const extrude = (p, draw, depth, m, bevel = 0.05) => {
  const s = new THREE.Shape(); draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 40 });
  g.translate(0, 0, -depth / 2);
  return add(p, g, m);
};

// roda com pneu, sulcos, aro, raios e porcas
function wheel(p, x, y, z, R, W, wheels, spokes = 6) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); wheels.push(g);
  torus(g, R * 0.78, R * 0.22, RUBBER, 0, 0, 0).scale.z = W / (R * 0.44);
  for (const k of [-0.3, 0, 0.3]) torus(g, R * 1.0, R * 0.012, GRAPH, 0, 0, k * W);
  cylZ(g, R * 0.6, W * 0.7, GRAPH, 0, 0, 0);
  const side = z < 0 ? -1 : 1, face = side * W * 0.4;
  torus(g, R * 0.56, R * 0.05, CHROME, 0, 0, face);
  for (let i = 0; i < spokes; i++) {
    const a = i / spokes * Math.PI * 2;
    const s = box(g, R * 0.5, R * 0.11, 0.035, CHROME, Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, face, 0.01);
    s.rotation.z = a;
    cylZ(g, R * 0.035, 0.05, GRAPH, Math.cos(a + 0.5) * R * 0.2, Math.sin(a + 0.5) * R * 0.2, face + side * 0.03, 10);
  }
  cylZ(g, R * 0.14, 0.09, CHROME, 0, 0, face + side * 0.01);
}

function truck(wheels) {
  const g = new THREE.Group();
  // chassi e tanque
  for (const z of [-0.33, 0.33]) box(g, 4.5, 0.14, 0.1, GRAPH, 0, 0.68, z);
  cylZ(g, 0.24, 0.3, CHROME, 0.25, 0.6, 0.6).rotation.set(0, 0, Math.PI / 2);
  for (const x of [0.12, 0.38]) torus(g, 0.245, 0.018, GRAPH, x, 0.6, 0.6).rotation.y = Math.PI / 2;
  box(g, 0.55, 0.3, 0.26, GRAPH, 0.2, 0.55, -0.6);
  // baú
  box(g, 2.9, 1.75, 1.6, WHITE, -0.85, 1.66, 0, 0.07);
  box(g, 2.92, 0.14, 1.62, TEAL, -0.85, 0.95, 0, 0.02);
  for (let x = -2.02; x < 0.4; x += 0.4) for (const z of [-0.806, 0.806]) box(g, 0.012, 1.45, 0.006, CHROME, x, 1.78, z, 0.002);
  for (const z of [-0.4, 0.4]) { box(g, 0.02, 1.6, 0.74, WHITE, -2.315, 1.68, z, 0.01); box(g, 0.03, 1.5, 0.028, CHROME, -2.335, 1.68, z * 0.55, 0.008); box(g, 0.04, 0.05, 0.16, GRAPH, -2.34, 1.45, z * 0.55); }
  for (const z of [-0.62, 0.62]) { box(g, 0.05, 0.1, 0.24, TAIL, -2.35, 0.72, z); box(g, 0.05, 0.1, 0.09, AMBER, -2.35, 0.72, z * 1.32); }
  box(g, 0.1, 0.1, 1.55, GRAPH, -2.35, 0.55, 0);
  // cabine
  extrude(g, s => { s.moveTo(0.78, 0.72); s.lineTo(2.3, 0.72); s.quadraticCurveTo(2.42, 0.74, 2.42, 0.9); s.lineTo(2.4, 1.52); s.lineTo(2.18, 2.22); s.quadraticCurveTo(2.12, 2.36, 1.94, 2.36); s.lineTo(0.92, 2.36); s.quadraticCurveTo(0.78, 2.36, 0.78, 2.2); s.closePath(); }, 1.44, TEAL, 0.07);
  // vidros
  extrude(g, s => { s.moveTo(1.42, 1.6); s.lineTo(2.2, 1.6); s.lineTo(2.02, 2.16); s.lineTo(1.42, 2.16); s.closePath(); }, 1.6, GLASS, 0.012);
  const ws = box(g, 0.05, 0.66, 1.3, GLASS, 2.355, 1.9, 0, 0.02); ws.rotation.z = 0.3;
  for (const z of [-0.32, 0.32]) { const w = box(g, 0.02, 0.42, 0.018, GRAPH, 2.4, 1.77, z, 0.006); w.rotation.set(0.7, 0, 0.3); }
  // portas, maçanetas, retrovisores, degraus
  for (const z of [-0.802, 0.802]) {
    box(g, 0.012, 1.4, 0.008, GRAPH, 1.34, 1.5, z, 0.002); box(g, 0.012, 1.4, 0.008, GRAPH, 2.2, 1.45, z, 0.002); box(g, 0.86, 0.012, 0.008, GRAPH, 1.77, 0.82, z, 0.002);
    box(g, 0.16, 0.035, 0.035, CHROME, 1.5, 1.45, z * 1.01);
    tube(g, [[2.14, 1.62, z], [2.34, 1.72, z * 1.2], [2.36, 2.02, z * 1.22]], 0.022, GRAPH);
    box(g, 0.08, 0.38, 0.17, GRAPH, 2.36, 1.93, z * 1.25, 0.04);
    box(g, 0.5, 0.06, 0.16, CHROME, 1.72, 0.58, z * 0.95); box(g, 0.5, 0.06, 0.16, CHROME, 1.72, 0.38, z * 0.98);
  }
  // frente
  box(g, 0.06, 0.46, 0.92, GRAPH, 2.47, 1.14, 0);
  for (let y = 0.98; y <= 1.32; y += 0.085) box(g, 0.03, 0.022, 0.86, CHROME, 2.505, y, 0, 0.008);
  box(g, 0.26, 0.28, 1.56, GRAPH, 2.4, 0.66, 0, 0.09);
  for (const z of [-0.58, 0.58]) { box(g, 0.07, 0.16, 0.28, LAMP, 2.53, 0.68, z, 0.05); box(g, 0.06, 0.09, 0.12, AMBER, 2.5, 0.9, z * 1.16, 0.02); }
  box(g, 0.03, 0.12, 0.4, WHITE, 2.54, 0.6, 0, 0.01);
  // defletor, luzes de teto, escapamento, para-lamas
  extrude(g, s => { s.moveTo(0.82, 2.44); s.quadraticCurveTo(1.2, 2.78, 1.9, 2.44); s.closePath(); }, 1.3, TEAL, 0.03);
  for (const z of [-0.45, -0.15, 0.15, 0.45]) box(g, 0.05, 0.04, 0.08, AMBER, 2.06, 2.43, z);
  cylZ(g, 0.055, 1.7, CHROME, 0.62, 1.55, -0.72, 18).rotation.set(0, 0, 0);
  for (const [x, z] of [[1.95, 0.76], [1.95, -0.76], [-1.45, 0.76], [-1.45, -0.76]]) torus(g, 0.47, 0.05, GRAPH, x, 0.43, z, Math.PI).scale.z = 3;
  for (const z of [-0.74, 0.74]) { wheel(g, 1.95, 0.43, z, 0.43, 0.28, wheels, 8); wheel(g, -1.45, 0.43, z, 0.43, 0.38, wheels, 8); }
  g.position.x = -0.05;
  return g;
}

function car(wheels) {
  const g = new THREE.Group();
  // carroceria com caixas de roda recortadas
  extrude(g, s => {
    s.moveTo(-2.02, 0.5); s.lineTo(-1.74, 0.36); s.absarc(-1.28, 0.38, 0.45, Math.PI, 0, true); s.lineTo(0.86, 0.36);
    s.absarc(1.32, 0.38, 0.45, Math.PI, 0, true); s.lineTo(2.02, 0.42); s.quadraticCurveTo(2.16, 0.55, 2.08, 0.78);
    s.quadraticCurveTo(1.75, 0.98, 0.85, 1.04); s.lineTo(-1.45, 1.1); s.quadraticCurveTo(-2.0, 1.08, -2.08, 0.85); s.closePath();
  }, 1.56, PEARL, 0.1);
  // cabine: vidro e teto
  extrude(g, s => { s.moveTo(-1.5, 1.08); s.quadraticCurveTo(-0.95, 1.66, -0.35, 1.67); s.quadraticCurveTo(0.3, 1.68, 1.0, 1.08); s.closePath(); }, 1.38, GLASS, 0.06);
  extrude(g, s => { s.moveTo(-1.08, 1.55); s.quadraticCurveTo(-0.3, 1.82, 0.42, 1.55); s.quadraticCurveTo(-0.3, 1.7, -1.08, 1.55); }, 1.34, PEARL, 0.05);
  for (const z of [-0.76, 0.76]) {
    tube(g, [[1.0, 1.1, z], [0.42, 1.56, z * 0.96], [-0.35, 1.71, z * 0.95], [-1.02, 1.57, z * 0.96], [-1.52, 1.1, z]], 0.035, PEARL);
    box(g, 0.07, 0.58, 0.03, GRAPH, -0.3, 1.38, z * 1.0);
    const out = z > 0 ? 0.89 : -0.89;
    for (const x of [-1.0, -0.22, 0.72]) box(g, 0.012, 0.58, 0.008, GRAPH, x, 0.76, out, 0.002);
    for (const x of [-0.75, 0.05]) box(g, 0.18, 0.035, 0.03, CHROME, x, 0.93, out);
    box(g, 1.55, 0.1, 0.05, GRAPH, 0.02, 0.42, out * 0.98);
    box(g, 0.2, 0.13, 0.18, PEARL, 0.9, 1.14, z * 1.24, 0.06); box(g, 0.02, 0.09, 0.13, CHROME, 0.79, 1.14, z * 1.24); box(g, 0.1, 0.04, 0.16, GRAPH, 0.92, 1.08, z * 1.12);
    torus(g, 0.47, 0.035, GRAPH, -1.28, 0.38, out, Math.PI); torus(g, 0.47, 0.035, GRAPH, 1.32, 0.38, out, Math.PI);
  }
  for (const z of [-0.6, 0.6]) { box(g, 0.1, 0.12, 0.34, LAMP, 2.14, 0.76, z, 0.05); box(g, 0.08, 0.12, 0.36, TAIL, -2.15, 0.88, z, 0.04); box(g, 0.06, 0.08, 0.2, LAMP, 2.17, 0.5, z * 1.05, 0.03); }
  box(g, 0.08, 0.22, 0.66, GRAPH, 2.17, 0.62, 0, 0.05);
  for (let y = 0.56; y <= 0.7; y += 0.045) box(g, 0.02, 0.014, 0.62, CHROME, 2.215, y, 0, 0.005);
  box(g, 0.02, 0.12, 0.4, CHROME, 2.18, 0.45, 0); box(g, 0.02, 0.12, 0.4, CHROME, -2.19, 0.66, 0);
  cylZ(g, 0.07, 0.16, CHROME, -2.08, 0.42, 0.5, 20).rotation.set(0, 0, Math.PI / 2);
  tube(g, [[-1.0, 1.72, 0], [-1.15, 1.86, 0]], 0.015, GRAPH);
  for (const z of [-0.78, 0.78]) { wheel(g, -1.28, 0.38, z, 0.38, 0.27, wheels, 10); wheel(g, 1.32, 0.38, z, 0.38, 0.27, wheels, 10); }
  return g;
}

function spoked(p, x, y, R, wheels) {
  const g = new THREE.Group(); g.position.set(x, y, 0); p.add(g); wheels.push(g);
  torus(g, R - 0.075, 0.075, RUBBER, 0, 0, 0);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; const k = box(g, 0.045, 0.05, 0.16, RUBBER, Math.cos(a) * R, Math.sin(a) * R, 0, 0.01); k.rotation.z = a; }
  torus(g, R - 0.17, 0.028, GRAPH, 0, 0, 0);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, z = i % 2 ? 0.05 : -0.05; tube(g, [[0, 0, z], [Math.cos(a + 0.35) * (R - 0.18), Math.sin(a + 0.35) * (R - 0.18), 0]], 0.006, CHROME); }
  cylZ(g, 0.07, 0.18, CHROME, 0, 0, 0);
  torus(g, 0.19, 0.012, CHROME, 0, 0, 0.09); torus(g, 0.14, 0.022, GRAPH, 0, 0, 0.085);
}

function moto(wheels) {
  const g = new THREE.Group();
  spoked(g, -1.15, 0.56, 0.56, wheels); spoked(g, 1.2, 0.6, 0.6, wheels);
  for (const z of [-0.14, 0.14]) {
    tube(g, [[1.2, 0.55, z], [0.95, 1.05, z], [0.72, 1.5, z]], 0.035, CHROME);
    tube(g, [[1.02, 0.91, z], [0.93, 1.09, z]], 0.052, GRAPH);
    tube(g, [[-1.15, 0.55, z], [-0.55, 0.62, z], [-0.15, 0.68, z]], 0.05, GRAPH);
    tube(g, [[0.68, 1.36, z * 0.6], [0.1, 1.05, z], [-0.55, 1.12, z], [-1.25, 1.2, z * 0.7]], 0.036, TEAL);
    tube(g, [[0.68, 1.3, z * 0.6], [0.45, 0.55, z], [-0.15, 0.55, z], [-0.55, 1.1, z]], 0.032, GRAPH);
    tube(g, [[-0.62, 1.08, z * 1.2], [-1.15, 0.6, z * 1.2]], 0.028, CHROME);
    for (let i = 0; i < 6; i++) { const t = i / 6; torus(g, 0.052, 0.012, TEAL, -0.66 - t * 0.36, 1.045 - t * 0.33, z * 1.2).rotation.set(Math.PI / 2, -0.84, 0); }
  }
  // motor com aletas e escapamento
  box(g, 0.6, 0.34, 0.36, GRAPH, 0.06, 0.7, 0, 0.1);
  for (let i = 0; i < 6; i++) box(g, 0.34, 0.022, 0.42, CHROME, 0.14, 0.9 + i * 0.05, 0, 0.008);
  cylZ(g, 0.17, 0.44, CHROME, -0.08, 0.68, 0); cylZ(g, 0.08, 0.48, TEAL, -0.08, 0.68, 0);
  tube(g, [[0.38, 0.92, 0.18], [0.62, 0.6, 0.24], [0.3, 0.38, 0.26], [-0.45, 0.4, 0.27]], 0.055, CHROME);
  tube(g, [[-0.45, 0.4, 0.27], [-1.0, 0.52, 0.29], [-1.5, 0.66, 0.29]], 0.1, CHROME);
  cylZ(g, 0.06, 0.02, GRAPH, -1.52, 0.668, 0.29).rotation.set(0, Math.PI / 2, 0);
  // tanque, banco, rabeta, para-lamas
  extrude(g, s => { s.moveTo(-0.14, 1.17); s.quadraticCurveTo(0.05, 1.56, 0.42, 1.52); s.quadraticCurveTo(0.72, 1.46, 0.72, 1.28); s.quadraticCurveTo(0.35, 1.12, -0.14, 1.17); }, 0.3, TEAL, 0.09);
  cylZ(g, 0.06, 0.03, CHROME, 0.3, 1.63, 0).rotation.set(0, 0, 0);
  box(g, 0.82, 0.13, 0.3, SEAT, -0.55, 1.24, 0, 0.06);
  extrude(g, s => { s.moveTo(-0.92, 1.2); s.lineTo(-1.55, 1.42); s.quadraticCurveTo(-1.66, 1.3, -1.45, 1.2); s.closePath(); }, 0.22, TEAL, 0.04);
  box(g, 0.05, 0.09, 0.2, TAIL, -1.63, 1.34, 0);
  // para-lama alto (bico), para-lama traseiro, aletas, bagageiro
  extrude(g, s => { s.moveTo(0.78, 1.2); s.quadraticCurveTo(1.25, 1.34, 1.85, 1.14); s.lineTo(1.82, 1.09); s.quadraticCurveTo(1.25, 1.2, 0.8, 1.1); s.closePath(); }, 0.2, TEAL, 0.025);
  torus(g, 0.68, 0.035, GRAPH, -1.15, 0.56, 0, Math.PI * 0.34).rotation.z = 0.95;
  for (const z of [-0.2, 0.2]) {
    const f = extrude(g, s => { s.moveTo(0.28, 1.44); s.lineTo(0.84, 1.36); s.lineTo(0.66, 0.98); s.lineTo(0.42, 1.14); s.closePath(); }, 0.04, TEAL, 0.02); f.position.z = z;
    box(g, 0.3, 0.035, 0.012, WHITE, 0.55, 1.26, z * 1.24, 0.005).rotation.z = -0.5;
    const side = extrude(g, s => { s.moveTo(-0.95, 1.17); s.lineTo(-0.18, 1.14); s.lineTo(-0.42, 0.86); s.closePath(); }, 0.03, GRAPH, 0.02); side.position.z = z * 0.85;
    tube(g, [[-1.28, 1.42, z * 0.8], [-1.72, 1.45, z * 0.8]], 0.022, GRAPH);
  }
  tube(g, [[-1.72, 1.45, -0.16], [-1.82, 1.45, 0], [-1.72, 1.45, 0.16]], 0.022, GRAPH);
  // guidão, farol, painel, retrovisores
  tube(g, [[0.66, 1.56, -0.42], [0.72, 1.6, -0.16], [0.72, 1.6, 0.16], [0.66, 1.56, 0.42]], 0.028, GRAPH);
  for (const z of [-0.4, 0.4]) {
    cylZ(g, 0.045, 0.18, RUBBER, 0.66, 1.56, z * 1.08);
    tube(g, [[0.7, 1.6, z * 0.7], [0.74, 1.8, z * 1.05], [0.66, 1.9, z * 1.2]], 0.015, CHROME);
    add(g, new THREE.SphereGeometry(0.075, 24, 18), GRAPH, 0.66, 1.91, z * 1.22).scale.x = 0.5;
    box(g, 0.09, 0.06, 0.06, AMBER, 0.98, 1.3, z * 0.55);
  }
  add(g, new THREE.SphereGeometry(0.17, 40, 30), TEAL, 0.94, 1.36, 0).scale.x = 0.85;
  cylZ(g, 0.13, 0.03, LAMP, 1.085, 1.36, 0).rotation.set(0, 0, Math.PI / 2);
  torus(g, 0.135, 0.018, CHROME, 1.09, 1.36, 0).rotation.y = Math.PI / 2;
  box(g, 0.1, 0.07, 0.18, GRAPH, 0.82, 1.6, 0);
  return g;
}

const KINDS = {
  truck: { build: truck, w: 6.4, h: 1.35, spots: [
    ['Cabine', [2.45, 2.0, 0.5], 'Condutor e alocação', 'Responsável, obra e período em que o veículo está com cada pessoa.'],
    ['Baú', [-1.4, 2.6, 0.6], 'Carga segurada', 'Cobertura e apólice vinculadas ao implemento.'],
    ['Rodagem', [-2.0, 0.45, 1.0], 'Manutenção', 'Revisões por quilometragem e histórico de serviços.'],
    ['Tacógrafo', [1.5, 1.2, 0.95], 'Vistoria obrigatória', 'Validade do certificado e próximos vencimentos.']] },
  car: { build: car, w: 5.4, h: 0.9, spots: [
    ['Para-brisa', [0.75, 1.45, 0.3], 'Vidros', 'Assistência e sinistros de vidro ligados à placa.'],
    ['Seguro', [-0.3, 1.78, 0], 'Apólice', 'Vigência, franquia e situação do seguro.'],
    ['Motor', [1.75, 1.05, 0.5], 'Manutenção', 'Próxima revisão e histórico.'],
    ['Placa', [-2.2, 0.66, 0.2], 'CRLV e FIPE', 'Documentos do veículo e valor de mercado.']] },
  motorcycle: { build: moto, w: 4.1, h: 0.95, spots: [
    ['Tanque', [0.3, 1.65, 0.15], 'Identificação', 'Placa, chassi e RENAVAM.'],
    ['Motor', [0.1, 0.85, 0.3], 'Manutenção', 'Revisões e serviços realizados.'],
    ['Pneus', [1.2, 0.15, 0.2], 'Rodagem', 'Trocas e alertas por quilometragem.'],
    ['Seguro', [-0.6, 1.35, 0.2], 'Apólice', 'Cobertura e vencimento.']] },
};


function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 20, 128, 128, 126);
  gr.addColorStop(0, 'rgba(20,30,70,.5)'); gr.addColorStop(0.6, 'rgba(20,30,70,.22)'); gr.addColorStop(1, 'rgba(20,30,70,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Monta o veículo da categoria dentro de `el`. Retorna null quando o navegador não oferece WebGL. */
export function mountVehicleViewer(el: HTMLElement, kind: VehicleKind, { calm = false, onSpot }: Options = {}): VehicleViewerHandle | null {
  const K = KINDS[kind];
  if (!K) return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio * 1.4, 1.75), 2.5));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(4, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8c9ac4, 0.5));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; floor.scale.set(K.w * 1.15, 3.4, 1); scene.add(floor);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

  const wheels = [];
  const group = K.build(wheels);
  scene.add(group);

  const cv = renderer.domElement;
  el.prepend(cv);
  let az = 0.75, elev = 0.28, drag = null, spin = !calm, disposed = false;

  const spots = K.spots.map(([name, pos, title, text]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sc-spot'; b.dataset.t = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', 'false');
    el.append(b);
    b.onclick = e => {
      e.stopPropagation(); spin = false;
      spots.forEach(s => s.el.setAttribute('aria-pressed', String(s.el === b)));
      onSpot?.({ name, title, text });
    };
    return { el: b, pos: new THREE.Vector3(...pos) };
  });

  cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; spin = false; cv.setPointerCapture(e.pointerId); };
  cv.onpointerup = cv.onpointercancel = () => { drag = null; };
  cv.onpointermove = e => {
    if (!drag) return;
    az -= (e.clientX - drag[0]) * 0.008; elev = Math.max(0.04, Math.min(0.9, elev + (e.clientY - drag[1]) * 0.004));
    drag = [e.clientX, e.clientY];
  };

  const v = new THREE.Vector3();
  let last = 0, size = '';
  renderer.setSize(1, 1, false);
  renderer.setAnimationLoop(ms => {
    if (disposed || !el.isConnected || !el.clientWidth) return;
    const dt = last ? Math.min((ms - last) / 1000, 0.05) : 0; last = ms;
    const w = el.clientWidth, h = el.clientHeight;
    if (size !== w + 'x' + h) { size = w + 'x' + h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    if (spin) az += dt * 0.22;
    const t = Math.tan(THREE.MathUtils.degToRad(12));
    const dist = Math.max(K.w * 0.56 / (t * camera.aspect), 2.1 / t);
    camera.position.set(Math.sin(az) * Math.cos(elev) * dist, K.h + Math.sin(elev) * dist, Math.cos(az) * Math.cos(elev) * dist);
    camera.lookAt(0, K.h * 0.85, 0);
    renderer.render(scene, camera);
    for (const s of spots) {
      v.copy(s.pos).add(group.position);
      const facing = v.x * camera.position.x + v.z * camera.position.z > -0.6 * dist;
      v.project(camera);
      s.el.style.transform = `translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`;
      s.el.hidden = !facing;
    }
  });

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      cv.onpointerdown = cv.onpointerup = cv.onpointercancel = cv.onpointermove = null;
      spots.forEach(s => s.el.remove());
      scene.traverse(o => {
        o.geometry?.dispose();
        const m = o.material;
        (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { x.map?.dispose(); x.dispose(); });
      });
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      cv.remove();
    },
  };
}
