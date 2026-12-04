// Monopatín 3D (Three.js). Lo usan el juego (createBoardView) y el logo
// (assets/fuente/board.html), así los dos muestran exactamente el mismo modelo.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

// ---------- Texturas generadas (canvas) ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeTextures() {
  let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // Lija: negro granulado con algo de desgaste.
  const grip = canvasTex(2048, 512, (g, w, h) => {
    g.fillStyle = '#141414'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160000; i++) { const v = 10 + rnd() * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    g.globalAlpha = 0.12; g.strokeStyle = '#bfa57a';
    for (let i = 0; i < 60; i++) { g.lineWidth = 1 + rnd() * 3; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + rnd() * 30, x + 40 + rnd() * 120, y + rnd() * 40 - 20); g.stroke(); }
  });
  const gripBump = canvasTex(1024, 256, (g, w, h) => {
    for (let i = 0; i < 90000; i++) { const v = rnd() * 255; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }, false);
  // Canto: 7 capas de arce, una teñida de azul.
  const ply = canvasTex(1024, 256, (g, w, h) => {
    const cols = ['#e7c08a', '#d9a55e', '#e7c08a', '#2b8fd6', '#e7c08a', '#d9a55e', '#e7c08a'];
    const lh = h / cols.length;
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * lh, w, lh + 1); });
    g.globalAlpha = 0.15; for (let i = 0; i < 400; i++) { g.fillStyle = '#7a4a1a'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 30, 1); }
  });
  // Gráfico de abajo: spray rosa/azul con el nombre.
  const graphic = canvasTex(2048, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#18b4ff'); gr.addColorStop(0.5, '#8a3cff'); gr.addColorStop(1, '#ff2fa8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = ['#ffd400', '#fff', '#000'][i % 3]; g.globalAlpha = rnd() * 0.5; g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() * 4, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.font = 'bold 260px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 26; g.strokeStyle = '#000'; g.strokeText('SKAXIKER', w / 2, h / 2); g.fillStyle = '#ffd400'; g.fillText('SKAXIKER', w / 2, h / 2);
  });
  return { grip, gripBump, ply, graphic };
}

// ---------- Modelo ----------
// Eje largo de la tabla = X, arriba (lija) = Y, ancho = Z.
export function buildBoard() {
  const tx = makeTextures();
  // Tabla: caja muy subdividida que se deforma (contorno redondeado, concave y kicks).
  const L = 8.0, Wd = 2.05, T = 0.13;
  const deckGeo = new THREE.BoxGeometry(L, T, Wd, 220, 2, 48);
  const pos = deckGeo.attributes.position, v = new THREE.Vector3();
  const half = L / 2, r = Wd / 2, flat = half - r;
  const kickStart = 2.85, kickK = 0.75;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ax = Math.abs(v.x);
    if (ax > flat) { const d = Math.min(ax - flat, r * 0.999); v.z *= Math.sqrt(r * r - d * d) / r; } // nose/tail redondos
    const zn = v.z / r;
    let y = v.y + 0.09 * zn * zn; // concave
    if (ax > kickStart) { const k = ax - kickStart; y += kickK * k * k; } // kicks
    pos.setXYZ(i, v.x, y, v.z);
  }
  deckGeo.computeVertexNormals();
  const mGrip = new THREE.MeshStandardMaterial({ map: tx.grip, bumpMap: tx.gripBump, bumpScale: 2.2, roughness: 0.95, metalness: 0 });
  const mPly = new THREE.MeshStandardMaterial({ map: tx.ply, roughness: 0.6 });
  const mGraphic = new THREE.MeshStandardMaterial({ map: tx.graphic, roughness: 0.35, metalness: 0.05 });
  // grupos de BoxGeometry: +x, -x, +y (arriba), -y (abajo), +z, -z
  const deck = new THREE.Mesh(deckGeo, [mPly, mPly, mGrip, mGraphic, mPly, mPly]);

  const mMetal = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 1, roughness: 0.28 });
  const mDark = new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.8, roughness: 0.4 });
  const mBush = new THREE.MeshStandardMaterial({ color: '#ffd400', roughness: 0.55 });
  const mWheel = new THREE.MeshPhysicalMaterial({ color: '#e2cc9c', roughness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.5 });

  // Rueda: perfil girado (lathe) con bordes redondeados y hueco del rodamiento.
  const wr = 0.33, ww = 0.3, prof = [];
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i / 24) * Math.PI; prof.push(new THREE.Vector2(wr - 0.07 + Math.cos(a) * 0.07, (ww / 2 - 0.07) * Math.sign(Math.sin(a)) + Math.sin(a) * 0.07)); }
  prof.unshift(new THREE.Vector2(0.11, -ww / 2 + 0.02)); prof.push(new THREE.Vector2(0.11, ww / 2 - 0.02));
  const wheelGeo = new THREE.LatheGeometry(prof, 64);
  wheelGeo.rotateX(Math.PI / 2);

  function truck(x) {
    const g = new THREE.Group();
    const add = (geo, mat, y, rotX = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, z); m.rotation.x = rotX; g.add(m); };
    add(new RoundedBoxGeometry(0.75, 0.06, 0.55, 3, 0.02), mDark, -0.1);           // base
    add(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 24), mBush, -0.21);            // goma
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 12), mMetal, -0.2);             // kingpin
    add(new THREE.CapsuleGeometry(0.11, 1.1, 8, 24), mMetal, -0.36, Math.PI / 2);   // colgador
    add(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 20), mMetal, -0.3);              // cuello
    add(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 12), mMetal, -0.38, Math.PI / 2); // eje
    for (const z of [-0.88, 0.88]) {
      add(wheelGeo, mWheel, -0.38, 0, z);
      add(new THREE.CylinderGeometry(0.1, 0.1, ww * 0.9, 24), mDark, -0.38, Math.PI / 2, z); // rodamiento
    }
    g.position.set(x, -0.02, 0);
    return g;
  }

  const board = new THREE.Group();
  board.add(deck, truck(-2.45), truck(2.45));
  board.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return board;
}

