// Efectos de sonido sintetizados con Web Audio: sin archivos ni licencias.
let ctx;

// Los navegadores solo permiten audio tras un toque del usuario: llamar en el botón.
export function unlock() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq, start, dur, type = 'square', vol = 0.2, endFreq = freq) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function noise(start, dur, vol = 0.4) {
  const t = ctx.currentTime + start;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.buffer = buf;
  src.connect(gain).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  // Truco aterrizado: golpe de tabla + "pling" ascendente.
  land() { if (!ctx) return; noise(0, 0.08, 0.5); tone(660, 0.03, 0.12); tone(990, 0.1, 0.18); },
  // Combo: arpegio que sube de tono con cada truco encadenado.
  combo(n) {
    if (!ctx) return;
    const root = 440 * 2 ** (Math.min(n, 8) / 12);
    [1, 1.26, 1.5, 2].forEach((m, i) => tone(root * m, 0.12 + i * 0.07, 0.15, 'triangle', 0.25));
  },
  // Caída (boca abajo): golpe seco + tono que cae.
  bail() { if (!ctx) return; noise(0, 0.3, 0.7); tone(300, 0.05, 0.5, 'sawtooth', 0.25, 60); },
  // Se acaba el tiempo para encadenar combo.
  comboEnd() { if (!ctx) return; tone(500, 0, 0.12, 'sine', 0.15, 350); },
  // Cuenta atrás: 3, 2, 1 (agudo en el "ya").
  tick(last) { if (!ctx) return; tone(last ? 1320 : 660, 0, 0.15, 'square', 0.15); },
  // Fin de partida; si es récord, fanfarria más larga.
  end(record) {
    if (!ctx) return;
    const notes = record ? [523, 659, 784, 1047, 784, 1047] : [784, 659, 523];
    notes.forEach((f, i) => tone(f, i * 0.12, 0.2, 'square', 0.18));
  },
};
