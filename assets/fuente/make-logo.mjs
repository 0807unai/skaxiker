// Logo v2: monopatín 3D (board.png) + chispas curvas + spray orgánico + texto con volumen.
// Uso: node make-logo2.mjs <salida.svg>   (board.png debe estar junto al svg)
import { writeFileSync } from 'node:fs';

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const f = (n) => n.toFixed(1);
let defs = '', gid = 0;

// Fuego artificial: chispas que salen y caen por gravedad (curvas), con cabeza brillante y cola que se desvanece.
function burst(cx, cy, colors, n = 46, maxR = 200) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.15;
    const len = maxR * (0.5 + rnd() * 0.5);
    const r0 = 18 + rnd() * 20;
    const sx = cx + Math.cos(a) * r0, sy = cy + Math.sin(a) * r0;
    const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len + 0.0012 * len * len; // caída
    const mx = cx + Math.cos(a) * len * 0.6, my = cy + Math.sin(a) * len * 0.6;
    const c = colors[i % colors.length], id = 'sp' + gid++;
    defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(sx)}" y1="${f(sy)}" x2="${f(ex)}" y2="${f(ey)}"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="0.7" stop-color="${c}" stop-opacity="0.9"/><stop offset="1" stop-color="#fff"/></linearGradient>`;
    s += `<path d="M${f(sx)} ${f(sy)} Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}" stroke="url(#${id})" stroke-width="${f(3 + rnd() * 4)}" stroke-linecap="round" fill="none"/>`;
    s += `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(3 + rnd() * 3.5)}" fill="#fff"/>`;
    // purpurina alrededor
    for (let k = 0; k < 2; k++) s += `<circle cx="${f(ex + (rnd() - 0.5) * 50)}" cy="${f(ey + rnd() * 50)}" r="${f(1 + rnd() * 2.2)}" fill="${c}"/>`;
  }
  return `<g filter="url(#glow)">${s}<circle cx="${cx}" cy="${cy}" r="22" fill="#fff" opacity="0.9" filter="url(#soft)"/></g>`;
}

// Mancha de spray: elipse deformada (turbulencia), niebla de spray alrededor y chorretones curvos.
function spray(cx, cy, w, h, color, drips) {
  let s = `<g filter="url(#blob)"><ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${h}" fill="${color}"/>`;
  for (let i = 0; i < 10; i++) {
    const a = rnd() * Math.PI * 2;
    s += `<ellipse cx="${f(cx + Math.cos(a) * w * 0.8)}" cy="${f(cy + Math.sin(a) * h * 0.8)}" rx="${f(30 + rnd() * 50)}" ry="${f(25 + rnd() * 35)}" fill="${color}"/>`;
  }
  s += '</g><g>';
  for (let i = 0; i < 260; i++) { // niebla de spray (más densa cerca del borde)
    const a = rnd() * Math.PI * 2, d = 1 + Math.pow(rnd(), 2) * 0.45;
    s += `<circle cx="${f(cx + Math.cos(a) * w * d)}" cy="${f(cy + Math.sin(a) * h * d)}" r="${f(0.8 + rnd() * 3.5)}" fill="${color}" opacity="${f(0.4 + rnd() * 0.6)}"/>`;
  }
  for (const [x, len, wd] of drips) { // chorretón: se estrecha y acaba en gota
    const y0 = cy + h * 0.6, y1 = y0 + len, sway = (rnd() - 0.5) * 14;
    s += `<path d="M${x - wd} ${f(y0)} C${x - wd} ${f(y0 + len * 0.5)} ${f(x - wd * 0.4 + sway)} ${f(y1 - 20)} ${f(x - wd * 0.45 + sway)} ${f(y1)} A${f(wd * 0.75)} ${f(wd * 0.85)} 0 1 0 ${f(x + wd * 0.45 + sway)} ${f(y1)} C${f(x + wd * 0.4 + sway)} ${f(y1 - 20)} ${x + wd} ${f(y0 + len * 0.5)} ${x + wd} ${f(y0)}Z" fill="${color}"/>`;
  }
  return s + '</g>';
}

