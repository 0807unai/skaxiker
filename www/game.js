// Bucle del juego: lee sensores, aplica la lógica de tricks.js y pinta la pantalla.
import { CONFIG, classify, score, createDetector } from './tricks.js';
import { unlock, sfx } from './sound.js';
import { createBoardView } from './board3d.js';

const $ = (id) => document.getElementById(id);
const GAME_TIME = 60;

let view; // monopatín 3D (null si el móvil no tiene WebGL)
let mode, state, detector, total, combo, lastLand, timeLeft, faceUpSign, zSamples, lastEvt, gravityZ, gotSensor;

// ---------- Pantallas ----------
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
}
const record = (m) => Number(localStorage.getItem('skaxiker-rec-' + m) || 0);
function paintRecords() { $('rec-timed').textContent = record('timed'); $('rec-free').textContent = record('free'); }
paintRecords();

document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => start(b.dataset.mode)));
$('again').addEventListener('click', () => start(mode));
$('back').addEventListener('click', () => { paintRecords(); show('menu'); });
$('stop').addEventListener('click', () => finish());

// ---------- Inicio ----------
async function start(m) {
  unlock(); // tiene que ir antes de cualquier await: el navegador exige el toque del usuario
  // iPhone pide permiso explícito para leer el giroscopio.
  if (typeof DeviceMotionEvent?.requestPermission === 'function') {
    const res = await DeviceMotionEvent.requestPermission().catch(() => 'denied');
    if (res !== 'granted') return alert('Sin permiso de movimiento no se puede jugar. Actívalo en Ajustes > Safari.');
  }
  navigator.wakeLock?.request('screen').catch(() => {});
  screen.orientation?.lock?.('portrait').catch(() => {});

  mode = m; total = 0; combo = 0; lastLand = -Infinity; timeLeft = GAME_TIME;
  detector = createDetector(); zSamples = []; gotSensor = false; lastEvt = null;
  $('score').textContent = '0';
  $('timer').textContent = mode === 'timed' ? GAME_TIME : '∞';
  $('stop').hidden = mode === 'timed';
  $('trick').textContent = ''; $('points').textContent = '';
  show('game');
  if (view === undefined) { try { view = createBoardView($('board3d')); } catch { view = null; } }
  view?.reset();

  // Cuenta atrás: mientras tanto se calibra qué es "pantalla arriba".
  state = 'countdown';
  requestAnimationFrame(loop);
  for (let n = 3; n >= 1; n--) { $('trick').textContent = n; sfx.tick(false); await wait(800); if (state !== 'countdown') return; }
  if (!gotSensor) {
    state = 'off';
    $('hint').textContent = '';
    $('trick').textContent = 'Este dispositivo no tiene giroscopio 😢';
    $('stop').hidden = false;
    return;
  }
  // El signo de la gravedad en Z cambia entre Android e iPhone: se toma el que hay al empezar.
  const avg = zSamples.reduce((a, b) => a + b, 0) / zSamples.length;
  faceUpSign = Math.abs(avg) > 3 ? Math.sign(avg) : 1;
  $('trick').textContent = '¡YA!'; sfx.tick(true);
  $('hint').textContent = '';
  state = 'play';
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Sensores ----------
window.addEventListener('devicemotion', (e) => {
  const r = e.rotationRate, g = e.accelerationIncludingGravity;
  if (!r || r.alpha == null) return;
  gotSensor = true;
  gravityZ = g?.z ?? 0;
  const t = e.timeStamp / 1000;
  const dt = lastEvt == null ? 0 : Math.min(t - lastEvt, 0.1);
  lastEvt = t;
  if (state === 'countdown' || state === 'play') view?.rotate({ x: r.beta, y: r.gamma, z: r.alpha }, dt);

  if (state === 'countdown') {
    zSamples.push(gravityZ);
    $('hint').textContent = Math.abs(gravityZ) > 6 ? 'Calibrado ✔' : 'Pon la pantalla hacia arriba…';
    return;
  }
  if (state !== 'play') return;

  // Ejes según el estándar: alpha = Z, beta = X, gamma = Y (en º/s).
  const done = detector.update({ x: r.beta, y: r.gamma, z: r.alpha }, dt);
  if (done) land(done, t);
});

// ---------- Trucos ----------
function land({ rot, avgSpeed, duration }, now) {
  const trick = classify(rot);
  if (!trick) return; // movimiento pequeño: ni puntúa ni penaliza

  if (gravityZ * faceUpSign < -4) {
    // Boca abajo = caída: no puntúa y se pierde el combo.
    combo = 0; lastLand = -Infinity;
    sfx.bail();
    navigator.vibrate?.(300);
    popup(trick.name, '¡CAÍDA!', 'bail');
    return;
  }

  const startedAt = now - duration;
  combo = startedAt - lastLand <= CONFIG.COMBO_WINDOW ? combo + 1 : 1;
  lastLand = now;
  const pts = score(trick.base, avgSpeed, combo);
  total += pts;
  $('score').textContent = total;
  sfx.land();
  if (combo > 1) sfx.combo(combo);
  popup(trick.name, `+${pts}${combo > 1 ? `  (x${combo})` : ''}`, combo > 1 ? 'combo' : 'ok');
}

function popup(name, pts, cls) {
  const c = $('center');
  c.className = '';
  void c.offsetWidth; // reinicia la animación CSS
  c.className = 'pop ' + cls;
  $('trick').textContent = name;
  $('points').textContent = pts;
}

// ---------- Bucle de tiempo ----------
let prevFrame;
function loop(ts) {
  if (state !== 'play' && state !== 'countdown') return;
  const dt = prevFrame ? (ts - prevFrame) / 1000 : 0;
  prevFrame = ts;
  view?.render(dt);
  if (state === 'countdown') return requestAnimationFrame(loop);
  const now = performance.now() / 1000;

  // La barra de combo se vacía; si llega a 0 se pierde el combo (salvo en mitad de un giro).
  const left = CONFIG.COMBO_WINDOW - (now - lastLand);
  if (combo > 0 && left <= 0 && !detector.busy) { if (combo > 1) sfx.comboEnd(); combo = 0; }
  $('combo-bar').style.width = combo > 0 ? Math.max(0, left / CONFIG.COMBO_WINDOW) * 100 + '%' : '0';
  $('combo-x').textContent = combo > 1 ? `COMBO x${combo}` : '';

  if (mode === 'timed') {
    timeLeft -= dt;
    $('timer').textContent = Math.max(0, Math.ceil(timeLeft));
    if (timeLeft <= 0) return finish();
  }
  requestAnimationFrame(loop);
}

// ---------- Final ----------
function finish() {
  state = 'off'; prevFrame = null;
  const isRecord = total > record(mode);
  if (isRecord) localStorage.setItem('skaxiker-rec-' + mode, total);
  sfx.end(isRecord);
  $('end-title').textContent = isRecord ? '¡NUEVO RÉCORD!' : 'Fin de la partida';
  $('end-score').textContent = total;
  $('end-detail').textContent = `Récord ${mode === 'timed' ? 'contrarreloj' : 'libre'}: ${record(mode)}`;
  show('end');
}
