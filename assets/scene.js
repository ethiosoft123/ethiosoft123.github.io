// A small island with one model for each project. The camera flies to the
// model that matches the section being read.
import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const world = document.getElementById('world');
const canvas = document.getElementById('scene');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  // No WebGL: the still picture stays in place
}
if (renderer) start();

function start() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 120);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b79c', 2.1));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.5);
  sun.position.set(-9, 17, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 4, far: 42 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(sun);

  // ---- helpers
  const mats = {};
  const mat = color => mats[color] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: false });
  const mesh = (geometry, color, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, typeof color === 'string' ? mat(color) : color);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (w, h, d, color, parent, x, y, z, r = 0.05) =>
    mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), color, parent, x, y, z);
  const rod = (r1, r2, h, color, parent, x, y, z, sides = 20) =>
    mesh(new THREE.CylinderGeometry(r1, r2, h, sides), color, parent, x, y, z);
  const ball = (r, color, parent, x, y, z) => mesh(new THREE.SphereGeometry(r, 24, 18), color, parent, x, y, z);
  const flat = (shape, h, bevel = 0.03) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  let seed = 11;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const models = {};
  const model = (name, x, z, turn = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    g.name = name;
    scene.add(g);
    return models[name] = g;
  };

  // ---- the island
  {
    const outline = (radius, wobble) => {
      const s = new THREE.Shape();
      const points = [];
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * Math.PI * 2;
        const r = radius + Math.sin(a * 3 + 1) * wobble + Math.sin(a * 5) * wobble * 0.5;
        points.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
      }
      s.setFromPoints(new THREE.SplineCurve([...points, points[0]]).getPoints(120));
      return s;
    };
    mesh(flat(outline(7.7, 0.32), 0.3, 0.12), '#8cc152', scene, 0, -0.42, 0);
    mesh(flat(outline(7.5, 0.32), 0.5, 0.05), '#b9744a', scene, 0, -1.0, 0);
    mesh(flat(outline(6.9, 0.4), 0.55, 0.05), '#a05f3d', scene, 0, -1.6, 0);
    mesh(flat(outline(5.8, 0.5), 0.6, 0.05), '#874d33', scene, 0, -2.25, 0);
    mesh(flat(outline(4.1, 0.5), 0.6, 0.05), '#6f3d2a', scene, 0, -2.9, 0);

    // paths between the models
    const path = new THREE.CatmullRomCurve3([[-4.6, 3.2], [-2.6, 4.3], [0.3, 4.6], [3, 4], [4.4, 1.2], [3.2, -0.6], [0.6, -0.4], [-1.6, 0.2]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    path.getSpacedPoints(26).forEach(p => {
      const stone = rod(0.2 + random() * 0.08, 0.24, 0.05, '#ead9b5', scene, p.x + (random() - 0.5) * 0.16, 0.015, p.z, 9);
      stone.rotation.y = random() * 3;
      stone.scale.x = 1.25;
    });
  }
  const junipers = [[-6.5, -1.2, 1], [-6, -3.1, 1.25], [-0.5, -6.3, 1.2], [0.9, -5.7, 0.85], [6.6, -1.2, 1], [6.2, 0, 0.7], [-6.7, 0.5, 0.75], [5.9, -3.6, 1.15]];
  for (const [x, z, s] of junipers) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(s);
    scene.add(tree);
    rod(0.08, 0.1, 0.4, '#6f4a33', tree, 0, 0.2, 0, 8);
    mesh(new THREE.ConeGeometry(0.52, 1.1, 10), '#3f7d4e', tree, 0, 0.85, 0);
    mesh(new THREE.ConeGeometry(0.42, 1, 10), '#4a8c58', tree, 0, 1.35, 0);
    mesh(new THREE.ConeGeometry(0.28, 0.8, 10), '#589a63', tree, 0, 1.85, 0);
  }
  { // Meskel daisies
    const petals = new THREE.Shape();
    for (let i = 0; i <= 48; i++) {
      const a = i / 48 * Math.PI * 2;
      const r = 0.085 + 0.045 * Math.cos(a * 6);
      petals[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const count = 150;
    const heads = new THREE.InstancedMesh(flat(petals, 0.015, 0), mat('#ffc928'), count);
    const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), mat('#b5621d'), count);
    const o = new THREE.Object3D();
    const busy = [[-3.4, -2.6, 2.7], [3.5, -3, 2], [4.4, 2.2, 1.5], [0, 2.3, 1.8], [-4.7, 2.7, 1.6]];
    for (let i = 0; i < count;) {
      const a = random() * Math.PI * 2, r = Math.sqrt(random()) * 7;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (busy.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br)) continue;
      o.position.set(x, 0.1, z);
      o.rotation.set((random() - 0.5) * 0.5, random() * 6, 0);
      o.scale.setScalar(0.8 + random() * 0.7);
      o.updateMatrix();
      heads.setMatrixAt(i, o.matrix);
      o.position.y = 0.125;
      o.updateMatrix();
      hearts.setMatrixAt(i, o.matrix);
      i++;
    }
    scene.add(heads, hearts);
  }

  // ---- Wonders of Ethiopia: Bete Giyorgis, the church cut down into the rock
  {
    const g = model('church', -3.4, -2.6, 0.5);
    const square = (s, r) => {
      const p = new THREE.Shape();
      p.moveTo(-s + r, -s); p.lineTo(s - r, -s); p.quadraticCurveTo(s, -s, s, -s + r);
      p.lineTo(s, s - r); p.quadraticCurveTo(s, s, s - r, s); p.lineTo(-s + r, s);
      p.quadraticCurveTo(-s, s, -s, s - r); p.lineTo(-s, -s + r); p.quadraticCurveTo(-s, -s, -s + r, -s);
      return p;
    };
    const cross = (arm, half) => {
      const p = new THREE.Shape();
      [[-half, -arm], [half, -arm], [half, -half], [arm, -half], [arm, half], [half, half], [half, arm], [-half, arm], [-half, half], [-arm, half], [-arm, -half], [-half, -half]]
        .forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y));
      return p;
    };
    const rock = square(2.35, 0.3);
    rock.holes.push(square(1.8, 0.08));
    mesh(flat(rock, 1.15, 0.06), '#d9694b', g, 0, 0, 0);
    mesh(flat(square(1.85, 0.05), 0.04, 0), '#8f3c30', g, 0, 0.02, 0);
    mesh(flat(cross(1.4, 0.55), 0.16, 0), '#b04a36', g, 0, 0.05, 0);
    mesh(flat(cross(1.28, 0.48), 2.05, 0), '#ec8a43', g, 0, 0.1, 0);
    for (const y of [0.85, 1.5]) mesh(flat(cross(1.31, 0.51), 0.07, 0), '#c9603a', g, 0, y, 0);
    [['#f7dcae', 1.32, 0.52, 2.13], ['#c9603a', 1.17, 0.38, 2.2], ['#f7dcae', 1.09, 0.3, 2.23], ['#c9603a', 0.94, 0.17, 2.26], ['#f7dcae', 0.87, 0.1, 2.29]]
      .forEach(([color, arm, half, y]) => mesh(flat(cross(arm, half), 0.05, 0), color, g, 0, y, 0));
    for (let side = 0; side < 4; side++) {
      const face = new THREE.Group();
      face.rotation.y = side * Math.PI / 2;
      g.add(face);
      for (const x of [-0.24, 0.24]) for (const y of [1.25, 1.83]) box(0.17, 0.27, 0.05, '#4a1f22', face, x, y, 1.28, 0.02);
      box(0.32, 0.55, 0.05, '#4a1f22', face, 0, 0.52, 1.28, 0.02);
    }
    // two visitors in white
    for (const [x, z] of [[2.06, 0.7], [2.06, 1.1]]) {
      rod(0.05, 0.13, 0.42, '#fffaf0', g, x, 1.42, z, 12);
      ball(0.075, '#5a3423', g, x, 1.7, z);
    }
    // an Aksum stela stands behind
    const stela = new THREE.Group();
    stela.position.set(3.5, 0, -1.9);
    g.add(stela);
    box(0.95, 0.22, 0.95, '#a7a29a', stela, 0, 0.11, 0);
    const shaft = new THREE.Shape();
    shaft.moveTo(-0.32, 0); shaft.lineTo(0.32, 0); shaft.lineTo(0.23, 3.5);
    shaft.absarc(0, 3.5, 0.23, 0, Math.PI, false); shaft.lineTo(-0.32, 0);
    const s = new THREE.ExtrudeGeometry(shaft, { depth: 0.34, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    mesh(s, '#bdb8ae', stela, 0, 0.2, -0.17);
    for (let y = 0.6; y < 3.5; y += 0.42) for (const x of [-0.11, 0.11]) box(0.1, 0.16, 0.44, '#8d887f', stela, x, y, 0.01, 0.01);
  }

  // ---- drawn faces: the book pages and the calendar
  const drawn = (w, h, paint) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const repaint = () => { paint(c.getContext('2d'), w, h); texture.needsUpdate = true; };
    repaint();
    return { material: new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }), repaint };
  };
  const repaints = [];

  // ---- the exam app: an open book on a pile of books
  {
    const g = model('book', 3.5, -3, -0.42);
    const pile = [['#ffc928', 2.5, 0.12], ['#e2574c', 2.3, -0.16], ['#38a69b', 2.4, 0.06]];
    pile.forEach(([color, w, turn], i) => {
      const b = new THREE.Group();
      b.position.y = 0.2 + i * 0.38;
      b.rotation.y = turn;
      g.add(b);
      box(w, 0.36, 1.7, color, b, 0, 0, 0, 0.05);
      box(w - 0.1, 0.26, 1.7, '#fffdf6', b, 0.08, 0, 0.05, 0.02);
    });
    const open = new THREE.Group();
    open.position.set(0, 2, 0.05);
    open.rotation.x = -0.62;
    g.add(open);
    box(0.5, 1.2, 0.3, '#a9744f', g, 0, 1.75, -0.72, 0.05).rotation.x = 0.35;
    const page = (side, paint) => {
      const half = new THREE.Group();
      half.rotation.y = -side * 0.17;
      open.add(half);
      box(1.72, 2.2, 0.09, '#2f66ea', half, side * 0.86, 0, -0.1, 0.04);
      box(1.6, 2.06, 0.16, '#fffdf6', half, side * 0.81, 0, 0, 0.03);
      const face = drawn(512, 660, paint);
      repaints.push(face.repaint);
      const p = mesh(new THREE.PlaneGeometry(1.54, 1.98), face.material, half, side * 0.81, 0, 0.084);
      p.castShadow = false;
    };
    page(-1, (c, w, h) => {
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1d2530'; c.font = '700 46px "Hanken Grotesk", sans-serif'; c.fillText('Physics', 40, 76);
      c.strokeStyle = '#c9ced8'; c.lineWidth = 5; c.beginPath(); c.moveTo(40, 340); c.lineTo(472, 340); c.stroke();
      c.strokeStyle = '#2f66ea'; c.lineWidth = 9; c.beginPath(); c.moveTo(60, 340); c.quadraticCurveTo(256, -60, 452, 340); c.stroke();
      c.fillStyle = '#e2574c';
      for (const [x, y] of [[60, 340], [256, 140], [452, 340]]) { c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); }
      c.fillStyle = '#1d2530'; c.font = 'italic 40px Georgia, serif'; c.fillText('h = u² sin²θ / 2g', 40, 420);
      c.fillStyle = '#d5d9e1';
      [420, 390, 430, 300].forEach((l, i) => c.fillRect(40, 466 + i * 42, l, 15));
    });
    page(1, (c, w, h) => {
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1d2530'; c.font = '700 46px "Hanken Grotesk", sans-serif'; c.fillText('Question 4', 40, 76);
      c.fillStyle = '#d5d9e1'; c.fillRect(40, 116, 420, 15); c.fillRect(40, 158, 330, 15);
      ['A', 'B', 'C', 'D'].forEach((letter, i) => {
        const y = 206 + i * 106, right = i === 1;
        c.fillStyle = right ? '#2f66ea' : '#edf0f5';
        c.beginPath(); c.roundRect(40, y, 432, 84, 18); c.fill();
        c.fillStyle = right ? '#fff' : '#5b6470'; c.font = '700 40px "Hanken Grotesk", sans-serif'; c.fillText(letter, 64, y + 56);
        c.fillStyle = right ? '#cfdcff' : '#cdd2dc'; c.fillRect(126, y + 35, [230, 260, 190, 250][i], 15);
      });
    });
    const pencil = new THREE.Group();
    pencil.position.set(1.95, 0.12, 1.15);
    pencil.rotation.set(0, 0.5, Math.PI / 2);
    g.add(pencil);
    rod(0.09, 0.09, 1.3, '#ffc928', pencil, 0, 0, 0, 6);
    rod(0.09, 0.02, 0.26, '#f0d3a8', pencil, 0, -0.78, 0, 6);
    rod(0.09, 0.09, 0.16, '#e2574c', pencil, 0, 0.72, 0, 12);
  }

  // ---- the calendar app: today's Ethiopian date under the moon
  let moon;
  {
    const g = model('calendar', 4.5, 2.2, -0.5);
    const now = new Date();
    const date = toEthiopian(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const tilt = new THREE.Group();
    tilt.position.set(0, 1.12, 0);
    tilt.rotation.x = -0.16;
    g.add(tilt);
    box(2.05, 2.1, 0.16, '#ffffff', tilt, 0, 0, 0, 0.07);
    box(2.05, 0.56, 0.2, '#c10c3a', tilt, 0, 0.8, 0.005, 0.07);
    for (const x of [-0.6, 0.6]) rod(0.07, 0.07, 0.5, '#1b1b22', tilt, x, 1.08, 0.02);
    const back = box(1.9, 2.05, 0.1, '#e9c22f', g, 0, 1.0, -0.62, 0.05);
    back.rotation.x = 0.3;
    const face = drawn(512, 384, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.textAlign = 'center'; c.fillStyle = '#1b1b22';
      c.font = '700 210px "Hanken Grotesk", sans-serif'; c.fillText(date.day, w / 2, 205);
      c.font = '600 62px "Noto Sans Ethiopic", sans-serif'; c.fillText(`${ethiopianMonthsAmharic[date.month]} ${date.year}`, w / 2, 310);
    });
    repaints.push(face.repaint);
    mesh(new THREE.PlaneGeometry(1.86, 1.395), face.material, tilt, 0, -0.26, 0.086).castShadow = false;
    const crescent = new THREE.Shape();
    crescent.absarc(0, 0, 0.55, 0.9, Math.PI * 2 - 0.1, false);
    crescent.absarc(0.26, 0.2, 0.44, Math.PI * 2 - 0.55, 1.35, true);
    moon = mesh(new THREE.ExtrudeGeometry(crescent, { depth: 0.16, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 32 }), '#ffd34a', g, 1.1, 3.05, -0.3);
  }

  // ---- hardware: a board with a radio mast
  let led, waves = [];
  {
    const g = model('board', -4.7, 2.7, 0.45);
    box(2.7, 0.12, 1.8, '#13857f', g, 0, 0.34, 0, 0.05);
    for (const [x, z] of [[-1.15, -0.7], [1.15, -0.7], [-1.15, 0.7], [1.15, 0.7]]) rod(0.07, 0.07, 0.3, '#e6c465', g, x, 0.15, z);
    box(0.6, 0.34, 0.5, '#cfd3d8', g, -1.15, 0.56, -0.42, 0.03);
    box(0.5, 0.3, 0.36, '#22222b', g, -1.15, 0.54, 0.5, 0.04);
    box(1.15, 0.15, 0.36, '#22222b', g, 0.5, 0.47, 0.22, 0.02);
    for (let i = 0; i < 9; i++) for (const z of [0.01, 0.43]) box(0.05, 0.1, 0.07, '#dfe3e8', g, -0.02 + i * 0.13, 0.43, z, 0.01);
    for (const z of [-0.76, 0.76]) {
      box(1.9, 0.18, 0.13, '#22222b', g, 0.3, 0.49, z, 0.02);
      for (let i = 0; i < 13; i++) box(0.055, 0.02, 0.055, '#c9a94b', g, -0.54 + i * 0.14, 0.585, z, 0.005);
    }
    for (const x of [-0.45, -0.2]) rod(0.1, 0.1, 0.26, '#3c6fd1', g, x, 0.53, -0.35);
    led = ball(0.09, new THREE.MeshStandardMaterial({ color: '#ff4b33', emissive: '#ff2a10' }), g, 0.3, 0.46, -0.35);
    rod(0.035, 0.05, 2.3, '#4a4a55', g, 1.02, 1.55, -0.4);
    ball(0.13, '#ff5a3c', g, 1.02, 2.75, -0.4);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36 + i * 0.26, 0.028, 8, 40, Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: '#13857f', transparent: true }));
      ring.position.set(1.02, 2.75, -0.4);
      ring.rotation.z = -Math.PI / 4;
      g.add(ring);
      waves.push(ring);
    }
    const wire = new THREE.CatmullRomCurve3([[0.8, 0.55, 0.76], [1.1, 1.05, 1.05], [1.6, 0.6, 1.3], [1.85, 0.18, 1.2]].map(p => new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(wire, 24, 0.035, 8), '#ff5a3c', g);
    box(0.55, 0.12, 0.55, '#6a4fc0', g, 1.95, 0.1, 1.15, 0.04);
    for (const x of [1.82, 2.08]) rod(0.1, 0.1, 0.16, '#f2f2f5', g, x, 0.23, 1.15);
  }

  // ---- experience: a developer at a desk
  let head, pupils = [];
  {
    const g = model('desk', 0.1, 2.2, -0.12);
    box(2.7, 0.12, 1.15, '#d79a5f', g, 0, 0.92, 0.35, 0.05);
    for (const x of [-1.2, 1.2]) for (const z of [-0.08, 0.78]) box(0.1, 0.88, 0.1, '#b57a45', g, x, 0.44, z, 0.02);
    // laptop, open towards the developer
    box(0.95, 0.05, 0.62, '#cfd3da', g, 0, 1.01, 0.3, 0.02);
    const lid = new THREE.Group();
    lid.position.set(0, 1.03, 0.62);
    lid.rotation.x = 0.3;
    g.add(lid);
    box(0.95, 0.64, 0.04, '#cfd3da', lid, 0, 0.32, 0, 0.03);
    ball(0.07, '#6cbb35', lid, 0, 0.33, 0.014).scale.z = 0.3;
    // mug and a small plant
    rod(0.1, 0.09, 0.2, '#e2574c', g, 0.86, 1.08, 0.5);
    rod(0.13, 0.1, 0.2, '#f4f1ea', g, -0.95, 1.08, 0.4);
    for (let i = 0; i < 6; i++) {
      const leaf = mesh(new THREE.ConeGeometry(0.05, 0.36, 6), '#4a8c58', g, -0.95 + Math.cos(i) * 0.07, 1.32, 0.4 + Math.sin(i) * 0.07);
      leaf.rotation.set(Math.sin(i) * 0.45, 0, -Math.cos(i) * 0.45);
    }
    // the developer
    box(0.92, 0.95, 0.55, '#a9cdee', g, 0, 1.05, -0.45, 0.24);
    for (const side of [-1, 1]) {
      const arm = mesh(new THREE.CapsuleGeometry(0.12, 0.5, 6, 14), '#a9cdee', g, side * 0.48, 1.12, -0.12);
      arm.rotation.set(1.15, 0, side * 0.35);
      ball(0.12, '#bd7751', g, side * 0.3, 1.08, 0.2);
    }
    rod(0.15, 0.16, 0.2, '#a9643f', g, 0, 1.58, -0.45);
    head = new THREE.Group();
    head.position.set(0, 2.08, -0.42);
    g.add(head);
    box(0.88, 0.88, 0.76, '#bd7751', head, 0, 0, 0, 0.24);
    for (const side of [-1, 1]) ball(0.12, '#a9643f', head, side * 0.45, -0.06, 0).scale.set(0.6, 1, 0.8);
    // hair and beard
    const hair = '#1d1836';
    ball(0.6, hair, head, 0, 0.4, -0.2);
    for (let i = 0; i < 46; i++) {
      const y = 1 - i / 45 * 1.35, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 0.35 && y < 0.35) continue;
      ball(0.17, hair, head, x * 0.62, 0.36 + y * 0.52, -0.16 + z * 0.55);
    }
    box(0.8, 0.26, 0.2, hair, head, 0, -0.36, 0.31, 0.1);
    box(0.24, 0.05, 0.05, '#d98a72', head, 0, -0.3, 0.41, 0.02);
    ball(0.06, '#a9643f', head, 0, -0.12, 0.4);
    for (const side of [-1, 1]) {
      const eye = ball(0.165, '#ffffff', head, side * 0.2, 0.06, 0.34);
      eye.scale.z = 0.45;
      const pupil = ball(0.08, '#14121f', head, side * 0.2, 0.06, 0.4);
      pupil.scale.z = 0.35;
      pupils.push(pupil);
      const brow = box(0.26, 0.05, 0.05, hair, head, side * 0.2, 0.28, 0.385, 0.02);
      brow.rotation.z = -side * 0.12;
    }
  }

  // ---- camera: where to look, from which side, how far
  const views = {
    home: { at: [0, -0.1, 0], turn: 0.42, lift: 0.44, far: 32, sky: '#dcefd0' },
    desk: { at: [0.1, 1.35, 2.1], turn: -0.14, lift: 0.2, far: 10.5, sky: '#e2eefa' },
    church: { at: [-2.9, 1.1, -2.7], turn: 0.95, lift: 0.62, far: 17, sky: '#f8e2d3' },
    book: { at: [3.4, 1.45, -3], turn: -0.22, lift: 0.5, far: 10.8, sky: '#dbe6fd' },
    calendar: { at: [4.7, 1.65, 2.1], turn: -0.25, lift: 0.2, far: 13, sky: '#fdf0b9' },
    board: { at: [-4.2, 1.2, 2.8], turn: 0.5, lift: 0.4, far: 12.5, sky: '#d6efe9' },
  };
  const sky = new THREE.Color(views.home.sky);
  const look = new THREE.Vector3(...views.home.at);
  const pose = { turn: views.home.turn, lift: views.home.lift, far: views.home.far };
  const goal = { look: new THREE.Vector3(), sky: new THREE.Color() };
  let view = 'home', spin = 0, spinGoal = 0, fit = 1;
  const point = { x: 0, y: 0 };

  function place(k) {
    const v = views[view];
    look.lerp(goal.look.set(...v.at), k);
    for (const key of ['turn', 'lift', 'far']) pose[key] += (v[key] - pose[key]) * k;
    spin += (spinGoal - spin) * Math.min(1, k * 2);
    sky.lerp(goal.sky.set(v.sky), k);
    const turn = pose.turn + spin, far = pose.far * fit;
    camera.position.set(
      look.x + Math.sin(turn) * Math.cos(pose.lift) * far,
      look.y + Math.sin(pose.lift) * far,
      look.z + Math.cos(turn) * Math.cos(pose.lift) * far,
    );
    camera.lookAt(look);
    world.style.background = `#${sky.getHexString()}`;
  }

  const tags = [...world.querySelectorAll('.tag')];
  const anchors = { church: [0, 3, 0], book: [0, 3.5, 0], calendar: [0.2, -0.75, 1], board: [0, -0.75, 1.3], desk: [0, -0.75, 1.3] };
  const spot = new THREE.Vector3();
  function placeTags() {
    const { clientWidth: w, clientHeight: h } = world;
    for (const tag of tags) {
      const name = tag.dataset.for;
      tag.classList.toggle('off', view !== 'home');
      tag.tabIndex = view === 'home' ? 0 : -1;
      spot.fromArray(anchors[name]).add(models[name].position).project(camera);
      const half = tag.offsetWidth / 2 + 6;
      const x = Math.max(half, Math.min(w - half, (spot.x + 1) / 2 * w));
      tag.style.transform = `translate(${x}px, ${(1 - spot.y) / 2 * h}px) translate(-50%, -100%)`;
    }
  }

  function move(t) {
    moon.position.y = 3.05 + Math.sin(t * 0.9) * 0.08;
    moon.rotation.y = Math.sin(t * 0.6) * 0.35;
    led.material.emissiveIntensity = Math.sin(t * 4) > 0 ? 1.4 : 0.1;
    waves.forEach((ring, i) => { ring.material.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.4 - i * 0.9)); });
    head.rotation.y += (point.x * 0.45 - head.rotation.y) * 0.1;
    head.rotation.x += (point.y * 0.2 - head.rotation.x) * 0.1;
    pupils.forEach((p, i) => p.position.set((i ? 0.2 : -0.2) + point.x * 0.055, 0.06 - point.y * 0.05, 0.4));
  }

  function draw() {
    placeTags();
    renderer.render(scene, camera);
  }

  // ---- which section is being read
  const sections = [...document.querySelectorAll('[data-view]')];
  const links = [...document.querySelectorAll('nav a')];
  function read() {
    const line = innerHeight * 0.45;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = sections.at(-1);
    const wide = innerWidth > 860;
    const next = wide ? current.dataset.view : 'home';
    if (next !== view) {
      view = next;
      spinGoal = 0;
    }
    const group = ['exam', 'calendar', 'more'].includes(current.id) ? 'wonders' : current.id;
    for (const a of links) {
      if (a.hash === `#${group}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    if (calm) { place(1); draw(); }
  }
  addEventListener('scroll', read, { passive: true });

  function size() {
    const { clientWidth: w, clientHeight: h } = world;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fit = Math.max(1, 1.08 / camera.aspect); // step back when the view is narrow
    place(1);
    draw();
  }

  // ---- turning it by hand
  let held = null;
  canvas.addEventListener('pointerdown', e => {
    held = { x: e.clientX, spin: spinGoal };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    spinGoal = held.spin - (e.clientX - held.x) * 0.008;
    if (calm) { place(1); draw(); }
  });
  const release = () => { held = null; canvas.classList.remove('drag'); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  addEventListener('pointermove', e => {
    const r = world.getBoundingClientRect();
    point.x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth * 2));
    point.y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight * 2));
  }, { passive: true });

  // ---- run
  new ResizeObserver(size).observe(world);
  read();
  size();
  // Only the head, moon and lights move, so shadows are drawn once
  renderer.shadowMap.autoUpdate = false;
  world.classList.add('on');
  Promise.all(['700 40px "Hanken Grotesk"', '600 40px "Noto Sans Ethiopic"'].map(f => document.fonts.load(f, 'ታኅሣሥ 4')))
    .then(() => { repaints.forEach(f => f()); draw(); }).catch(() => {});

  if (!calm) {
    let seen = true, last = 0;
    new IntersectionObserver(entries => { seen = entries[0].isIntersecting; }).observe(world);
    const frame = ms => {
      requestAnimationFrame(frame);
      if (!seen) return;
      const step = Math.min(0.1, (ms - last) / 1000);
      last = ms;
      place(1 - Math.exp(-step * 3.4));
      move(ms / 1000);
      draw();
    };
    requestAnimationFrame(frame);
  }
}
