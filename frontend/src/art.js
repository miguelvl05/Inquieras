/* ---------- color ---------- */
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))
function rgb(hex) {
  const s = hex.replace('#', '')
  const n = parseInt(
    s.length === 3
      ? s
          .split('')
          .map((c) => c + c)
          .join('')
      : s,
    16,
  )
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')
export function mix(a, b, t) {
  const A = rgb(a),
    B = rgb(b)
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t)
}
export const shade = (hex, t) => mix(hex, '#2B1A25', t)
export const tint = (hex, t) => mix(hex, '#FFFFFF', t)
const lum = (hex) => {
  const [r, g, b] = rgb(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}
/** Para nombres de dos tonos ("Rosa-Blanco") el segundo color. */
const NAMED = {
  blanco: '#FAF8F6',
  negro: '#2A2A2E',
  rosa: '#F3A9C2',
  azul: '#2F5F9E',
  rojo: '#C94040',
  verde: '#6FAE84',
  amarillo: '#F4D35E',
  gris: '#A9A7AE',
  lila: '#C7B3F0',
  celeste: '#A8D3EE',
  naranja: '#F29B54',
}
export function secondTone(colorName) {
  const parts = colorName.toLowerCase().split(/\s*[-/]\s*/)
  return parts.length > 1 ? NAMED[parts[1]] || '#FAF8F6' : '#FAF8F6'
}
/* ---------- estampados (SVG <pattern>) ---------- */
function flower(x, y, r, petal, center, rot = 0) {
  let p = ''
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * 72 * Math.PI) / 180
    p += `<ellipse cx="${(x + Math.cos(a) * r * 0.62).toFixed(1)}" cy="${(y + Math.sin(a) * r * 0.62).toFixed(1)}" rx="${(r * 0.52).toFixed(1)}" ry="${(r * 0.36).toFixed(1)}" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${(x + Math.cos(a) * r * 0.62).toFixed(1)} ${(y + Math.sin(a) * r * 0.62).toFixed(1)})" fill="${petal}"/>`
  }
  return p + `<circle cx="${x}" cy="${y}" r="${(r * 0.26).toFixed(1)}" fill="${center}"/>`
}
const leaf = (x, y, rot, c) =>
  `<path d="M${x} ${y} q 9 -10 20 0 q -11 10 -20 0z" fill="${c}" transform="rotate(${rot} ${x} ${y})"/>`
