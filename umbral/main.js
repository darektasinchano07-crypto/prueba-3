// Umbral: one continuous 3D world. The page scroll drives the camera along a path;
// each section of the page has a stop on that path.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const U = window.umbral;
const loading = document.getElementById('loading');
const canvas = document.getElementById('world');

const C = {
  night: 0x1b120c, wall: 0x3a2418, walnut: 0x6b3f24, walnutDark: 0x3b2216, floor: 0x2a1a11,
  cream: 0xf2e7da, accent: 0xed4d22, sage: 0xa9b585, lamp: 0xffb06a, steel: 0xb9b2aa, coffee: 0x2a140a
};

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('no-gl');
  loading.textContent = 'Tu navegador no muestra 3D; el recorrido sigue en texto.';
  setTimeout(() => loading.classList.add('off'), 4000);
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(C.night, 14, 48);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 260);

/* ---------------- helpers ---------------- */
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
const glow = (color, intensity = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity });
function box(w, h, d, m, x = 0, y = 0, z = 0, parent = scene) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); parent.add(b); return b;
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.min(1, Math.max(0, t));
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = softDot();
function halo(color, size, x, y, z, opacity = 0.5) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); scene.add(s); return s;
}

/* ---------------- sky that follows the hour in Madrid ---------------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x0e0a12) }, bottom: { value: new THREE.Color(0x3a2016) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float t = smoothstep(-0.15, 0.6, vP.y); gl_FragColor = vec4(mix(bottom, top, t), 1.); }'
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat);
scene.add(sky);
const SKY = [ // hour, top, bottom
  [0, 0x0b0910, 0x24150f], [6, 0x1a1626, 0x5a2e22], [8, 0x4f6f8f, 0xe2a77a], [12, 0x6f98bd, 0xe9d2b4],
  [17, 0x5d7896, 0xe8b88a], [19.5, 0x2c2238, 0xd2683c], [21, 0x120e18, 0x3a1f16], [24, 0x0b0910, 0x24150f]
];
function skyAt(h) {
  for (let i = 0; i < SKY.length - 1; i++) if (h >= SKY[i][0] && h <= SKY[i + 1][0]) {
    const t = (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]);
    return [new THREE.Color(SKY[i][1]).lerp(new THREE.Color(SKY[i + 1][1]), t), new THREE.Color(SKY[i][2]).lerp(new THREE.Color(SKY[i + 1][2]), t)];
  }
  return [new THREE.Color(SKY[0][1]), new THREE.Color(SKY[0][2])];
}

/* ---------------- light ---------------- */
const hemi = new THREE.HemisphereLight(0xffd8b0, 0x140c08, 0.55);
scene.add(hemi);
const moon = new THREE.DirectionalLight(0x9fb3d9, 0.5);
moon.position.set(-8, 12, 14); scene.add(moon);

/* ---------------- street and façade (scene 0) ---------------- */
const WINDOW = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const g = c.getContext('2d');
  const r = g.createLinearGradient(0, 0, 0, 384); r.addColorStop(0, '#5a2c14'); r.addColorStop(0.55, '#c9733a'); r.addColorStop(1, '#3a1d0e');
  g.fillStyle = r; g.fillRect(0, 0, 512, 384);
  for (const x of [110, 260, 410]) { // pendant lamps
    g.strokeStyle = 'rgba(20,10,5,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 90); g.stroke();
    const l = g.createRadialGradient(x, 104, 2, x, 104, 70); l.addColorStop(0, 'rgba(255,230,180,1)'); l.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = l; g.fillRect(x - 80, 30, 160, 160);
    g.fillStyle = '#1a0d06'; g.beginPath(); g.moveTo(x - 30, 104); g.lineTo(x + 30, 104); g.lineTo(x + 8, 84); g.lineTo(x - 8, 84); g.fill();
  }
  g.fillStyle = 'rgba(25,12,6,.92)'; g.fillRect(0, 300, 512, 84); // counter
  for (const [x, h] of [[70, 70], [190, 95], [330, 60], [450, 85]]) { g.beginPath(); g.ellipse(x, 300 - h / 2, 26, h / 2, 0, 0, Math.PI * 2); g.fill(); } // people
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const street = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), mat(0x1c1714, { roughness: 0.35, metalness: 0.25 }));
street.rotation.x = -Math.PI / 2; street.position.set(0, 0, 14); scene.add(street);
box(30, 0.12, 2.6, mat(0x3a332e, { roughness: 0.9 }), 0, 0.06, 1.3); // pavement

const facadeMat = mat(0x2b1a12, { roughness: 0.85 });
const trimMat = mat(C.walnutDark, { roughness: 0.5 });
box(5.9, 7, 0.4, facadeMat, -4.05, 3.5, 0);  // left of the door
box(5.9, 7, 0.4, facadeMat, 4.05, 3.5, 0);   // right
box(2.2, 3.9, 0.4, facadeMat, 0, 5.05, 0);   // above the door
box(0.16, 3.1, 0.5, trimMat, -1.1, 1.55, 0); // jambs
box(0.16, 3.1, 0.5, trimMat, 1.1, 1.55, 0);
box(2.36, 0.16, 0.5, trimMat, 0, 3.1, 0);
box(14.4, 0.3, 0.6, trimMat, 0, 7.1, 0.05);   // cornice
// shop windows, lit from inside
for (const x of [-4.1, 4.1]) {
  box(3.4, 2.6, 0.06, new THREE.MeshBasicMaterial({ map: WINDOW }), x, 2.05, 0.23);
  box(3.6, 0.14, 0.3, trimMat, x, 0.72, 0.3);
  box(3.6, 0.14, 0.3, trimMat, x, 3.4, 0.3);
  box(0.12, 2.8, 0.3, trimMat, x, 2.05, 0.3);
  // silhouettes of shelves behind the glass
  for (let k = 0; k < 3; k++) box(3.2, 0.05, 0.1, mat(0x2a160c), x, 1.2 + k * 0.7, 0.27);
}
// awning
const awning = box(3.4, 0.08, 1.4, mat(C.accent, { roughness: 0.8 }), 0, 3.55, 0.75);
awning.rotation.x = 0.28;
// sign
function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1b120c'; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#f2e7da'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 150px Figtree, system-ui, sans-serif'; g.fillText('Umbral', 512, 112);
  g.font = '500 44px Figtree, system-ui, sans-serif'; g.fillStyle = '#cdbba8'; g.fillText('café de especialidad', 512, 210);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: signTexture() }));
sign.position.set(0, 4.9, 0.22); scene.add(sign);
document.fonts?.load('800 100px Figtree').then(() => { sign.material.map = signTexture(); sign.material.needsUpdate = true; });

