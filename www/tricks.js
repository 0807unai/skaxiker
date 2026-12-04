// Lógica pura del juego: detección de trucos, nombres y puntuación.
// No toca el DOM ni los sensores, así se puede probar con `npm test`.

export const CONFIG = {
  START_SPEED: 250,   // º/s: por encima empieza un truco
  END_SPEED: 90,      // º/s: por debajo el móvil se considera "quieto"
  END_HOLD: 0.15,     // s quieto para dar el truco por terminado
  MAX_TRICK: 2.5,     // s: un giro más largo se descarta
  MIN_TURN: 150,      // º mínimos en un eje para que cuente media vuelta
  COMBO_WINDOW: 3,    // s para encadenar el siguiente truco
};

// Media vueltas (180º) redondeadas. Tolera ±30º de imprecisión del sensor.
const halfTurns = (deg) => (Math.abs(deg) < CONFIG.MIN_TURN ? 0 : Math.round(Math.abs(deg) / 180));

// rot = grados girados en cada eje del móvil (ejes de DeviceMotion):
//  y = eje largo  -> el móvil "voltea" como un kickflip
//  z = perpendicular a la pantalla -> gira plano como un shove-it
//  x = eje corto  -> da vueltas de punta a punta como un impossible
export function classify(rot) {
  const flip = halfTurns(rot.y);
  const shove = halfTurns(rot.z);
  const imp = halfTurns(rot.x);
  if (!flip && !shove && !imp) return null;

  const parts = [];
  let base = 0;
  if (flip && shove >= 2) { parts.push(flip >= 4 ? 'Double Tre Flip' : 'Tre Flip'); base += 400 * (flip / 2); }
  else if (flip && shove === 1) { parts.push('Varial ' + flipName(flip)); base += 200 + 100 * flip; }
  else {
    if (flip) { parts.push(flipName(flip)); base += 100 * flip; }
    if (shove) { parts.push(shove === 1 ? 'Shove-it' : `${shove * 180} Shove-it`); base += 50 * shove; }
  }
  if (imp) { parts.push(imp >= 4 ? 'Double Impossible' : 'Impossible'); base += 150 * imp; }
  return { name: parts.join(' + '), base };
}

function flipName(half) {
  if (half < 2) return 'Half Flip';
  if (half < 4) return 'Kickflip';
  if (half < 6) return 'Double Kickflip';
  return 'Triple Kickflip';
}

// Puntos = base × bonus de velocidad × multiplicador de combo.
// avgSpeed en º/s: a 720º/s (dos vueltas por segundo) el bonus es x2.
export function score(base, avgSpeed, combo) {
  const speedBonus = 1 + Math.min(avgSpeed, 1440) / 720;
  return Math.round(base * speedBonus * Math.max(1, combo));
}

// Máquina de estados: se le pasan las lecturas del giroscopio y devuelve
// { rot, avgSpeed, duration } cuando termina un giro; null el resto del tiempo.
export function createDetector() {
  let active = false, rot, time, still;
  return {
    update(rate, dt) {
      const speed = Math.hypot(rate.x, rate.y, rate.z);
      if (!active) {
        if (speed < CONFIG.START_SPEED) return null;
        active = true; rot = { x: 0, y: 0, z: 0 }; time = 0; still = 0;
      }
      // shortcut: integra cada eje por separado en el marco del móvil; exacto
      // para giros de un eje, aproximado en giros combinados. Si falla mucho en
      // tre flips, cambiar a integración con cuaterniones.
      rot.x += rate.x * dt; rot.y += rate.y * dt; rot.z += rate.z * dt;
      time += dt;
      still = speed < CONFIG.END_SPEED ? still + dt : 0;
      if (time > CONFIG.MAX_TRICK) { active = false; return null; }
      if (still < CONFIG.END_HOLD) return null;
      active = false;
      const duration = time - still;
      const total = Math.abs(rot.x) + Math.abs(rot.y) + Math.abs(rot.z);
      return { rot, duration, avgSpeed: duration > 0 ? total / duration : 0 };
    },
    get busy() { return active; },
  };
}