export function patternDefs(p, color, colorName = '', id = 'pt', scale = 1) {
  const s = scale
  const dark = shade(color, 0.18),
    light = tint(color, 0.35)
  switch (p) {
    case 'stripes': {
      const b = secondTone(colorName)
      return `<pattern id="${id}" width="${40 * s}" height="${40 * s}" patternUnits="userSpaceOnUse"><rect width="${40 * s}" height="${40 * s}" fill="${b}"/><rect width="${40 * s}" height="${18 * s}" fill="${color}"/></pattern>`
    }
    case 'floral': {
      const base = color
      const pinks =
        lum(color) > 0.9 || lum(color) < 0.55
          ? ['#EE7FA3', '#F7C3D3', '#D9577F']
          : rgb(color)[0] > rgb(color)[2] + 30 && rgb(color)[1] < 220
            ? ['#FFFFFF', '#D9406F', '#FFF4F7']
            : ['#EE7FA3', '#FFFFFF', '#D9577F']
      const t = 130 * s
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${base}"/><g transform="scale(${s})">
        ${leaf(30, 46, -30, '#8DBF9B')}${leaf(92, 108, 140, '#8DBF9B')}${leaf(98, 30, 60, '#A7CFB1')}
        ${flower(26, 30, 15, pinks[0], '#F6D365', 0.3)}${flower(88, 92, 13, pinks[1], '#F6D365', 1.1)}${flower(96, 20, 9, pinks[2], '#FFF2B2', 0.7)}${flower(40, 104, 8, pinks[2], '#FFF2B2', 0.2)}
        <circle cx="64" cy="58" r="3" fill="${pinks[0]}"/><circle cx="118" cy="66" r="2.5" fill="#FFFFFF"/><circle cx="10" cy="80" r="2.5" fill="${pinks[1]}"/></g></pattern>`
    }
    case 'watercolor': {
      const t = 300 * s
      return `<filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${3.2 * s}"/></filter>
      <pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${color}"/><g transform="scale(${s})">
        <g filter="url(#${id}b)" opacity=".85">
          <circle cx="70" cy="80" r="40" fill="#F4A3B8"/><circle cx="95" cy="70" r="26" fill="#F7C2CF"/><circle cx="60" cy="98" r="22" fill="#EE8FA8"/>
          <circle cx="220" cy="200" r="36" fill="#C9B6F0"/><circle cx="240" cy="215" r="22" fill="#B59BE6"/>
          <circle cx="210" cy="60" r="20" fill="#FFC9A8"/><circle cx="60" cy="240" r="28" fill="#FFD1A9"/><circle cx="80" cy="250" r="16" fill="#F7A98C"/>
          <ellipse cx="128" cy="140" rx="30" ry="12" fill="#9ED0B0" transform="rotate(-30 128 140)"/><ellipse cx="160" cy="250" rx="26" ry="10" fill="#9ED0B0" transform="rotate(30 160 250)"/>
          <ellipse cx="265" cy="110" rx="22" ry="9" fill="#A9D8BC" transform="rotate(60 265 110)"/>
        </g>
        <g fill="none" stroke="#D8708F" stroke-width="1.6" opacity=".55"><path d="M55 80 q15 -20 30 0 q-15 18 -30 0"/><path d="M205 200 q15 -18 30 0 q-15 16 -30 0"/><path d="M48 240 q12 -14 24 0"/></g></g></pattern>`
    }
    case 'oxford': {
      const t = 8 * s
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${color}"/><path d="M0 ${t / 4}h${t / 2}M${t / 2} ${(3 * t) / 4}h${t / 2}" stroke="${shade(color, 0.08)}" stroke-width="${1.6 * s}"/><path d="M${t / 4} 0v${t / 2}M${(3 * t) / 4} ${t / 2}v${t / 2}" stroke="${tint(color, 0.5)}" stroke-width="${1 * s}"/></pattern>`
    }
    case 'denim': {
      const t = 10 * s
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="${t}" height="${t}" fill="${color}"/><rect width="${t}" height="${3.2 * s}" fill="${shade(color, 0.14)}"/><rect y="${6 * s}" width="${t}" height="${1.2 * s}" fill="${tint(color, 0.18)}"/></pattern>`
    }
    case 'twill': {
      const t = 9 * s
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><rect width="${t}" height="${t}" fill="${color}"/><rect width="${t}" height="${2.5 * s}" fill="${shade(color, 0.07)}"/></pattern>`
    }
    case 'linen': {
      const t = 60 * s
      let lines = ''
      for (let i = 0; i < 14; i++) {
        const y = (i * 4.3 + (i % 3)) * s,
          x = ((i * 23) % 60) * s
        lines += `<rect x="${x}" y="${y}" width="${(14 + (i % 4) * 6) * s}" height="${1.1 * s}" fill="${i % 2 ? shade(color, 0.07) : tint(color, 0.45)}"/>`
      }
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${color}"/>${lines}</pattern>`
    }
    case 'tiedye': {
      const t = 420 * s
      return `<radialGradient id="${id}g1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".18" stop-color="#F7D6E6"/><stop offset=".36" stop-color="#F49AC1"/><stop offset=".52" stop-color="#FFD36E"/><stop offset=".68" stop-color="#8FD3C1"/><stop offset=".84" stop-color="#8CA8F0"/><stop offset="1" stop-color="#C79BEA"/></radialGradient>
      <filter id="${id}w"><feTurbulence type="fractalNoise" baseFrequency="${0.012 / s}" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${70 * s}"/></filter>
      <pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="#C79BEA"/><g filter="url(#${id}w)"><circle cx="${t / 2}" cy="${t / 2}" r="${t * 0.62}" fill="url(#${id}g1)"/></g></pattern>`
    }
    case 'satin': {
      return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="${shade(color, 0.12)}"/><stop offset=".32" stop-color="${tint(color, 0.42)}"/><stop offset=".48" stop-color="${color}"/><stop offset=".7" stop-color="${tint(color, 0.3)}"/><stop offset="1" stop-color="${shade(color, 0.15)}"/></linearGradient>`
    }
    case 'mesh': {
      const t = 9 * s
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${color}"/><circle cx="${t / 2}" cy="${t / 2}" r="${1.4 * s}" fill="${shade(color, 0.22)}"/></pattern>`
    }
    case 'fleece':
    case 'jersey':
    case 'solid':
    default: {
      const t = 6 * s
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${color}"/><path d="M0 ${t / 2}h${t}" stroke="${p === 'fleece' ? tint(color, 0.25) : shade(color, 0.035)}" stroke-width="${0.8 * s}"/></pattern>`
    }
  }
  void dark
  void light
}
/* ---------- utilidades de dibujo ---------- */
const stitch = (d, c, w = 1.6) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="6 5" stroke-linecap="round"/>`
const line = (d, c, w = 2, o = 1) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`
const button = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${shade(c, 0.25)}" stroke-width="1.2"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.16}" fill="${shade(c, 0.4)}"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.16}" fill="${shade(c, 0.4)}"/><circle cx="${x - r * 0.3}" cy="${y + r * 0.3}" r="${r * 0.16}" fill="${shade(c, 0.4)}"/><circle cx="${x + r * 0.3}" cy="${y + r * 0.3}" r="${r * 0.16}" fill="${shade(c, 0.4)}"/>`
const rivet = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#metal)" stroke="#8A6A2E" stroke-width="1"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="none" stroke="#7A5A22" stroke-width="1"/>`
/** Una pieza: silueta rellena con estampado + sombreado + detalles encima. */
function piece(id, outline, fill, color, extra = '', opts = {}) {
  var _a
  const ss = (_a = opts.sideShade) !== null && _a !== void 0 ? _a : 0.13
  return `<g filter="url(#drop)"><path d="${outline}" fill="${color}"/></g>
  <clipPath id="${id}"><path d="${outline}"/></clipPath>
  <g clip-path="url(#${id})">
    <rect x="-200" y="-200" width="1200" height="1400" fill="${fill}"/>
    <rect x="-200" y="-200" width="1200" height="1400" fill="url(#sideshade)" opacity="${ss / 0.13}"/>
    <rect x="-200" y="-200" width="1200" height="1400" fill="url(#topshade)"/>
    ${opts.fold || ''}
    <rect x="-200" y="-200" width="1200" height="1400" filter="url(#grain)" opacity=".18"/>
    ${extra}
  </g>
  <path d="${outline}" fill="none" stroke="${shade(color, 0.3)}" stroke-opacity=".35" stroke-width="1.5"/>`
}
/* ---------- prendas (lienzo 800 x 1000, centro x = 400) ---------- */
function tshirt(id, fill, color, o = {}) {
  const outline =
    o.sleeve === 'puff'
      ? 'M318 168 Q400 228 482 168 L560 186 Q640 196 676 262 Q684 300 648 340 Q600 330 560 322 L562 735 Q400 756 238 735 L240 322 Q200 330 152 340 Q116 300 124 262 Q160 196 240 186 Z'
      : 'M318 166 Q400 230 482 166 L562 184 L670 262 L626 354 L560 320 L562 735 Q400 754 238 735 L240 320 L174 354 L130 262 L238 184 Z'
  const rib = o.rib || shade(color, 0.12)
  const sc = shade(color, 0.32)
  let det = ''
  if (o.collar === 'peterpan') {
    det += `<path d="M318 166 Q330 222 396 232 Q404 212 400 196 Q356 200 318 166Z M482 166 Q470 222 404 232 Q396 212 400 196 Q444 200 482 166Z" fill="${lum(color) > 0.93 ? '#FFFFFF' : '#FFFFFF'}" stroke="#CDB3C0" stroke-width="2.2"/>`
    det += stitch('M330 178 Q342 214 392 222', '#E2C9D3', 1.2) + stitch('M470 178 Q458 214 408 222', '#E2C9D3', 1.2)
  } else {
    det += `<path d="M318 166 Q400 230 482 166" fill="none" stroke="${rib}" stroke-width="16"/>`
    det += stitch('M326 180 Q400 238 474 180', sc, 1.3)
  }
  if (o.placket)
    det += `<rect x="391" y="226" width="18" height="120" fill="${shade(color, 0.04)}" stroke="${shade(color, 0.15)}"/>${button(400, 256, 6, '#FFFFFF')}${button(400, 292, 6, '#FFFFFF')}${button(400, 328, 6, '#FFFFFF')}`
  if (o.sleeve === 'puff') {
    det += `<path d="M152 340 Q190 326 240 322" fill="none" stroke="${shade(color, 0.1)}" stroke-width="14"/><path d="M648 340 Q610 326 560 322" fill="none" stroke="${shade(color, 0.1)}" stroke-width="14"/>`
    for (let i = 0; i < 6; i++)
      det +=
        line(`M${176 + i * 12} ${210 + i * 4} q4 18 0 36`, shade(color, 0.18), 1.3, 0.6) +
        line(`M${624 - i * 12} ${210 + i * 4} q-4 18 0 36`, shade(color, 0.18), 1.3, 0.6)
  } else {
    det += stitch('M148 266 L188 345', sc, 1.3) + stitch('M652 266 L612 345', sc, 1.3)
  }
  det += stitch('M242 716 Q400 736 558 716', sc, 1.4)
  if (o.embroidery) {
    const e = (x, y, k) =>
      flower(x, y, 9 * k, '#E98BAA', '#F6C945', 0.4) +
      leaf(x - 4, y + 10 * k, 120, '#7FB894') +
      leaf(x + 6, y + 9 * k, 40, '#7FB894')
    det += e(332, 280, 1) + e(356, 316, 0.7) + e(468, 280, 1) + e(444, 316, 0.7) + e(178, 300, 0.7) + e(622, 300, 0.7)
  }
  if (o.graphic) det += o.graphic
  const fold = `<path d="M300 420 q20 160 -6 300" stroke="${shade(color, 0.3)}" stroke-width="22" fill="none" opacity=".06"/><path d="M500 380 q-14 180 10 330" stroke="#fff" stroke-width="26" fill="none" opacity=".1"/>`
  return piece(id, outline, fill, color, det, {
    fold,
  })
}
function adventureGraphic(color) {
  const ink = lum(color) > 0.6 ? '#3B1232' : '#FFFFFF'
  const acc = '#F6C945'
  return `<g transform="translate(400 400)">
    <clipPath id="advc"><circle r="78"/></clipPath>
    <circle r="78" fill="${shade(color, 0.08)}"/>
    <g clip-path="url(#advc)">
      <circle cx="30" cy="-28" r="17" fill="${acc}"/>
      <path d="M-90 40 L-30 -20 L-8 6 L18 -34 L90 40 Z" fill="${ink}" opacity=".92"/>
      <path d="M18 -34 L30 -16 L22 -10 L13 -19 L5 -13Z M-30 -20 L-21 -8 L-32 -4 L-39 -10Z" fill="${color}" opacity=".9"/>
      <path d="M-58 44 l12 -30 l12 30z M-42 44 l9 -22 l9 22z M50 44 l10 -26 l10 26z" fill="${shade(color, 0.45)}"/>
      <rect x="-90" y="40" width="180" height="60" fill="${shade(color, 0.3)}"/>
    </g>
    <circle r="78" fill="none" stroke="${ink}" stroke-width="5"/>
    <text y="124" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="38" letter-spacing="2" fill="${ink}">ADVENTURE</text>
    <text y="152" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="17" letter-spacing="6" fill="${ink}" opacity=".85">EXPLORA SIEMPRE</text>
  </g>`
}
function shirt(id, fill, color) {
  const outline =
    'M332 168 L240 192 Q170 230 150 330 L92 600 L152 622 L208 400 L248 336 L250 728 Q300 752 400 764 Q500 752 550 728 L552 336 L592 400 L648 622 L708 600 L650 330 Q630 230 560 192 L468 168 Z'
  const sc = shade(color, 0.28)
  let det = ''
  det += `<path d="M240 192 Q400 222 560 192" fill="none" stroke="${shade(color, 0.14)}" stroke-width="1.5"/>`
  det +=
    `<rect x="388" y="214" width="24" height="560" fill="${shade(color, 0.03)}"/>` +
    line('M388 214 V770 M412 214 V770', shade(color, 0.18), 1.4)
  for (const y of [262, 344, 426, 508, 590, 672]) det += button(400, y, 7.5, tint(color, 0.6))
  det +=
    `<path d="M448 300 h80 v76 l-40 16 l-40 -16z" fill="${shade(color, 0.04)}" stroke="${shade(color, 0.2)}" stroke-width="1.5"/>` +
    stitch('M452 312 h72', sc, 1.2)
  det += `<path d="M92 600 L152 622 L164 578 L104 556Z" fill="${shade(color, 0.08)}" stroke="${shade(color, 0.2)}"/><path d="M708 600 L648 622 L636 578 L696 556Z" fill="${shade(color, 0.08)}" stroke="${shade(color, 0.2)}"/>`
  det += button(132, 590, 5, tint(color, 0.6)) + button(668, 590, 5, tint(color, 0.6))
  det += stitch('M254 712 Q330 738 400 746 Q470 738 546 712', sc, 1.3)
  det +=
    line('M250 336 Q240 330 210 398', shade(color, 0.2), 1.4, 0.6) +
    line('M552 336 Q562 330 592 398', shade(color, 0.2), 1.4, 0.6)
  const fold = `<path d="M300 400 q16 180 -4 320" stroke="${shade(color, 0.35)}" stroke-width="20" fill="none" opacity=".06"/><path d="M130 420 q10 80 -14 170" stroke="#fff" stroke-width="16" fill="none" opacity=".14"/>`
  const collar = `<path d="M332 168 Q400 142 468 168 L460 150 Q400 126 340 150Z" fill="${shade(color, 0.06)}" stroke="${shade(color, 0.22)}" stroke-width="1.4"/>
    <path d="M400 214 L334 164 L306 246 Q350 240 400 214Z" fill="${tint(color, 0.15)}" stroke="${shade(color, 0.22)}" stroke-width="1.5"/>
    <path d="M400 214 L466 164 L494 246 Q450 240 400 214Z" fill="${tint(color, 0.15)}" stroke="${shade(color, 0.22)}" stroke-width="1.5"/>
    ${stitch('M392 214 L338 176 L318 236', sc, 1.1)}${stitch('M408 214 L462 176 L482 236', sc, 1.1)}`
  return (
    piece(id, outline, fill, color, det, {
      fold,
    }) + collar
  )
}
/** Falda con borde ondulado (capas de tul). */
function scallopSkirt(xl, xr, yTop, w, yHem, n = 10, curve = 0.82) {
  let d = `M${xl} ${yTop} L${xr} ${yTop} Q${400 + w * curve} ${(yTop + yHem) / 2} ${400 + w} ${yHem}`
  for (let i = 1; i <= n; i++) {
    const x = 400 + w - (2 * w * i) / n
    d += ` Q${x + w / n} ${yHem + 28} ${x} ${yHem}`
  }
  return d + ` Q${400 - w * curve} ${(yTop + yHem) / 2} ${xl} ${yTop} Z`
}
function dress(id, fill, color, party = false) {
  const bodice = party
    ? 'M300 206 Q340 184 372 200 Q400 222 428 200 Q460 184 500 206 L520 222 Q530 300 518 410 Q400 424 282 410 Q270 300 280 214 Z'
    : 'M326 168 Q400 222 474 168 L516 178 Q536 250 524 330 L520 410 Q400 424 280 410 L276 330 Q264 250 284 178 Z'
  const skirt = party
    ? 'M282 404 Q400 420 518 404 Q640 540 712 820 Q560 878 400 880 Q240 878 88 820 Q160 540 282 404Z'
    : 'M282 404 Q400 420 518 404 Q600 560 664 816 Q520 862 400 864 Q280 862 136 816 Q200 560 282 404Z'
  const sc = shade(color, 0.3)
  let out = ''
  if (party) {
    // capas de tul
    const layer = (k, op) =>
      `<path d="${scallopSkirt(282, 518, 404, 312 - k * 24, 840 - k * 38, 11)}" fill="url(#tulle)" opacity="${op}"/>`
    out += `<g filter="url(#drop)"><path d="${scallopSkirt(282, 518, 404, 312, 840, 11)}" fill="${tint(color, 0.3)}" opacity=".6"/></g>`
    out += layer(0, 0.8) + layer(1, 0.85) + layer(2, 0.9)
    out += `<path d="${scallopSkirt(282, 518, 404, 312, 840, 11)}" fill="url(#tullenet)" opacity=".3"/>`
    for (let i = 0; i < 40; i++) {
      const x = 180 + ((i * 97) % 440),
        y = 470 + ((i * 53) % 360)
      out += `<path d="M${x} ${y - 6} L${x + 1.5} ${y - 1.5} L${x + 6} ${y} L${x + 1.5} ${y + 1.5} L${x} ${y + 6} L${x - 1.5} ${y + 1.5} L${x - 6} ${y} L${x - 1.5} ${y - 1.5}Z" fill="#FFFFFF" opacity="${0.5 + (i % 3) * 0.15}"/>`
    }
  } else {
    let folds = ''
    for (let i = 0; i < 7; i++) {
      const x0 = 300 + i * 33,
        x1 = 150 + i * 84
      folds += `<path d="M${x0} 420 Q${(x0 + x1) / 2} 640 ${x1} 860" stroke="${i % 2 ? '#FFFFFF' : shade(color, 0.4)}" stroke-width="${i % 2 ? 30 : 22}" fill="none" opacity="${i % 2 ? 0.12 : 0.09}"/>`
    }
    const hemDet = stitch('M146 800 Q280 842 400 844 Q520 842 654 800', sc, 1.4)
    out += piece(`${id}s`, skirt, fill, color, hemDet, {
      fold: folds,
    })
  }
  let bdet = ''
  if (party) {
    bdet += `<path d="M300 300 q100 30 200 0" stroke="#fff" stroke-width="40" fill="none" opacity=".12"/>`
  } else {
    bdet += `<path d="M326 168 Q400 222 474 168" fill="none" stroke="${shade(color, 0.1)}" stroke-width="10"/>`
    // bordado del escote
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        x = (1 - t) * (1 - t) * 330 + 2 * (1 - t) * t * 400 + t * t * 470,
        y = (1 - t) * (1 - t) * 182 + 2 * (1 - t) * t * 238 + t * t * 182
      bdet += i % 2 ? `<circle cx="${x}" cy="${y}" r="3.2" fill="#FFFFFF"/>` : flower(x, y, 7, '#FFFFFF', '#F6C945', i)
    }
  }
  bdet += `<path d="M280 404 Q400 422 520 404" fill="none" stroke="${shade(color, 0.15)}" stroke-width="${party ? 16 : 8}"/>`
  const bod = piece(`${id}b`, bodice, party ? 'url(#satin)' : fill, color, bdet)
  // mangas
  const sleeves = party
    ? `<g filter="url(#drop)"><ellipse cx="266" cy="246" rx="38" ry="30" fill="${tint(color, 0.2)}"/><ellipse cx="534" cy="246" rx="38" ry="30" fill="${tint(color, 0.2)}"/></g>
       <ellipse cx="266" cy="246" rx="38" ry="30" fill="url(#tulle)"/><ellipse cx="534" cy="246" rx="38" ry="30" fill="url(#tulle)"/>`
    : `<g filter="url(#drop)"><path d="M284 178 Q226 196 214 270 Q250 258 282 296 Z" fill="${color}"/><path d="M516 178 Q574 196 586 270 Q550 258 518 296 Z" fill="${color}"/></g>
       <path d="M284 178 Q226 196 214 270 Q250 258 282 296 Z" fill="${fill}"/><path d="M516 178 Q574 196 586 270 Q550 258 518 296 Z" fill="${fill}"/>
       <path d="M284 178 Q226 196 214 270 Q250 258 282 296 Z M516 178 Q574 196 586 270 Q550 258 518 296 Z" fill="${shade(color, 0.4)}" opacity=".1"/>`
  let bow = ''
  if (party) {
    const bc = shade(color, 0.12)
    bow = `<g transform="translate(400 412)" filter="url(#drop)"><path d="M0 0 C-40 -46 -96 -30 -88 4 C-82 34 -36 26 0 0Z" fill="${bc}"/><path d="M0 0 C40 -46 96 -30 88 4 C82 34 36 26 0 0Z" fill="${bc}"/>
      <path d="M-6 6 L-36 92 L-14 84 L-2 100Z M6 6 L36 92 L14 84 L2 100Z" fill="${shade(bc, 0.08)}"/><rect x="-14" y="-14" width="28" height="28" rx="8" fill="${shade(bc, 0.1)}"/>
      <path d="M-70 -6 C-50 -24 -24 -16 -8 -2" stroke="#fff" stroke-width="5" fill="none" opacity=".35"/></g>`
  }
  return out + sleeves + bod + bow
}
function waistband(color, x0, x1, y0, y1, kind) {
  let s = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${shade(color, kind === 'elastic' ? 0.06 : 0.04)}"/>`
  if (kind === 'elastic')
    for (let x = x0 + 8; x < x1; x += 11)
      s += line(`M${x} ${y0 + 4} q3 ${(y1 - y0) / 2 - 4} 0 ${y1 - y0 - 8}`, shade(color, 0.22), 1.4, 0.55)
  else
    s +=
      stitch(`M${x0} ${y0 + 6} H${x1}`, kind === 'denim' ? '#D9A441' : shade(color, 0.3), 1.4) +
      stitch(`M${x0} ${y1 - 6} H${x1}`, kind === 'denim' ? '#D9A441' : shade(color, 0.3), 1.4)
  return s
}
function drawstring(x, y, c = '#FFFFFF') {
  return `<path d="M${x - 8} ${y} q-14 40 -30 70 M${x + 8} ${y} q16 36 26 74" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="${x - 44}" y="${y + 64}" width="12" height="16" rx="3" fill="${shade(c, 0.15)}"/><rect x="${x + 28}" y="${y + 68}" width="12" height="16" rx="3" fill="${shade(c, 0.15)}"/>
  <circle cx="${x - 10}" cy="${y}" r="5" fill="none" stroke="${shade(c, 0.4)}" stroke-width="2"/><circle cx="${x + 10}" cy="${y}" r="5" fill="none" stroke="${shade(c, 0.4)}" stroke-width="2"/>`
}
function trousers(id, fill, color, kind) {
  const outline =
    kind === 'jogger'
      ? 'M282 150 L518 150 L526 196 L552 760 Q548 830 520 846 L432 846 Q418 820 420 780 L400 360 L380 780 Q382 820 368 846 L280 846 Q252 830 248 760 L274 196Z'
      : kind === 'leggings'
        ? 'M296 160 L504 160 L510 200 L522 840 L436 846 L400 380 L364 846 L278 840 L290 200Z'
        : 'M280 150 L520 150 L526 196 L554 856 L420 866 L400 372 L380 866 L246 856 L274 196Z'
  const sc = shade(color, 0.3)
  let det = ''
  if (kind === 'cargo') {
    det += waistband(color, 274, 526, 150, 196, 'chino')
    for (const x of [300, 360, 440, 500])
      det += `<rect x="${x - 6}" y="146" width="12" height="54" rx="2" fill="${shade(color, 0.08)}" stroke="${shade(color, 0.2)}"/>`
    det += button(400, 173, 8, shade(color, 0.3))
    det += stitch('M400 196 V320 M418 196 V300 Q418 326 400 334', sc, 1.4)
    det +=
      line('M286 206 Q330 230 340 300', shade(color, 0.25), 1.6) +
      line('M514 206 Q470 230 460 300', shade(color, 0.25), 1.6)
    for (const [x, fl] of [
      [262, 1],
      [446, -1],
    ]) {
      det += `<rect x="${x}" y="430" width="96" height="120" rx="6" fill="${shade(color, 0.05)}" stroke="${shade(color, 0.22)}" stroke-width="1.6"/>`
      det += `<rect x="${x - 3}" y="420" width="102" height="34" rx="6" fill="${shade(color, 0.09)}" stroke="${shade(color, 0.24)}" stroke-width="1.6"/>`
      det +=
        stitch(`M${x + 6} ${448} h${88}`, sc, 1.1) +
        `<circle cx="${x + 48}" cy="440" r="6" fill="${shade(color, 0.35)}"/>`
      det += line(`M${x + 48} 470 v70`, shade(color, 0.2), 1.4, 0.5)
      void fl
    }
    det += line('M262 640 Q320 650 386 640 M414 640 Q480 650 540 640', shade(color, 0.2), 1.5, 0.6)
  } else if (kind === 'jogger') {
    det += waistband(color, 274, 526, 150, 200, 'elastic') + drawstring(400, 186)
    det +=
      line('M290 206 Q312 260 340 300', shade(color, 0.28), 1.8) +
      line('M510 206 Q488 260 460 300', shade(color, 0.28), 1.8)
    det += `<rect x="280" y="790" width="90" height="56" rx="6" fill="${shade(color, 0.08)}"/><rect x="430" y="790" width="90" height="56" rx="6" fill="${shade(color, 0.08)}"/>`
    for (let x = 286; x < 368; x += 7) det += line(`M${x} 794 v48`, shade(color, 0.2), 1.2, 0.6)
    for (let x = 436; x < 518; x += 7) det += line(`M${x} 794 v48`, shade(color, 0.2), 1.2, 0.6)
  } else if (kind === 'leggings') {
    det += waistband(color, 290, 510, 160, 200, 'elastic')
    det += stitch('M282 826 L360 830 M440 830 L518 826', sc, 1.3)
  } else {
    det += waistband(color, 274, 526, 150, 198, 'elastic') + drawstring(400, 184, tint(color, 0.55))
    det +=
      line('M286 208 Q318 240 330 320', shade(color, 0.26), 1.6) +
      line('M514 208 Q482 240 470 320', shade(color, 0.26), 1.6)
    det += stitch('M252 836 L384 846 M416 846 L548 836', sc, 1.3)
    det += line('M318 330 L306 840 M482 330 L494 840', '#FFFFFF', 3, 0.25)
  }
  const fold = `<path d="M330 420 q-30 200 -20 400" stroke="${shade(color, 0.35)}" stroke-width="16" fill="none" opacity=".07"/><path d="M470 420 q22 200 12 400" stroke="#fff" stroke-width="20" fill="none" opacity=".1"/>
    <path d="M400 372 L400 380" stroke="${shade(color, 0.4)}" stroke-width="3"/>`
  return piece(id, outline, fill, color, det, {
    fold,
  })
}
function shorts(id, fill, color, kind) {
  const long = kind === 'bermuda'
  const hem = long ? 640 : 480
  const outline =
    kind === 'sport'
      ? `M270 190 L530 190 L540 236 L566 466 Q490 482 414 486 L400 330 L386 486 Q310 482 234 466 L260 236Z`
      : `M268 190 L532 190 L538 236 L${long ? 568 : 562} ${hem} L414 ${hem + 14} L400 340 L386 ${hem + 14} L${long ? 232 : 238} ${hem}Z`
  const denimLike = kind === 'denim' || kind === 'bermuda'
  const sc = denimLike ? '#D9A441' : shade(color, 0.3)
  let det = ''
  if (kind === 'sport') {
    det += waistband(color, 260, 540, 190, 236, 'elastic') + drawstring(400, 222)
    det +=
      line('M246 240 L240 462', '#FFFFFF', 7, 0.9) +
      line('M554 240 L560 462', '#FFFFFF', 7, 0.9) +
      line('M252 470 l10 -34 M548 470 l-10 -34', shade(color, 0.35), 2, 0.7) +
      stitch('M240 452 Q312 466 384 470 M416 470 Q488 466 560 452', shade(color, 0.35), 1.3)
  } else {
    det += waistband(color, 262, 538, 190, 236, denimLike ? 'denim' : 'chino')
    for (const x of [288, 350, 450, 512])
      det += `<rect x="${x - 6}" y="186" width="12" height="54" rx="2" fill="${shade(color, 0.06)}" stroke="${sc}" stroke-width="1"/>`
    det += denimLike ? rivet(400, 213, 10) : button(400, 213, 9, shade(color, 0.35))
    det += stitch('M400 236 V330 M420 236 V318 Q420 340 400 346', sc, 1.6)
    det +=
      `<path d="M276 246 Q326 252 344 312" fill="none" stroke="${shade(color, 0.3)}" stroke-width="2"/>` +
      stitch('M282 256 Q324 262 336 314', sc, 1.3)
    det +=
      `<path d="M524 246 Q474 252 456 312" fill="none" stroke="${shade(color, 0.3)}" stroke-width="2"/>` +
      stitch('M518 256 Q476 262 464 314', sc, 1.3)
    if (denimLike) {
      det +=
        `<rect x="470" y="246" width="34" height="30" fill="none" stroke="${sc}" stroke-width="1.3" stroke-dasharray="5 4"/>` +
        rivet(290, 252, 4) +
        rivet(510, 252, 4)
      det += `<g filter="url(#soft)"><ellipse cx="318" cy="${hem - 110}" rx="38" ry="${long ? 110 : 60}" fill="#FFFFFF" opacity=".2"/><ellipse cx="482" cy="${hem - 110}" rx="38" ry="${long ? 110 : 60}" fill="#FFFFFF" opacity=".2"/></g>`
      for (let i = 0; i < 4; i++)
        det +=
          line(`M${372 - i * 8} ${352 + i * 14} q-26 6 -46 2`, '#FFFFFF', 2.2, 0.28) +
          line(`M${428 + i * 8} ${352 + i * 14} q26 6 46 2`, '#FFFFFF', 2.2, 0.28)
    }
    const cuffY = hem - (long ? 30 : 34)
    det += `<path d="M${long ? 236 : 242} ${cuffY} L386 ${cuffY + 12} L386 ${hem + 14} L${long ? 232 : 238} ${hem}Z M${long ? 564 : 558} ${cuffY} L414 ${cuffY + 12} L414 ${hem + 14} L${long ? 568 : 562} ${hem}Z" fill="${tint(color, denimLike ? 0.22 : 0.06)}"/>`
    det += stitch(
      `M${long ? 238 : 244} ${cuffY + 6} L384 ${cuffY + 18} M416 ${cuffY + 18} L${long ? 562 : 556} ${cuffY + 6}`,
      sc,
      1.3,
    )
  }
  const fold = `<path d="M330 260 q-16 120 -40 ${hem - 260}" stroke="${shade(color, 0.35)}" stroke-width="16" fill="none" opacity=".06"/>`
  return piece(id, outline, fill, color, det, {
    fold,
  })
}
function tulleSkirt(id, color) {
  let s = ''
  const layers = [
    {
      y: 820,
      w: 330,
      op: 0.55,
    },
    {
      y: 770,
      w: 300,
      op: 0.7,
    },
    {
      y: 720,
      w: 270,
      op: 0.82,
    },
  ]
  s += `<g filter="url(#drop)"><path d="M300 230 L500 230 Q640 480 ${400 + 330} 820 Q400 880 ${400 - 330} 820 Q160 480 300 230Z" fill="${tint(color, 0.35)}" opacity=".5"/></g>`
  for (const l of layers) {
    s += `<path d="${scallopSkirt(300, 500, 230, l.w, l.y, 10)}" fill="url(#tulle)" opacity="${l.op}"/>`
    s += `<path d="${scallopSkirt(300, 500, 230, l.w, l.y, 10)}" fill="url(#tullenet)" opacity=".22"/>`
  }
  for (let i = 0; i < 8; i++)
    s += `<path d="M${330 + i * 20} 240 Q${280 + i * 34} 520 ${150 + i * 72} 800" stroke="${i % 2 ? '#fff' : shade(color, 0.3)}" stroke-width="12" fill="none" opacity="${i % 2 ? 0.16 : 0.08}"/>`
  const butterfly = (x, y, k, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">
    <path d="M0 0 C-26 -34 -50 -14 -36 4 C-50 18 -24 34 0 6Z" fill="${shade(color, 0.28)}"/><path d="M0 0 C26 -34 50 -14 36 4 C50 18 24 34 0 6Z" fill="${shade(color, 0.28)}"/>
    <path d="M0 0 C-18 -24 -34 -10 -26 2 C-34 12 -16 22 0 6Z M0 0 C18 -24 34 -10 26 2 C34 12 16 22 0 6Z" fill="${tint(color, 0.55)}"/>
    <circle cx="-20" cy="-6" r="3" fill="#F6C945"/><circle cx="20" cy="-6" r="3" fill="#F6C945"/>
    <rect x="-2.5" y="-14" width="5" height="30" rx="2.5" fill="#5B3A4E"/><path d="M-1 -14 q-6 -12 -12 -14 M1 -14 q6 -12 12 -14" stroke="#5B3A4E" stroke-width="1.6" fill="none"/></g>`
  s +=
    butterfly(300, 470, 0.9, -12) +
    butterfly(486, 560, 1.1, 14) +
    butterfly(380, 690, 0.8, -6) +
    butterfly(560, 740, 0.7, 20) +
    butterfly(228, 700, 0.75, -20)
  // pretina elástica
  s += `<g filter="url(#drop)"><rect x="296" y="170" width="208" height="64" rx="10" fill="${shade(color, 0.05)}"/></g>`
  for (let x = 304; x < 500; x += 10) s += line(`M${x} 176 q3 26 0 52`, shade(color, 0.25), 1.4, 0.6)
  s += `<rect x="296" y="170" width="208" height="64" rx="10" fill="url(#topshade)"/>`
  void id
  return s
}
/* ---------- composición final ---------- */
const FRONT_VIEW = {
  dress: '80 100 640 800',
  'party-dress': '60 120 680 850',
  tshirt: '100 90 600 750',
  blouse: '100 90 600 750',
  shirt: '70 70 660 825',
  pants: '100 120 600 750',
  cargo: '100 120 600 750',
  jogger: '100 120 600 750',
  'denim-shorts': '180 70 440 550',
  bermuda: '160 120 480 600',
  'sport-shorts': '180 60 440 550',
  'skirt-tulle': '40 100 720 900',
  'set-tee-leggings': '80 10 640 800',
  'set-sailor': '70 0 660 825',
  'set-tiedye': '60 0 680 850',
}
const DETAIL_VIEW = {
  dress: '230 120 340 300',
  'party-dress': '220 260 360 330',
  tshirt: '200 150 400 360',
  blouse: '140 150 520 280',
  shirt: '250 120 300 300',
  pants: '250 120 300 260',
  cargo: '230 380 340 300',
  jogger: '240 680 320 200',
  'denim-shorts': '250 170 300 230',
  bermuda: '250 170 300 260',
  'sport-shorts': '250 160 300 240',
  'skirt-tulle': '200 400 400 400',
  'set-tee-leggings': '200 60 400 340',
  'set-sailor': '180 60 440 380',
  'set-tiedye': '160 60 480 420',
}
export function garmentSVG(spec, color, colorName, view = 'front') {
  const { kind, pattern } = spec
  const fill = 'url(#pt)'
  let body = ''
  let defs = patternDefs(pattern, color, colorName, 'pt', view === 'detail' ? 1 : 1)
  switch (kind) {
    case 'tshirt':
      body = tshirt('g1', fill, pattern === 'stripes' ? secondTone(colorName) : color, {
        graphic: spec.graphic === 'adventure' ? adventureGraphic(color) : '',
      })
      break
    case 'blouse':
      body = tshirt('g1', fill, color, {
        sleeve: 'puff',
        collar: 'peterpan',
        placket: true,
        embroidery: true,
      })
      break
    case 'shirt':
      body = shirt('g1', fill, color)
      break
    case 'dress':
      body = dress('g1', fill, color)
      break
    case 'party-dress':
      body = dress('g1', fill, color, true)
      break
    case 'pants':
      body = trousers('g1', fill, color, 'pants')
      break
    case 'cargo':
      body = trousers('g1', fill, color, 'cargo')
      break
    case 'jogger':
      body = trousers('g1', fill, color, 'jogger')
      break
    case 'denim-shorts':
      body = shorts('g1', fill, color, 'denim')
      break
    case 'bermuda':
      body = shorts('g1', fill, color, 'bermuda')
      break
    case 'sport-shorts':
      body = shorts('g1', fill, color, 'sport')
      break
    case 'skirt-tulle':
      body = tulleSkirt('g1', color)
      break
    case 'set-tee-leggings': {
      defs += patternDefs('jersey', shade(color, 0.08), '', 'pt2')
      body = `<g transform="translate(130 300) scale(.68)">${trousers('g2', 'url(#pt2)', shade(color, 0.08), 'leggings')}</g>
              <g transform="translate(150 20) scale(.62)">${tshirt('g1', fill, color)}</g>`
      break
    }
    case 'set-sailor': {
      defs += patternDefs('twill', color, '', 'pt2')
      const navy = color
      body = `<g transform="translate(150 420) scale(.62)">${shorts('g2', 'url(#pt2)', navy, 'chino')}</g>
              <g transform="translate(130 10) scale(.68)">${tshirt('g1', fill, secondTone(colorName), {
                rib: navy,
              })}</g>`
      break
    }
    case 'set-tiedye': {
      body = `<g transform="translate(130 400) scale(.68)">${shorts('g2', fill, '#E9B6D0', 'sport')}</g>
              <g transform="translate(120 10) scale(.7)">${tshirt('g1', fill, '#E9B6D0')}</g>`
      break
    }
  }
  const vb = view === 'detail' ? DETAIL_VIEW[kind] : FRONT_VIEW[kind]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">
<defs>
  ${defs}
  ${patternDefs('satin', color, '', 'satin')}
  <pattern id="tulle" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${tint(color, 0.15)}"/><circle cx="5" cy="5" r="1.2" fill="${tint(color, 0.6)}"/></pattern>
  <pattern id="tullenet" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0 L7 7 M7 0 L0 7" stroke="#fff" stroke-width=".7"/></pattern>
  <linearGradient id="sideshade" x1="0" x2="1"><stop offset="0" stop-color="#2B1A25" stop-opacity=".16"/><stop offset=".22" stop-color="#2B1A25" stop-opacity="0"/><stop offset=".78" stop-color="#2B1A25" stop-opacity="0"/><stop offset="1" stop-color="#2B1A25" stop-opacity=".16"/></linearGradient>
  <linearGradient id="topshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".18"/><stop offset=".3" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#2B1A25" stop-opacity=".08"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3DFA2"/><stop offset=".5" stop-color="#C9A24E"/><stop offset="1" stop-color="#8F6C2A"/></linearGradient>
  <radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#FBF5F8"/><stop offset="1" stop-color="#F1E4EB"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0"/></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="drop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#3B1232" flood-opacity=".16"/></filter>
</defs>
<rect x="-400" y="-400" width="1600" height="1800" fill="url(#bg)"/>
<rect x="-400" y="-400" width="1600" height="1800" filter="url(#grain)" opacity=".05"/>
${body}
</svg>`
}
export const svgUri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s{2,}/g, ' '))
/** Imágenes de una prenda (vista completa y detalle) para un color. */
export function artImages(spec, color, colorName) {
  return [svgUri(garmentSVG(spec, color, colorName, 'front')), svgUri(garmentSVG(spec, color, colorName, 'detail'))]
}
/** Textura cuadrada (512 px) del estampado, para la vista 3D. */
export function fabricTileSVG(pattern, color, colorName, scale = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>${patternDefs(pattern, color, colorName, 'pt', scale)}
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .5 0"/></filter></defs>
  <rect width="512" height="512" fill="url(#pt)"/><rect width="512" height="512" filter="url(#grain)" opacity=".12"/></svg>`
}
/** Periodo base de cada estampado (px) para que la textura 3D se repita sin cortes. */
const PERIOD = {
  solid: 6,
  jersey: 6,
  fleece: 6,
  floral: 130,
  stripes: 40,
  watercolor: 300,
  oxford: 8,
  denim: 10,
  twill: 9,
  linen: 60,
  tiedye: 420,
  satin: 64,
  mesh: 9,
}
/** Textura que se repite perfectamente en 512 px; `zoom` > 1 agranda el estampado. */
export function seamlessTile(pattern, color, colorName, zoom = 1) {
  const p = PERIOD[pattern] * zoom
  const reps = Math.max(1, Math.round(512 / p))
  const scale = 512 / reps / PERIOD[pattern]
  const pat = pattern === 'satin' ? 'jersey' : pattern
  return fabricTileSVG(pat, color, colorName, scale)
}
/** Estampados que van una sola vez sobre la prenda (fondo transparente). */
export function decalSVG(kind, color) {
  if (kind === 'adventure') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="250 220 300 300">${adventureGraphic(color).replace('translate(400 400)', 'translate(400 330)')}</svg>`
  }
  const e = (x, y, k) =>
    flower(x, y, 16 * k, '#E98BAA', '#F6C945', 0.4) +
    leaf(x - 6, y + 16 * k, 120, '#7FB894') +
    leaf(x + 10, y + 15 * k, 40, '#7FB894')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">${e(90, 90, 1.2)}${e(140, 160, 0.8)}${e(60, 180, 0.6)}${e(422, 90, 1.2)}${e(372, 160, 0.8)}${e(452, 180, 0.6)}</svg>`
}