// the door: two leaves on hinges
const doors = [];
for (const side of [-1, 1]) {
  const hinge = new THREE.Group();
  hinge.position.set(side * 1.02, 0, 0.05);
  const leaf = new THREE.Group();
  leaf.position.x = -side * 0.51;
  box(1.0, 3.0, 0.08, mat(C.accent, { roughness: 0.55 }), 0, 1.5, 0, leaf);
  box(0.66, 1.7, 0.09, new THREE.MeshStandardMaterial({ color: 0x1a0f09, emissive: 0xffa55c, emissiveIntensity: 0.55, roughness: 0.2 }), 0, 1.85, 0, leaf);
  box(0.05, 0.42, 0.06, mat(C.steel, { metalness: 0.9, roughness: 0.25 }), side * 0.36, 1.25, 0.08, leaf);
  hinge.add(leaf); scene.add(hinge); doors.push({ hinge, side });
}
// street lamp
box(0.1, 4.2, 0.1, mat(0x111111, { metalness: 0.6, roughness: 0.4 }), -7.2, 2.1, 4.5);
box(0.5, 0.35, 0.5, glow(0xffc27a, 2.2), -7.2, 4.3, 4.5);
halo(0xffb070, 3.2, -7.2, 4.3, 4.5, 0.45);
const streetLight = new THREE.PointLight(0xffb070, 14, 14, 2);
streetLight.position.set(-7.2, 4, 4.6); scene.add(streetLight);
const doorLight = new THREE.PointLight(0xffa860, 10, 9, 2);
doorLight.position.set(0, 2.6, 1.6); scene.add(doorLight);
halo(0xffa860, 4, 0, 1.6, -0.6, 0.18);

/* ---------------- the room (scenes 1 to 6) ---------------- */
const ROOM_W = 12, ROOM_D = 42, CEIL = 4.4;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), mat(C.floor, { roughness: 0.55 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.002, -ROOM_D / 2); scene.add(floor);
// floor boards
for (let i = -5; i <= 5; i++) box(0.02, 0.004, ROOM_D, mat(0x1a100a), i, 0.006, -ROOM_D / 2);
box(ROOM_W, 0.1, ROOM_D, mat(0x24170f, { roughness: 0.95 }), 0, CEIL, -ROOM_D / 2);
const wallMat = mat(C.wall, { roughness: 0.9 });
box(0.3, CEIL, ROOM_D, wallMat, -ROOM_W / 2, CEIL / 2, -ROOM_D / 2);
box(0.3, CEIL, ROOM_D, wallMat, ROOM_W / 2, CEIL / 2, -ROOM_D / 2);
// wall panelling
for (const x of [-ROOM_W / 2 + 0.17, ROOM_W / 2 - 0.17]) box(0.04, 1.1, ROOM_D, mat(C.walnut, { roughness: 0.5 }), x, 0.55, -ROOM_D / 2);
// beams
for (let z = -3; z > -ROOM_D; z -= 4.5) box(ROOM_W, 0.25, 0.3, mat(0x2e1d13), 0, CEIL - 0.15, z);

// back wall with a round window you will fly through
{
  const shape = new THREE.Shape();
  shape.moveTo(-ROOM_W / 2, 0); shape.lineTo(ROOM_W / 2, 0); shape.lineTo(ROOM_W / 2, CEIL); shape.lineTo(-ROOM_W / 2, CEIL); shape.lineTo(-ROOM_W / 2, 0);
  const hole = new THREE.Path(); hole.absarc(0, 2.3, 1.6, 0, Math.PI * 2, true); shape.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false, curveSegments: 48 }), wallMat);
  wall.position.set(0, 0, -ROOM_D - 0.35); scene.add(wall);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.07, 12, 64), mat(C.walnut, { roughness: 0.4 }));
  ring.position.set(0, 2.3, -ROOM_D + 0.02); scene.add(ring);
}
// the sun or moon outside that window
const sun = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }));
scene.add(sun);
const sunHalo = halo(0xffc890, 7, 0, 0, 0, 0.35);
sunHalo.material.fog = false;

// pendant lamps
const lamps = [];
for (const [x, z] of [[2.6, -5.5], [2.6, -10.5], [-1.2, -15], [0.8, -21], [2.8, -27], [-2.6, -32], [-3.4, -38.5]]) {
  const g = new THREE.Group(); g.position.set(x, CEIL, z); scene.add(g);
  box(0.015, 1.3, 0.015, mat(0x111111), 0, -0.65, 0, g);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.36, 32, 1, true), mat(0x1c120c, { side: THREE.DoubleSide, roughness: 0.4, metalness: 0.4 }));
  shade.position.y = -1.42; g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), glow(C.lamp, 3));
  bulb.position.y = -1.58; g.add(bulb);
  const h = halo(C.lamp, 1.4, x, CEIL - 1.6, z, 0.35);
  lamps.push({ g, bulb, h, phase: Math.random() * 6 });
}
const roomLights = [];
for (const [x, z] of [[2.4, -7.5], [-0.6, -16], [2.2, -26], [-1.6, -33.5]]) {
  const l = new THREE.PointLight(C.lamp, 16, 13, 1.6); l.position.set(x, CEIL - 1.8, z); scene.add(l); roomLights.push(l);
}