// Entorno de reflejos + luz principal cálida y contraluces rosa/azul.
export function addStudioLights(scene, renderer) {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight('#fff4e0', 2.6); key.position.set(4, 8, 6);
  const rimPink = new THREE.DirectionalLight('#ff2fa8', 2.2); rimPink.position.set(-7, 2, -4);
  const rimBlue = new THREE.DirectionalLight('#18b4ff', 2.2); rimBlue.position.set(7, 1, -5);
  scene.add(key, rimPink, rimBlue, new THREE.HemisphereLight('#ffffff', '#3a2a50', 0.5));
  return key;
}

// ---------- Vista del juego ----------
// El monopatín copia la rotación del móvil: se integra la velocidad de giro del
// giroscopio en un cuaternión. Al quedarse quieto vuelve poco a poco a la pose de
// reposo para que no se acumule deriva.
export function createBoardView(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  addStudioLights(scene, renderer);
  const spin = new THREE.Group();   // rotación que viene del giroscopio
  spin.add(buildBoard());
  const rest = new THREE.Group();   // pose de reposo: algo inclinada para verse en 3D
  rest.rotation.set(0.35, -0.45, 0);
  rest.add(spin);
  scene.add(rest);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 1.2, 14);
  camera.lookAt(0, 0, 0);

  const q = new THREE.Quaternion(), axis = new THREE.Vector3();
  let speed = 0;

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // en pantallas estrechas se aleja la cámara para que quepa la tabla entera
    camera.position.z = Math.max(13, 12 / camera.aspect + 5);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  return {
    // rate: º/s en ejes del móvil (x = beta, y = gamma, z = alpha); dt en segundos.
    // Ejes del móvil -> tabla: y (largo) -> X, z (pantalla) -> Y, x (corto) -> Z.
    rotate(rate, dt) {
      axis.set(rate.y, rate.z, rate.x);
      speed = axis.length();
      if (speed < 1e-3 || !dt) return;
      q.setFromAxisAngle(axis.normalize(), THREE.MathUtils.degToRad(speed * dt));
      spin.quaternion.multiply(q).normalize(); // giro en ejes propios de la tabla
    },
    render(dt) {
      if (speed < 60) spin.quaternion.slerp(new THREE.Quaternion(), Math.min(1, dt * 2.5));
      renderer.render(scene, camera);
    },
    reset() { spin.quaternion.identity(); speed = 0; },
  };
}