function star(x, y, r, fill) {
  let p = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; p += `${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)} `; }
  return `<polygon points="${p}" fill="${fill}" stroke="#000" stroke-width="5" stroke-linejoin="round" filter="url(#glowSmall)"/>`;
}

const TX = 'x="512" y="655" text-anchor="middle" font-family="Luckiest Guy" font-size="164" letter-spacing="3"';
const word = 'SKAXIKER';
// Extrusión: copias desplazadas en diagonal que dan el volumen.
let extrude = '';
for (let i = 18; i >= 1; i--) extrude += `<text ${TX} transform="translate(${f(i * 0.55)} ${f(i * 1.25)})" fill="${i > 12 ? '#000' : '#4a4a55'}" stroke="#000" stroke-width="16" stroke-linejoin="round">${word}</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1024 1024" width="1024" height="1024">
<defs>
  <style>@font-face { font-family: 'Luckiest Guy'; src: url(../www/fonts/LuckiestGuy-Regular.ttf); }</style>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="glowSmall" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="blob" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.2"/></filter>
  <filter id="concrete"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.45  0 0 0 0 0.5  0 0 0 -2.2 1.25" result="spots"/><feComposite in="spots" in2="SourceGraphic" operator="in" result="s"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge></filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="14" flood-color="#000" flood-opacity="0.65"/></filter>
  <linearGradient id="face" x1="0" y1="560" x2="0" y2="660" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#ececec"/><stop offset="1" stop-color="#a9a9b2"/></linearGradient>
  <linearGradient id="bolt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe259"/><stop offset="1" stop-color="#ff9a1f"/></linearGradient>
  ###DEFS###
</defs>
${burst(180, 255, ['#ffd400', '#ff7a00', '#ff2fa8', '#ffe9a0'])}
${burst(845, 245, ['#b44bff', '#18b4ff', '#ff2fa8', '#d9b8ff'])}
${spray(345, 590, 240, 105, '#ff2fa8', [[160, 95, 12], [250, 150, 15], [330, 70, 10], [440, 120, 13]])}
${spray(680, 600, 250, 100, '#18b4ff', [[590, 80, 11], [705, 160, 15], [800, 105, 12], [870, 60, 9]])}
${spray(520, 545, 150, 60, '#8a3cff', [])}
${star(95, 500, 26, '#ffd400')}${star(940, 485, 24, '#ffd400')}${star(130, 150, 15, '#fff')}${star(905, 130, 17, '#fff')}
<!-- monopatín 3D -->
<image href="board.png" xlink:href="board.png" x="-92" y="52" width="1114" height="613" filter="url(#shadow)"/>
<!-- trazo amarillo curvo (pincelada) bajo el texto -->
<path d="M250 770 C380 735 560 760 700 715 C740 702 790 690 830 672 C800 705 760 730 700 752 C560 800 400 790 270 800 C250 802 238 782 250 770Z" fill="url(#bolt)" stroke="#000" stroke-width="10" stroke-linejoin="round" filter="url(#glowSmall)"/>
<g transform="rotate(-6 512 620)">
  <!-- borde exterior amarillo -->
  <text ${TX} transform="translate(5 12)" fill="#ffd400" stroke="#ffd400" stroke-width="64" stroke-linejoin="round">${word}</text>
  ${extrude}
  <text ${TX} fill="#000" stroke="#000" stroke-width="18" stroke-linejoin="round">${word}</text>
  <text ${TX} fill="url(#face)" filter="url(#concrete)">${word}</text>
  <!-- brillo arriba de cada letra -->
  <text ${TX} fill="none" stroke="#fff" stroke-width="3" opacity="0.7" transform="translate(0 -3)">${word}</text>
</g>
</svg>`;

writeFileSync(process.argv[2], svg.replace('###DEFS###', defs));
console.log('ok', svg.length);