// the long walnut counter (scene 1)
const counter = new THREE.Group(); counter.position.set(3.4, 0, -9); scene.add(counter);
box(1.2, 1.0, 9, mat(C.walnut, { roughness: 0.45 }), 0, 0.5, 0, counter);
box(1.4, 0.07, 9.2, mat(0x8a5634, { roughness: 0.3 }), 0, 1.04, 0, counter);
// machines and jars on the counter
box(0.7, 0.55, 0.9, mat(C.steel, { metalness: 0.85, roughness: 0.25 }), 0, 1.35, -1.8, counter);
box(0.3, 0.6, 0.3, mat(0x222222, { metalness: 0.5, roughness: 0.3 }), 0.1, 1.38, 1.2, counter);
for (let i = 0; i < 5; i++) {
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05 }));
  jar.position.set(-0.3, 1.23, 2.4 + i * 0.32); counter.add(jar);
  const beans = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 16), mat([0x3b2010, 0x5a3218, 0x2a160b, 0x6b4020, 0x3b2010][i]));
  beans.position.set(-0.3, 1.17, 2.4 + i * 0.32); counter.add(beans);
}
// stools
for (let i = 0; i < 5; i++) {
  const z = -12.4 + i * 1.6;
  box(0.06, 0.75, 0.06, mat(0x111111, { metalness: 0.6 }), 2.4, 0.38, z);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 24), mat(C.accent, { roughness: 0.6 }));
  seat.position.set(2.4, 0.78, z); scene.add(seat);
}
// shelves with bags on the right wall
const bagColors = [C.accent, C.sage, C.cream, 0xc9a47a, C.accent, C.cream];
for (let r = 0; r < 3; r++) {
  box(0.35, 0.05, 6, mat(C.walnut, { roughness: 0.5 }), ROOM_W / 2 - 0.35, 1.7 + r * 0.7, -9);
  for (let i = 0; i < 9; i++) {
    const b = box(0.2, 0.42, 0.3, mat(bagColors[(i + r * 2) % bagColors.length], { roughness: 0.85 }), ROOM_W / 2 - 0.35, 1.94 + r * 0.7, -11.6 + i * 0.62);
    b.rotation.y = (Math.random() - 0.5) * 0.2;
  }
}
// the roaster at the back left
const roaster = new THREE.Group(); roaster.position.set(-4.2, 0, -24); scene.add(roaster);
{
  const blk = mat(0x1d1d1f, { metalness: 0.6, roughness: 0.35 });
  box(1.6, 1.0, 1.2, blk, 0, 0.5, 0, roaster);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 40), mat(C.accent, { metalness: 0.4, roughness: 0.35 }));
  drum.rotation.z = Math.PI / 2; drum.position.set(0, 1.45, 0); roaster.add(drum);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 40), mat(C.steel, { metalness: 0.9, roughness: 0.2 }));
  face.rotation.z = Math.PI / 2; face.position.set(0.58, 1.45, 0); roaster.add(face);
  const hopper = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 32, 1, true), mat(C.steel, { metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }));
  hopper.rotation.x = Math.PI; hopper.position.set(-0.1, 2.25, 0); roaster.add(hopper);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 16), mat(C.steel, { metalness: 0.9, roughness: 0.3 }));
  pipe.position.set(-0.6, 3.1, -0.3); roaster.add(pipe);
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 40), mat(C.steel, { metalness: 0.9, roughness: 0.3 }));
  tray.position.set(1.4, 0.95, 0); roaster.add(tray);
  roaster.userData.drum = drum;
}

/* ---------------- coffee beans ---------------- */
function beanGeometry(seg = 1) {
  const g = new THREE.SphereGeometry(1, 36 * seg, 24 * seg);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let x = v.x, y = v.y * 0.68, z = v.z * 1.32;
    if (y > 0) {
      const cx = Math.sin(z * 2.2) * 0.07; // the S-shaped crease
      const crease = Math.exp(-((x - cx) ** 2) / 0.01);
      y = y * 0.82 - crease * 0.2 * (y / 0.68);
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------------- scene 2: origin, a cloud of beans and three cherries ---------------- */
const CLOUD = new THREE.Vector3(-0.6, 2.4, -15.2);
const BEANS = 380;
const beanMesh = new THREE.InstancedMesh(beanGeometry(0.5), mat(0xffffff, { roughness: 0.45 }), BEANS);
const beanData = [];
{
  const col = new THREE.Color();
  const tones = [0x7a4524, 0x5a3218, 0x9a6034, 0xa3b07a, 0x4a2814];
  for (let i = 0; i < BEANS; i++) {
    const r = 0.6 + Math.random() * 2.6, a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1);
    const home = new THREE.Vector3(Math.sin(b) * Math.cos(a) * r * 1.5, Math.cos(b) * r * 0.75, Math.sin(b) * Math.sin(a) * r).add(CLOUD);
    beanData.push({ home, pos: home.clone(), vel: new THREE.Vector3(), rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), spin: new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)), s: 0.085 + Math.random() * 0.05, ph: Math.random() * 6 });
    beanMesh.setColorAt(i, col.setHex(tones[i % tones.length]));
  }
  beanMesh.instanceColor.needsUpdate = true;
}
scene.add(beanMesh);
const cherries = [];
const cherryPos = [new THREE.Vector3(-2.1, 2.9, -14.4), new THREE.Vector3(0.1, 1.7, -14.0), new THREE.Vector3(0.9, 3.2, -15.6)];
cherryPos.forEach((p, i) => {
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xb3171c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2 }));
  m.scale.set(1, 1.08, 1); g.add(m);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.16, 8), mat(0x4a5a2a));
  stem.position.y = 0.24; stem.rotation.z = 0.3; g.add(stem);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 8), mat(0x5d7a3a, { roughness: 0.6 }));
  leaf.scale.set(1, 0.12, 0.45); leaf.position.set(0.1, 0.3, 0); leaf.rotation.z = -0.4; g.add(leaf);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: C.cream, transparent: true, opacity: 0 }));
  g.add(ring);
  m.userData.origin = i;
  cherries.push({ g, m, ring, sel: 0 });
});

/* ---------------- scene 3: roast, one big bean ---------------- */
const BIG = new THREE.Vector3(0, 2.05, -21.3);
const bigBean = new THREE.Mesh(beanGeometry(2), new THREE.MeshPhysicalMaterial({ color: 0x8a9a5b, roughness: 0.6, clearcoat: 0, clearcoatRoughness: 0.3 }));
bigBean.position.copy(BIG); bigBean.scale.setScalar(0.9); scene.add(bigBean);
const roastLight = new THREE.PointLight(0xffd8b0, 10, 8, 1.8);
roastLight.position.set(1.8, 3.6, -19.6); scene.add(roastLight);
const ROAST_STOPS = [[0, 0x8a9a5b, 0.65, 0], [34, 0x9a6433, 0.6, 0.05], [67, 0x5a3018, 0.5, 0.25], [100, 0x22120a, 0.28, 0.85]];
// smoke wisps from the bean when it is dark
const SMOKE = 60;
const smokeGeo = new THREE.BufferGeometry();
smokeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SMOKE * 3), 3));
const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({ map: DOT, size: 0.34, color: 0xcbb8a6, transparent: true, opacity: 0, depthWrite: false }));
scene.add(smoke);
const smokeP = Array.from({ length: SMOKE }, () => ({ x: 0, y: Math.random() * 2, z: 0, life: Math.random() }));

/* ---------------- scene 4: the brew bar ---------------- */
const BREW = new THREE.Vector3(2.9, 0, -27.2);
const brewTable = new THREE.Group(); brewTable.position.copy(BREW); scene.add(brewTable);
box(1.9, 1.0, 1.1, mat(C.walnut, { roughness: 0.45 }), 0, 0.5, 0, brewTable);
box(2.0, 0.06, 1.2, mat(0xd8cfc4, { roughness: 0.25 }), 0, 1.03, 0, brewTable); // stone top
const ceramic = mat(C.cream, { roughness: 0.3 });

function makeCup(r = 0.17, h = 0.2, color = C.cream) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(r * (0.72 + 0.28 * Math.sin(t * Math.PI / 2)), t * h)); }
  pts.push(new THREE.Vector2(r * 0.93, h)); pts.push(new THREE.Vector2(r * 0.9, h * 0.15));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat(color, { roughness: 0.3, side: THREE.DoubleSide }));
  g.add(body);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(h * 0.28, r * 0.12, 10, 24, Math.PI * 1.2), mat(color, { roughness: 0.3 }));
  handle.position.set(r * 1.02, h * 0.55, 0); handle.rotation.z = -Math.PI * 0.6; g.add(handle);
  const liquid = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, 40), mat(C.coffee, { roughness: 0.15 }));
  liquid.rotation.x = -Math.PI / 2; liquid.position.y = h * 0.8; g.add(liquid);
  g.userData = { liquid, h, r, body };
  return g;
}
function setFill(cup, f) {
  const { liquid, h, r } = cup.userData;
  liquid.visible = f > 0.02;
  liquid.position.y = h * (0.12 + 0.75 * f);
  const w = 0.72 + 0.28 * Math.sin(Math.min(1, 0.12 + 0.75 * f) * Math.PI / 2);
  liquid.scale.setScalar(w / 0.88 * 0.97);
}

// three methods share the same spot
const methods = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
methods.forEach(m => { m.position.set(0, 1.06, 0); brewTable.add(m); });
// V60
const v60Cup = makeCup(0.2, 0.26); methods[0].add(v60Cup);
{
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 40, 1, true), mat(C.cream, { roughness: 0.25, side: THREE.DoubleSide }));
  cone.rotation.x = Math.PI; cone.position.y = 0.5; methods[0].add(cone);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 40), ceramic);
  base.position.y = 0.32; methods[0].add(base);
  const grounds = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), mat(0x3b2010, { roughness: 0.9 }));
  grounds.rotation.x = -Math.PI / 2; grounds.position.y = 0.55; methods[0].add(grounds);
}
// Chemex
const chemexCoffee = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 32), mat(C.coffee, { roughness: 0.1, transparent: true, opacity: 0.92 }));
{
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; const y = t * 0.9; const r = 0.08 + 0.2 * Math.abs(Math.cos(t * Math.PI)) ** 0.8 + (t < 0.5 ? 0.04 : 0); pts.push(new THREE.Vector2(r, y)); }
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.28, side: THREE.DoubleSide, clearcoat: 1 }));
  methods[1].add(glass);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.16, 32), mat(0x9a6a3e, { roughness: 0.7 }));
  collar.position.y = 0.45; methods[1].add(collar);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 8, 32), mat(0x3b2216));
  tie.rotation.x = Math.PI / 2; tie.position.y = 0.45; methods[1].add(tie);
  chemexCoffee.position.y = 0.11; methods[1].add(chemexCoffee);
  const filter = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.32, 4, 1, true), mat(0xf6f1ea, { side: THREE.DoubleSide, roughness: 0.9 }));
  filter.rotation.x = Math.PI; filter.position.y = 0.76; methods[1].add(filter);
}
// Espresso machine
const espCup = makeCup(0.11, 0.12);
{
  const m = methods[2];
  const steel = mat(C.steel, { metalness: 0.9, roughness: 0.2 });
  box(0.9, 0.75, 0.6, steel, 0, 0.375, -0.25, m);
  box(0.94, 0.06, 0.64, mat(0x111111, { metalness: 0.5 }), 0, 0.78, -0.25, m);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 24), steel);
  head.position.set(0, 0.56, 0.12); m.add(head);
  box(0.36, 0.03, 0.06, mat(0x111111), 0.2, 0.52, 0.12, m);
  box(0.6, 0.02, 0.36, mat(0x111111, { metalness: 0.6 }), 0, 0.02, 0.18, m);
  const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), mat(C.cream));
  gauge.position.set(0.25, 0.6, 0.051); m.add(gauge);
  espCup.position.set(0, 0.03, 0.12); m.add(espCup);
}
// gooseneck kettle, pivoting on its base
const kettle = new THREE.Group(); kettle.position.set(0.85, 1.06, 0.1); brewTable.add(kettle);
const kettleBody = new THREE.Group(); kettle.add(kettleBody);
const spoutTip = new THREE.Object3D();
{
  const steel = mat(0x2a2a2c, { metalness: 0.8, roughness: 0.3 });
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.16 + 0.04 * Math.sin(t * Math.PI), t * 0.32)); }
  pts.push(new THREE.Vector2(0.05, 0.36));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), steel);
  kettleBody.add(body);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.15, 0.05, 0), new THREE.Vector3(-0.32, 0.12, 0), new THREE.Vector3(-0.38, 0.32, 0), new THREE.Vector3(-0.48, 0.42, 0)]);
  kettleBody.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 8), steel));
  spoutTip.position.set(-0.49, 0.42, 0); kettleBody.add(spoutTip);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 24, Math.PI), mat(0x111111));
  handle.position.set(0.17, 0.2, 0); handle.rotation.z = -Math.PI / 2; kettleBody.add(handle);
}
// streams of water / coffee
function makeStream(color, opacity, radius = 0.012) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.8, 1, 8, 1, true), new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.05, emissive: color, emissiveIntensity: 0.15 }));
  m.visible = false; scene.add(m); return m;
}
const water = makeStream(0xcfe3ea, 0.55, 0.011);
const drip = makeStream(0x3a1a0a, 0.9, 0.008);
const UP = new THREE.Vector3(0, 1, 0);
function aim(mesh, a, b) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, d.normalize());
  mesh.scale.set(1, len, 1);
}
// steam
const STEAM = 70;
const steamGeo = new THREE.BufferGeometry();
steamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STEAM * 3), 3));
const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ map: DOT, size: 0.18, color: 0xf2e7da, transparent: true, opacity: 0.0, depthWrite: false }));
scene.add(steam);
const steamP = Array.from({ length: STEAM }, () => ({ x: 0, y: 0, z: 0, vx: 0, life: Math.random() }));

/* ---------------- scene 5: the menu, four cups on a shelf ---------------- */
const shelf = new THREE.Group(); shelf.position.set(-5.2, 0, -32); scene.add(shelf);
box(0.9, 0.06, 4.2, mat(C.walnut, { roughness: 0.45 }), 0.15, 1.2, 0, shelf);
box(0.9, 0.06, 4.2, mat(C.walnut, { roughness: 0.45 }), 0.15, 2.4, 0, shelf);
for (let i = 0; i < 8; i++) box(0.22, 0.32, 0.22, mat(bagColors[i % bagColors.length], { roughness: 0.85 }), 0.1, 2.59, -1.6 + i * 0.45, shelf);
const menuCups = [];
const menuSpecs = [[0.11, 0.12, 'crema'], [0.13, 0.14, 'cortado'], [0.18, 0.18, 'flat'], [0.19, 0.24, 'filter']];
function latteTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const base = { crema: '#a8692f', cortado: '#b98552', flat: '#9a5c2c', filter: '#2a120a' }[kind];
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (kind === 'crema') { const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, '#d39a5c'); r.addColorStop(1, 'rgba(120,60,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }
  if (kind === 'cortado') { g.fillStyle = '#f2e3cf'; g.beginPath(); g.arc(128, 128, 50, 0, Math.PI * 2); g.fill(); }
  if (kind === 'flat') { // a heart
    g.fillStyle = '#f4e8d8'; g.beginPath(); g.moveTo(128, 196);
    g.bezierCurveTo(40, 140, 60, 60, 128, 98); g.bezierCurveTo(196, 60, 216, 140, 128, 196); g.fill();
  }
  if (kind === 'filter') { g.strokeStyle = 'rgba(255,190,140,.25)'; g.lineWidth = 6; g.beginPath(); g.arc(150, 100, 40, 0, Math.PI * 2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
menuSpecs.forEach(([r, h, kind], i) => {
  const cup = makeCup(r, h, i === 3 ? 0xd9d2c8 : C.cream);
  cup.userData.liquid.material = new THREE.MeshStandardMaterial({ map: latteTexture(kind), roughness: 0.25 });
  setFill(cup, 0.85);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.7, r * 1.5, 0.02, 40), ceramic);
  saucer.position.y = 0.01; cup.add(saucer);
  cup.position.set(0.25, 1.24, -1.35 + i * 0.9);
  cup.rotation.y = Math.PI / 2 + 0.5;
  cup.userData.menu = i; cup.userData.lift = 0;
  shelf.add(cup); menuCups.push(cup);
});
const shelfLight = new THREE.SpotLight(0xffd0a0, 18, 6, 0.7, 0.6, 1.5);
shelfLight.position.set(-3, 3.6, -32); shelfLight.target.position.set(-5, 1.2, -32); scene.add(shelfLight, shelfLight.target);

/* ---------------- scene 7: a model of the neighbourhood ---------------- */
const MAP = new THREE.Vector3(0, -0.6, -62);
const city = new THREE.Group(); city.position.copy(MAP); scene.add(city);
{
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.4, 0.5, 64), mat(0x2a1c14, { roughness: 0.9 }));
  plinth.position.y = -0.25; city.add(plinth);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(8.1, 64), mat(0x3a2c22, { roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.01; city.add(ground);
  const tones = [0x5a4030, 0x6e5240, 0x4a3426, 0x7a5e48, 0x3e2c20];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = i * 2.2, z = j * 2.2;
    if (Math.hypot(x, z) > 7.2) continue;
    if (i === 1 && j === -1) continue; // the café block is built below
    const h = 0.35 + ((i * 7 + j * 13 + 50) % 9) / 6;
    box(1.6, h, 1.6, mat(tones[(i + j + 6) % tones.length], { roughness: 0.85 }), x, h / 2, z, city);
    if ((i + j) % 3 === 0) box(1.0, 0.1, 1.0, mat(0x24180f), x, h + 0.05, z, city);
  }
  // the café
  box(1.6, 0.8, 1.6, mat(C.accent, { roughness: 0.6 }), 2.2, 0.4, -2.2, city);
  box(1.4, 0.06, 1.4, mat(0x8a3420), 2.2, 0.83, -2.2, city);
  // metro entrance
  const metro = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 32), mat(C.sage, { roughness: 0.5 }));
  metro.position.set(-5.5, 0.06, 3.3); city.add(metro);
  box(0.7, 0.5, 0.06, mat(C.sage), -5.5, 0.35, 3.0, city);
  // the bakery on the corner
  box(0.6, 0.06, 0.6, mat(0xe8c48a), -1.1 + 0.55, 1.4, 1.1 + 0.55, city);
}
const routeCurve = new THREE.CurvePath();
{
  const P = [[-5.5, 3.3], [-1.1, 3.3], [-1.1, 1.1], [-1.1, -1.1], [1.1, -1.1], [1.1, -2.2]].map(([x, z]) => new THREE.Vector3(x, 0.06, z));
  for (let i = 0; i < P.length - 1; i++) routeCurve.add(new THREE.LineCurve3(P[i], P[i + 1]));
}
const routeGeo = new THREE.TubeGeometry(routeCurve, 240, 0.07, 8, false);
const route = new THREE.Mesh(routeGeo, new THREE.MeshStandardMaterial({ color: 0xf2e7da, emissive: 0xf2e7da, emissiveIntensity: 0.6 }));
city.add(route);
const walker = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), glow(0xffffff, 1.5));
city.add(walker);
const pin = new THREE.Group(); pin.position.set(2.2, 1.6, -2.2); city.add(pin);
{
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), glow(C.accent, 1.4)); head.position.y = 0.35; pin.add(head);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), glow(C.accent, 1.2)); tip.rotation.x = Math.PI; pin.add(tip);
}
const mapLight = new THREE.PointLight(0xffd0a0, 40, 30, 1.4); mapLight.position.set(-2, 7, -58); scene.add(mapLight);

/* ---------------- scene 8: the table you are booking ---------------- */
const TABLE = new THREE.Vector3(0, 0, -76);
const table = new THREE.Group(); table.position.copy(TABLE); scene.add(table);
{
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.07, 64), mat(C.walnut, { roughness: 0.4 }));
  top.position.y = 0.95; table.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 16), mat(0x111111, { metalness: 0.6 }));
  leg.position.y = 0.47; table.add(leg);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 32), mat(0x111111, { metalness: 0.6 }));
  foot.position.y = 0.02; table.add(foot);
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(3.6, 64), mat(C.floor, { roughness: 0.6 }));
  floorDisc.rotation.x = -Math.PI / 2; floorDisc.position.y = 0.001; table.add(floorDisc);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.25, 20), mat(C.sage, { roughness: 0.4 }));
  vase.position.y = 1.11; table.add(vase);
}
const tableCups = [];
for (let i = 0; i < 8; i++) {
  const cup = makeCup(0.13, 0.15);
  cup.userData.liquid.material = new THREE.MeshStandardMaterial({ map: latteTexture(i % 2 ? 'flat' : 'cortado'), roughness: 0.25 });
  setFill(cup, 0.85);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.02, 32), ceramic); saucer.position.y = 0.01; cup.add(saucer);
  cup.scale.setScalar(0.001); cup.userData.k = 0;
  table.add(cup); tableCups.push(cup);
}
const tableLight = new THREE.PointLight(C.lamp, 14, 8, 1.6); tableLight.position.set(0, 2.8, -76); scene.add(tableLight);
{
  const g = new THREE.Group(); g.position.set(0, 3.6, -76); scene.add(g);
  box(0.015, 1.2, 0.015, mat(0x111111), 0, 0.6, 0, g);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.4, 40, 1, true), mat(C.accent, { side: THREE.DoubleSide, roughness: 0.5 }));
  shade.position.y = -0.1; g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), glow(C.lamp, 3)); bulb.position.y = -0.25; g.add(bulb);
  halo(C.lamp, 1.6, 0, 3.35, -76, 0.4);
}

/* ---------------- dust in the lamp light ---------------- */
const DUST = 420;
const dustGeo = new THREE.BufferGeometry();
const dustArr = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) { dustArr[i * 3] = (Math.random() - 0.5) * 11; dustArr[i * 3 + 1] = Math.random() * 4.2; dustArr[i * 3 + 2] = 4 - Math.random() * 46; }
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustArr, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: DOT, size: 0.05, color: 0xffd2a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(dust);

/* ---------------- the camera path ---------------- */
// [camera position, look target, scene index or null for a waypoint]
const PATH = [
  [[0, 1.75, 10.5], [-2.7, 1.95, 0], 0, [0, 1.3, 0]],
  [[0, 1.65, 3.2], [0, 1.55, -3], null],
  [[0.2, 1.65, -2.2], [1.6, 1.2, -9.5], 1, [1.0, 0.9, -9.5]],
  [[-1.2, 2.6, -9.4], [1.3, 2.4, -15.2], 2, [-0.6, 1.9, -15.2]],
  [[2.4, 2.35, -17.2], [-1.0, 2.0, -21.6], 3, [0.2, 1.5, -21.3]],
  [[1.5, 1.95, -25.3], [2.1, 1.45, -27.4], 4, [2.9, 1.05, -27.2]],
  [[-1.4, 2.35, -31.3], [-4.6, 1.25, -33.1], 5, [-4.95, 0.95, -32.2]],
  [[0, 2.15, -35.8], [0, 2.35, -42], 6, [0, 1.8, -42]],
  [[0, 2.3, -41.2], [0, 2.3, -48], null],
  [[0, 3.2, -46], [0, 0.5, -56], null],
  [[0.5, 13.5, -50.5], [3.4, -0.6, -62], 7, [0.5, -0.6, -59]],
  [[0, 3.6, -69.5], [0, 1.2, -74], null],
  [[1.6, 2.15, -73.1], [-0.9, 0.95, -76.2], 8, [0, 0.6, -76]]
];
const camCurve = new THREE.CatmullRomCurve3(PATH.map(p => new THREE.Vector3(...p[0])), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(PATH.map(p => new THREE.Vector3(...p[1])), false, 'centripetal');
const lookCurveM = new THREE.CatmullRomCurve3(PATH.map(p => new THREE.Vector3(...(p[3] || p[1]))), false, 'centripetal');
const sceneU = [];
PATH.forEach((p, i) => { if (p[2] !== null) sceneU[p[2]] = i / (PATH.length - 1); });
function uAt(s) {
  const i = Math.min(sceneU.length - 2, Math.floor(s));
  let f = clamp01(s - i);
  f = smooth(clamp01((f - 0.12) / 0.76)); // rest at each stop, move between them
  if (U.reduce) f = f < 0.5 ? 0 : 1;
  return lerp(sceneU[i], sceneU[i + 1], f);
}

/* ---------------- input ---------------- */
const pointer = new THREE.Vector2(0, 0), pointerS = new THREE.Vector2(0, 0);
let pointerSeen = false;
const ray = new THREE.Raycaster();
addEventListener('pointermove', e => {
  pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  pointerSeen = true;
  if (drag) { bigSpin.y += (e.clientX - drag.x) * 0.01; bigSpin.x += (e.clientY - drag.y) * 0.01; drag.x = e.clientX; drag.y = e.clientY; }
}, { passive: true });
const isUI = t => t.closest?.('.panel, a, button, input, select, label, nav, header, form');
let drag = null;
const bigSpin = { x: 0.4, y: 0 };
addEventListener('pointerdown', e => {
  if (isUI(e.target)) return;
  if (e.pointerType === 'mouse' && Math.abs(U.s - 3) < 0.35) drag = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => { drag = null; });
addEventListener('click', e => {
  if (isUI(e.target)) return;
  pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(pointer, camera);
  if (Math.abs(U.s - 2) < 0.5) {
    const hit = ray.intersectObjects(cherries.map(c => c.m))[0];
    if (hit) U.setOrigin(hit.object.userData.origin);
  }
  if (Math.abs(U.s - 5) < 0.5) {
    const hit = ray.intersectObjects(menuCups, true)[0];
    if (hit) { let o = hit.object; while (o && o.userData.menu === undefined) o = o.parent; if (o) U.setMenu(o.userData.menu); }
  }
});

/* ---------------- resize ---------------- */
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 62 : 50;
  camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

/* ---------------- frame ---------------- */
let sCur = U.s, last = performance.now(), time = 0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), plane = new THREE.Plane(), hitP = new THREE.Vector3();
const dummy = new THREE.Object3D();
const roastCol = new THREE.Color(), roastCol2 = new THREE.Color();
let methodShown = [1, 0, 0];
let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) { last = performance.now(); requestAnimationFrame(frame); } });

function frame(now) {
  if (!visible) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const still = U.reduce;
  time += still ? 0 : dt;
  sCur = still ? U.s : damp(sCur, U.s, 5, dt);
  pointerS.x = damp(pointerS.x, pointer.x, 4, dt); pointerS.y = damp(pointerS.y, pointer.y, 4, dt);
  const L = U.locals;
  const near = k => Math.abs(sCur - k) < 1.25;
  const appear = k => still ? (Math.abs(sCur - k) < 1 ? 1 : 0) : smooth(clamp01((1.05 - Math.abs(sCur - k)) / 0.5));

  // camera
  const u = uAt(sCur);
  camCurve.getPoint(u, camPos);
  (innerWidth / innerHeight < 0.8 ? lookCurveM : lookCurve).getPoint(u, camLook); // phones keep the subject centred above the text
  camera.position.copy(camPos);
  if (!still) {
    camera.position.x += pointerS.x * 0.22;
    camera.position.y += pointerS.y * 0.12;
    camera.position.y += Math.sin(time * 0.7) * 0.015;
  }
  camera.lookAt(camLook);

  // the door opens as you scroll into it
  const open = smooth(clamp01(sCur / 0.75));
  doors.forEach(d => { d.hinge.rotation.y = d.side * open * 1.75; });

  // sky and sun, by the hour in Madrid
  const [top, bottom] = skyAt(U.hour);
  skyMat.uniforms.top.value.copy(top); skyMat.uniforms.bottom.value.copy(bottom);
  const dayArc = clamp01((U.hour - 6) / 15);
  const daylight = Math.sin(dayArc * Math.PI);
  sun.position.set(lerp(-14, 14, dayArc), lerp(-2, 14, daylight), -100);
  sun.lookAt(0, 2, -42);
  sun.material.color.set(daylight > 0.05 ? 0xffe2b0 : 0xdfe6f2);
  if (daylight <= 0.05) sun.position.set(8, 12, -100);
  sunHalo.position.copy(sun.position);
  sunHalo.material.color.set(daylight > 0.05 ? 0xffc890 : 0x9fb3d9);
  moon.intensity = 0.35 + daylight * 0.8;
  moon.color.set(daylight > 0.1 ? 0xffe6c8 : 0x9fb3d9);
  hemi.intensity = 0.5 + daylight * 0.35;
  const lampLevel = U.open ? 1 : 0.55;
  roomLights.forEach(l => { l.intensity = 16 * lampLevel; });

  // lamps sway a little
  lamps.forEach(l => {
    const sw = still ? 0 : Math.sin(time * 0.8 + l.phase) * 0.02;
    l.g.rotation.z = sw; l.g.rotation.x = sw * 0.6;
    l.bulb.material.emissiveIntensity = 3 * lampLevel;
  });
  roaster.userData.drum.rotation.x += still ? 0 : dt * 1.2;

  // dust drifts and parts around the pointer
  if (!still) {
    const p = dust.geometry.attributes.position;
    for (let i = 0; i < DUST; i++) {
      let y = p.getY(i) + Math.sin(time * 0.5 + i) * 0.0015 + 0.0012;
      if (y > 4.2) y = 0;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.cos(time * 0.3 + i * 1.7) * 0.001);
    }
    p.needsUpdate = true;
  }

  // scene 2: beans flee from the pointer, cherries glow when chosen
  beanMesh.visible = near(2);
  cherries.forEach(c => { c.g.visible = near(2); });
  if (near(2)) {
    const aB = appear(2);
    ray.setFromCamera(pointerSeen ? pointerS : tmpV2.set(10, 10, 0), camera);
    camera.getWorldDirection(tmpV);
    plane.setFromNormalAndCoplanarPoint(tmpV.negate(), CLOUD);
    const has = pointerSeen && ray.ray.intersectPlane(plane, hitP);
    for (let i = 0; i < BEANS; i++) {
      const b = beanData[i];
      const target = tmpV.copy(b.home);
      if (!still) target.y += Math.sin(time * 0.9 + b.ph) * 0.08;
      b.vel.addScaledVector(tmpV2.subVectors(target, b.pos), 0.035);
      if (has) {
        tmpV2.subVectors(b.pos, hitP);
        const d = tmpV2.length();
        if (d < 1.3) b.vel.addScaledVector(tmpV2.normalize(), (1.3 - d) * 0.09);
      }
      b.vel.multiplyScalar(0.88);
      b.pos.add(b.vel);
      if (!still) { b.rot.x += b.spin.x * dt * 0.6 + b.vel.length() * 2; b.rot.y += b.spin.y * dt * 0.6; }
      dummy.position.copy(b.pos); dummy.rotation.copy(b.rot); dummy.scale.setScalar(Math.max(0.0001, b.s * clamp01(aB * 1.6 - (b.ph / 6) * 0.6)));
      dummy.updateMatrix(); beanMesh.setMatrixAt(i, dummy.matrix);
    }
    beanMesh.instanceMatrix.needsUpdate = true;
    let hover = -1;
    if (pointerSeen) { const h = ray.intersectObjects(cherries.map(c => c.m))[0]; if (h) hover = h.object.userData.origin; }
    document.body.style.cursor = hover >= 0 ? 'pointer' : '';
    cherries.forEach((c, i) => {
      c.sel = damp(c.sel, U.origin === i ? 1 : hover === i ? 0.6 : 0, 8, dt);
      c.g.scale.setScalar(Math.max(0.001, aB * (1 + c.sel * 0.35)));
      c.ring.material.opacity = c.sel * 0.9;
      c.ring.lookAt(camera.position);
      if (!still) c.g.rotation.y += dt * (0.3 + c.sel);
      c.g.position.y = cherryPos[i].y + (still ? 0 : Math.sin(time + i * 2) * 0.06);
    });
  }

  // scene 3: roast colour, gloss and smoke
  bigBean.visible = smoke.visible = near(3);
  if (near(3)) {
    const v = U.roast;
    const aR = appear(3);
    let k = 0; while (k < ROAST_STOPS.length - 2 && v > ROAST_STOPS[k + 1][0]) k++;
    const a = ROAST_STOPS[k], b = ROAST_STOPS[k + 1], t = clamp01((v - a[0]) / (b[0] - a[0]));
    roastCol.setHex(a[1]).lerp(roastCol2.setHex(b[1]), t);
    bigBean.material.color.copy(roastCol);
    bigBean.material.roughness = lerp(a[2], b[2], t);
    bigBean.material.clearcoat = lerp(a[3], b[3], t);
    const swell = 0.9 + (v / 100) * 0.12; // beans grow as they roast
    bigBean.scale.setScalar(Math.max(0.001, swell * aR));
    if (!drag && !still) bigSpin.y += dt * 0.35;
    bigBean.rotation.set(bigSpin.x + pointerS.y * 0.3, bigSpin.y + pointerS.x * 0.4 + (1 - aR) * 3, 0.2);
    roastLight.color.setHSL(0.08, 0.45 - v / 100 * 0.2, 0.7);
    roastLight.intensity = 8 + v / 100 * 10;
    const p = smoke.geometry.attributes.position;
    for (let i = 0; i < SMOKE; i++) {
      const s = smokeP[i];
      s.life += dt * 0.35;
      if (s.life > 1) { s.life = 0; s.x = (Math.random() - 0.5) * 0.6; s.z = (Math.random() - 0.5) * 0.6; }
      p.setXYZ(i, BIG.x + s.x + Math.sin(s.life * 6 + i) * 0.15 * s.life, BIG.y + 0.4 + s.life * 1.8, BIG.z + s.z);
    }
    p.needsUpdate = true;
    smoke.material.opacity = clamp01((v - 55) / 45) * 0.18;
  }

  // scene 4: switch method, pour, fill, steam
  if (near(4)) {
    methods.forEach((m, i) => {
      methodShown[i] = damp(methodShown[i], U.method === i ? 1 : 0, 9, dt);
      const k = methodShown[i];
      m.visible = k > 0.01;
      m.scale.setScalar(Math.max(0.001, (k < 1 ? 1 - (1 - k) ** 3 : 1) * appear(4)));
      m.rotation.y = (1 - k) * 0.8;
    });
    const lp = L[4] ?? 0;
    const pour = clamp01((lp - 0.3) / 0.45);
    const fill = U.method === 2 ? clamp01((lp - 0.35) / 0.4) : clamp01((lp - 0.4) / 0.45);
    const tilt = U.method === 2 ? 0 : Math.sin(clamp01(pour * 1.1) * Math.PI) * 0.75;
    kettle.visible = U.method !== 2 && appear(4) > 0.5;
    kettle.rotation.z = damp(kettle.rotation.z, tilt, 6, dt);
    kettle.position.y = 1.06 + Math.sin(clamp01(pour * 1.1) * Math.PI) * 0.35;
    kettle.position.x = 0.85 - Math.sin(clamp01(pour * 1.1) * Math.PI) * 0.2;
    setFill(v60Cup, fill);
    chemexCoffee.scale.y = Math.max(0.001, fill); chemexCoffee.position.y = 0.01 + 0.1 * fill;
    chemexCoffee.visible = fill > 0.02;
    setFill(espCup, fill);
    const pouring = kettle.visible && kettle.rotation.z > 0.25 && pour < 0.95;
    water.visible = pouring;
    if (pouring) {
      spoutTip.getWorldPosition(tmpV);
      const target = tmpV2.set(BREW.x, BREW.y + 1.06 + (U.method === 0 ? 0.6 : 0.9), BREW.z);
      aim(water, tmpV, target);
      water.scale.x = water.scale.z = 1 + Math.sin(time * 40) * 0.15;
    }
    const dripping = fill > 0.02 && fill < 0.98;
    drip.visible = dripping;
    if (dripping) {
      const top = U.method === 0 ? 0.33 : U.method === 1 ? 0.45 : 0.5;
      const bottom = U.method === 0 ? 0.03 + 0.2 * fill : U.method === 1 ? 0.02 + 0.2 * fill : 0.06 + 0.08 * fill;
      tmpV.set(BREW.x, BREW.y + 1.06 + top, BREW.z + (U.method === 2 ? 0.12 : 0));
      tmpV2.set(BREW.x, BREW.y + 1.06 + bottom, BREW.z + (U.method === 2 ? 0.12 : 0));
      aim(drip, tmpV, tmpV2);
    }
    // steam rises from the cup and bends away from the pointer
    const p = steam.geometry.attributes.position;
    const src = tmpV.set(BREW.x, BREW.y + 1.06 + (U.method === 1 ? 0.95 : U.method === 2 ? 0.2 : 0.3), BREW.z + (U.method === 2 ? 0.12 : 0));
    ray.setFromCamera(pointerS, camera);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(tmpV2).negate(), src);
    const hasHit = pointerSeen && ray.ray.intersectPlane(plane, hitP);
    for (let i = 0; i < STEAM; i++) {
      const s = steamP[i];
      s.life += dt * 0.45;
      if (s.life > 1) { s.life = 0; s.x = (Math.random() - 0.5) * 0.12; s.z = (Math.random() - 0.5) * 0.12; s.vx = 0; s.y = 0; }
      s.y = s.life * 0.9;
      const wx = src.x + s.x + Math.sin(s.life * 7 + i) * 0.04 * s.life;
      const wy = src.y + s.y;
      if (hasHit) {
        const dx = wx - hitP.x, dy = wy - hitP.y, d = Math.hypot(dx, dy);
        if (d < 0.5) s.vx += (dx / (d + 0.001)) * (0.5 - d) * 0.02;
      }
      s.vx *= 0.97; s.x += s.vx;
      p.setXYZ(i, wx + s.vx, wy, src.z + s.z);
    }
    p.needsUpdate = true;
    steam.material.opacity = clamp01(fill * 2) * 0.32;
  } else { water.visible = drip.visible = false; steam.material.opacity = 0; }

  // scene 5: chosen cup lifts and turns
  if (near(5)) {
    let hover = U.menuHover;
    if (pointerSeen && hover < 0 && Math.abs(U.s - 5) < 0.5) {
      ray.setFromCamera(pointerS, camera);
      const h = ray.intersectObjects(menuCups, true)[0];
      if (h) { let o = h.object; while (o && o.userData.menu === undefined) o = o.parent; hover = o ? o.userData.menu : -1; }
      document.body.style.cursor = hover >= 0 ? 'pointer' : '';
    }
    menuCups.forEach((c, i) => {
      const goal = U.menu === i ? 1 : hover === i ? 0.5 : 0;
      c.userData.lift = damp(c.userData.lift, goal, 7, dt);
      const aM = clamp01(appear(5) * 1.8 - i * 0.25);
      c.scale.setScalar(Math.max(0.001, aM));
      c.position.y = 1.24 + c.userData.lift * 0.18 + (1 - aM) * 0.4;
      c.position.x = 0.25 + c.userData.lift * 0.25;
      c.rotation.y = Math.PI / 2 + 0.5 + c.userData.lift * (still ? 0.6 : 0.6 + Math.sin(time * 1.5) * 0.25);
    });
  }

  // scene 7: draw the route
  city.visible = near(7) || near(6);
  if (near(7) || near(6)) {
    const aC = still ? 1 : 0.15 + 0.85 * smooth(clamp01((1.4 - Math.abs(sCur - 7)) / 0.7));
    city.scale.set(1, Math.max(0.02, aC), 1);
    const r = clamp01(((L[7] ?? 0) - 0.25) / 0.45);
    const count = routeGeo.index.count;
    routeGeo.setDrawRange(0, Math.floor(count * r / 6) * 6);
    routeCurve.getPointAt(Math.max(0.0001, r), walker.position);
    walker.position.y += 0.12;
    pin.position.y = 1.6 + (still ? 0 : Math.sin(time * 2) * 0.12);
    if (!still) pin.rotation.y += dt;
    pin.scale.setScalar(0.7 + r * 0.5);
  }

  // scene 8: one cup per guest
  if (near(8)) {
    const n = U.guests;
    tableCups.forEach((c, i) => {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const goal = i < n ? 1 : 0;
      c.userData.k = damp(c.userData.k, goal, 7, dt);
      const tx = Math.cos(a) * 1.05, tz = Math.sin(a) * 1.05;
      c.position.x = damp(c.position.x, tx, 6, dt); c.position.z = damp(c.position.z, tz, 6, dt);
      c.position.y = 0.99 + (1 - c.userData.k) * 0.3;
      c.scale.setScalar(Math.max(0.001, c.userData.k));
      c.rotation.y = -a + Math.PI;
    });
    table.rotation.y = still ? 0 : time * 0.06;
  }
  if (!near(2) && !near(5)) document.body.style.cursor = '';

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
U.on('booked', () => { tableCups.forEach(c => { c.userData.k = 0.4; }); });
requestAnimationFrame(t => { last = t; frame(t); loading.classList.add('off'); });
