import { useRef, useState, useEffect } from 'react'
import { shade, secondTone, tint, seamlessTile, decalSVG } from '../art.js'
/* ---------- vectores ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mulv = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const lerp = (a, b, t) => a + (b - a) * t
const TAU = Math.PI * 2
/** Superficie paramétrica. u da la vuelta, v recorre el largo. */
function surface(f, mat, nu, nv, outward) {
  const pos = [],
    nor = [],
    uv = [],
    idx = []
  const e = 1e-3
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv
      const p = f(u, v)
      const uu = Math.min(Math.max(u, e), 1 - e),
        vv = Math.min(Math.max(v, e), 1 - e)
      let n = norm(cross(sub(f(uu + e, vv), f(uu - e, vv)), sub(f(uu, vv + e), f(uu, vv - e))))
      if (outward && dot(n, outward(p, u, v)) < 0) n = mulv(n, -1)
      pos.push(...p)
      nor.push(...n)
      uv.push(u, v)
    }
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + nu + 1
      idx.push(a, b, a + 1, a + 1, b, b + 1)
    }
  return {
    pos,
    nor,
    uv,
    idx,
    mat,
  }
}
/** Curva suave r(y) por puntos (Catmull-Rom). */
function curve(points) {
  return (y) => {
    if (y <= points[0][0]) return points[0][1]
    for (let i = 1; i < points.length; i++) {
      const [y1, r1] = points[i]
      const [y0, r0] = points[i - 1]
      if (y <= y1) {
        const t = (y - y0) / (y1 - y0)
        const rp = points[i - 2] ? points[i - 2][1] : r0 - (r1 - r0)
        const rn = points[i + 1] ? points[i + 1][1] : r1 + (r1 - r0)
        const m0 = (r1 - rp) / 2,
          m1 = (rn - r0) / 2,
          t2 = t * t,
          t3 = t2 * t
        return (2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * r1 + (t3 - t2) * m1
      }
    }
    return points[points.length - 1][1]
  }
}
/** Sólido de revolución vertical entre y0 (abajo) e y1 (arriba). */
function lathe(r, y0, y1, mat, o = {}) {
  const { cx = 0, cz = 0, rz = 0.76, nu = 56, nv = 40, mod, yEnd, a0 = 0, a1 = TAU } = o
  return surface(
    (u, v) => {
      const a = lerp(a0, a1, u)
      const yb = yEnd ? yEnd(a) : y0
      const y = lerp(yb, y1, v)
      const rr = r(y) * (mod ? mod(a, y, v) : 1)
      return [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr * rz]
    },
    mat,
    nu,
    nv,
    (p) => [p[0] - cx, 0, p[2] - cz],
  )
}
function ellipsoid(c, rx, ry, rz, mat, n = 22, rot) {
  return surface(
    (u, v) => {
      const a = u * TAU,
        b = v * Math.PI
      let p = [Math.cos(a) * Math.sin(b) * rx, Math.cos(b) * ry, Math.sin(a) * Math.sin(b) * rz]
      if (rot) p = rot(p)
      return add(c, p)
    },
    mat,
    n,
    Math.max(8, Math.round(n * 0.7)),
    (p) => sub(p, c),
  )
}
/** Tubo a lo largo de una curva (brazos, mangas, cordones). */
function tube(path, radius, mat, t0 = 0, t1 = 1, nu = 22, nv = 24, flat = 1) {
  return surface(
    (u, v) => {
      const t = lerp(t0, t1, v)
      const p = path(t)
      const d = norm(sub(path(Math.min(t + 0.01, 1)), path(Math.max(t - 0.01, 0))))
      const n1 = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]))
      const n2 = cross(d, n1)
      const a = u * TAU,
        r = radius(t)
      return add(p, add(mulv(n1, Math.cos(a) * r), mulv(n2, Math.sin(a) * r * flat)))
    },
    mat,
    nu,
    nv,
    (p, _u, v) => sub(p, path(lerp(t0, t1, v))),
  )
}
const bezier = (a, b, c) => (t) => add(add(mulv(a, (1 - t) * (1 - t)), mulv(b, 2 * (1 - t) * t)), mulv(c, t * t))
const rotZ = (ang) => (p) => [
  p[0] * Math.cos(ang) - p[1] * Math.sin(ang),
  p[0] * Math.sin(ang) + p[1] * Math.cos(ang),
  p[2],
]
const rotX = (ang) => (p) => [
  p[0],
  p[1] * Math.cos(ang) - p[2] * Math.sin(ang),
  p[1] * Math.sin(ang) + p[2] * Math.cos(ang),
]
const rotY = (ang) => (p) => [
  p[0] * Math.cos(ang) + p[2] * Math.sin(ang),
  p[1],
  -p[0] * Math.sin(ang) + p[2] * Math.cos(ang),
]
/* ---------- cuerpo ---------- */
const TORSO = curve([
  [0.44, 0.104],
  [0.48, 0.118],
  [0.53, 0.123],
  [0.6, 0.11],
  [0.66, 0.112],
  [0.72, 0.122],
  [0.765, 0.13],
  [0.79, 0.118],
  [0.812, 0.085],
  [0.83, 0.045],
])
const LEG = curve([
  [0.03, 0.031],
  [0.08, 0.034],
  [0.17, 0.042],
  [0.25, 0.039],
  [0.31, 0.045],
  [0.4, 0.056],
  [0.48, 0.064],
  [0.52, 0.066],
])
const RZ = 0.74
const LX = 0.058
const armPath = (side) => bezier([side * 0.128, 0.77, -0.005], [side * 0.178, 0.62, 0.0], [side * 0.186, 0.47, 0.04])
const armR = (t) => lerp(0.035, 0.026, t) + 0.004 * Math.sin(t * Math.PI)
/** Punto sobre el torso (con holgura) en el ángulo a. */
const onTorso = (a, y, extra) => {
  const r = TORSO(y) + extra
  return [Math.cos(a) * r, y, Math.sin(a) * r * RZ]
}
const FRONT = Math.PI / 2
/** Parche que sigue la superficie del torso (bolsillos, tapetas, estampados, cuellos). */
function torsoPatch(aC, halfA, yTop, yBot, extra, mat, nu = 12, nv = 12) {
  return surface(
    (u, v) => {
      const y = lerp(yTop, yBot, v)
      const a = aC + lerp(-halfA(v), halfA(v), u)
      return onTorso(a, y, extra)
    },
    mat,
    nu,
    nv,
    (p) => [p[0], 0, p[2]],
  )
}
/** Parche sobre una pierna de pantalón. */
function legPatch(cx, rFn, aC, halfA, yTop, yBot, extra, mat) {
  return surface(
    (u, v) => {
      const y = lerp(yTop, yBot, v)
      const a = aC + lerp(-halfA, halfA, u)
      const r = rFn(y) + extra
      return [cx + Math.cos(a) * r, y, Math.sin(a) * r * 0.95]
    },
    mat,
    10,
    10,
    (p) => [p[0] - cx, 0, p[2]],
  )
}
function buildBody(girl) {
  const P = []
  for (const s of [-1, 1])
    P.push(
      lathe(LEG, 0.03, 0.52, 'skin', {
        cx: s * LX,
        rz: 0.94,
        nu: 28,
        nv: 26,
      }),
    )
  P.push(
    lathe(TORSO, 0.44, 0.83, 'skin', {
      rz: RZ,
    }),
  )
  P.push(
    lathe((y) => 0.037 - (y - 0.82) * 0.05, 0.81, 0.885, 'skin', {
      rz: 0.92,
      nu: 22,
      nv: 6,
    }),
  )
  // cabeza: ligeramente más ancha arriba, mentón suave
  const hc = [0, 0.962, 0]
  P.push(
    surface(
      (u, v) => {
        const a = u * TAU,
          b = v * Math.PI
        const jaw = 1 - 0.1 * Math.max(0, Math.cos(b - Math.PI)) ** 3
        return [
          Math.cos(a) * Math.sin(b) * 0.112 * jaw,
          hc[1] + Math.cos(b) * 0.122,
          Math.sin(a) * Math.sin(b) * 0.108 * jaw,
        ]
      },
      'skin',
      40,
      30,
      (p) => sub(p, hc),
    ),
  )
  for (const s of [-1, 1]) P.push(ellipsoid([s * 0.109, 0.955, -0.005], 0.014, 0.024, 0.017, 'skin', 12))
  P.push(ellipsoid([0, 0.938, 0.108], 0.012, 0.01, 0.01, 'skin', 10))
  // ojos con brillo, mejillas y boca
  for (const s of [-1, 1]) {
    P.push(ellipsoid([s * 0.037, 0.957, 0.1], 0.012, 0.016, 0.008, 'eyes', 12))
    P.push(ellipsoid([s * 0.037 + 0.004, 0.962, 0.106], 0.0035, 0.0035, 0.002, 'eyeShine', 6))
    P.push(ellipsoid([s * 0.06, 0.928, 0.09], 0.017, 0.01, 0.006, 'cheek', 10))
  }
  P.push(
    tube(bezier([-0.016, 0.914, 0.104], [0, 0.906, 0.108], [0.016, 0.914, 0.104]), () => 0.0028, 'mouth', 0, 1, 8, 8),
  )
  // brazos y manos
  for (const s of [-1, 1]) {
    P.push(tube(armPath(s), armR, 'skin', 0, 1, 22, 26))
    const w = armPath(s)(1)
    P.push(ellipsoid(add(w, [s * 0.004, -0.032, 0.006]), 0.024, 0.036, 0.016, 'skin', 14, rotZ(s * 0.12)))
    P.push(ellipsoid(add(w, [-s * 0.012, -0.022, 0.016]), 0.008, 0.018, 0.008, 'skin', 8, rotZ(-s * 0.5)))
  }
  // tenis: capellada, suela y cordones
  for (const s of [-1, 1]) {
    const c = [s * LX, 0.034, 0.018]
    P.push(ellipsoid(c, 0.044, 0.034, 0.072, 'shoe', 20))
    P.push(ellipsoid([c[0], 0.012, c[2]], 0.048, 0.013, 0.078, 'sole', 18))
    for (let k = 0; k < 3; k++)
      P.push(
        tube(
          (t) => [c[0] - 0.016 + t * 0.032, 0.058 - k * 0.006, c[2] + 0.022 + k * 0.012],
          () => 0.0026,
          'white',
          0,
          1,
          6,
          4,
        ),
      )
  }
  // pelo
  const hairCap = surface(
    (u, v) => {
      const a = u * TAU
      const front = Math.max(Math.sin(a), 0)
      const limit = Math.PI * (0.66 - 0.32 * Math.pow(front, 1.4))
      const b = v * limit
      const fringe = front > 0.3 ? 0.006 * Math.sin(a * 22) * (v > 0.8 ? 1 : 0) : 0
      const vol = girl ? 1.06 : 1.04
      const r = 1 + fringe + (girl ? 0 : 0.012 * Math.sin(a * 9) * Math.sin(b * 4))
      return [
        Math.cos(a) * Math.sin(b) * 0.121 * vol * r,
        hc[1] + 0.006 + Math.cos(b) * 0.13 * r,
        Math.sin(a) * Math.sin(b) * 0.118 * vol * r,
      ]
    },
    'hair',
    64,
    22,
    (p) => sub(p, hc),
  )
  P.push(hairCap)
  P.push(ellipsoid([0, 0.94, -0.05], 0.112, 0.105, 0.078, 'hair', 22))
  if (girl) {
    for (const s of [-1, 1]) {
      P.push(ellipsoid([s * 0.128, 0.955, -0.035], 0.022, 0.022, 0.022, 'hairTie', 12))
      P.push(
        tube(
          bezier([s * 0.135, 0.95, -0.035], [s * 0.19, 0.9, -0.05], [s * 0.165, 0.8, -0.055]),
          (t) => 0.032 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) + 0.006,
          'hair',
          0,
          1,
          16,
          18,
        ),
      )
    }
  }
  return P
}
function buildGarment(kind, girl) {
  const P = []
  const shell =
    (extra, flare = 0) =>
    (y) =>
      TORSO(Math.max(y, 0.5)) + extra + flare * Math.max(0, 0.6 - y) * 0.6
  const tee = (mat, trim, o = {}) => {
    var _a, _b
    const hem = o.tucked ? 0.585 : (_a = o.hem) !== null && _a !== void 0 ? _a : 0.47,
      loose = o.tucked ? 0.01 : (_b = o.loose) !== null && _b !== void 0 ? _b : 0.016
    const waistEase = o.tucked ? 0 : 0.016 * Math.min(1, Math.max(0, 0.7 - 0.0))
    const r = (y) =>
      TORSO(Math.max(y, 0.48)) +
      loose +
      (o.tucked ? 0 : waistEase * Math.min(1, Math.max(0, (0.7 - y) / 0.12))) +
      Math.max(0, 0.58 - y) * 0.12
    P.push(
      lathe(r, hem, 0.816, mat, {
        rz: RZ,
        mod: (a, y) => 1 + 0.012 * Math.sin(a * 7 + y * 30) * Math.max(0, 0.62 - y) * 6,
      }),
    )
    // dobladillo
    P.push(
      lathe((y) => r(y) + 0.002, hem, hem + 0.014, trim, {
        rz: RZ,
        nv: 2,
      }),
    )
    for (const s of [-1, 1]) {
      const path = armPath(s)
      if (o.sleeve === 'long') {
        P.push(tube(path, (t) => armR(t) + 0.016 + 0.004 * Math.sin(t * 9) * t, mat, 0, 0.9, 24, 30))
        P.push(tube(path, (t) => armR(t) + 0.02, trim, 0.86, 0.96, 24, 4))
        const cp = path(0.93)
        P.push(ellipsoid(add(cp, [s * -0.004, 0, 0.026]), 0.006, 0.006, 0.003, 'button', 8))
      } else if (o.sleeve === 'puff') {
        P.push(
          tube(
            path,
            (t) => armR(t) + 0.018 + 0.03 * Math.sin(Math.min(1, t / 0.32) * Math.PI) ** 0.8,
            mat,
            0,
            0.34,
            28,
            18,
          ),
        )
        P.push(tube(path, (t) => armR(t) + 0.012, trim, 0.32, 0.37, 24, 3))
      } else {
        P.push(tube(path, (t) => armR(t) + 0.02 + 0.006 * t, mat, 0, 0.4, 24, 14))
        P.push(tube(path, (t) => armR(t) + 0.024, trim, 0.37, 0.41, 24, 3))
      }
    }
    if (o.collar === 'shirt') {
      // pie de cuello y alas en punta
      P.push(
        lathe((y) => 0.05 - (y - 0.81) * 0.15, 0.808, 0.84, mat, {
          rz: 0.9,
          nu: 40,
          nv: 4,
        }),
      )
      for (const s of [-1, 1]) {
        P.push(torsoPatch(FRONT + s * 0.42, (v) => lerp(0.36, 0.06, v), 0.82, 0.755, 0.024, mat, 10, 8))
      }
      // tapeta y botones
      P.push(torsoPatch(FRONT, () => 0.07, 0.8, hem + 0.02, loose + 0.003, trim, 4, 30))
      for (let y = 0.77; y > hem + 0.04; y -= 0.055)
        P.push(ellipsoid(onTorso(FRONT, y, loose + 0.008), 0.0075, 0.0075, 0.003, 'button', 10))
      // bolsillo de pecho
      P.push(torsoPatch(FRONT - 0.55, (v) => 0.2 - v * 0.03, 0.73, 0.665, loose + 0.004, trim, 8, 8))
    } else if (o.collar === 'peterpan') {
      for (const s of [-1, 1])
        P.push(
          torsoPatch(
            FRONT + s * 0.5,
            (v) => lerp(0.5, 0.42, v) * Math.sqrt(Math.max(0.05, 1 - v * v)),
            0.818,
            0.765,
            loose + 0.008,
            'white',
            12,
            8,
          ),
        )
      P.push(torsoPatch(FRONT, () => 0.05, 0.8, 0.66, loose + 0.003, trim, 4, 12))
      for (const y of [0.775, 0.735, 0.695])
        P.push(ellipsoid(onTorso(FRONT, y, loose + 0.009), 0.0065, 0.0065, 0.003, 'white', 8))
    } else {
      P.push(
        lathe((y) => 0.046 + (0.83 - y) * 0.6, 0.806, 0.826, trim, {
          rz: 0.88,
          nu: 40,
          nv: 3,
        }),
      )
    }
  }
  const pantsLegs = (mat, trim, o = {}) => {
    var _a, _b
    const hem = (_a = o.hem) !== null && _a !== void 0 ? _a : 0.07,
      extra = o.leggings ? 0.006 : (_b = o.wide) !== null && _b !== void 0 ? _b : 0.02
    const legR = (y) =>
      o.jogger
        ? LEG(y) + extra + 0.006 + Math.max(0, y - 0.15) * 0.02
        : o.leggings
          ? LEG(y) + extra
          : Math.max(LEG(y) + extra, 0.05 + y * 0.03)
    for (const s of [-1, 1]) {
      P.push(
        lathe(legR, hem, 0.53, mat, {
          cx: s * LX * 1.04,
          rz: 0.95,
          nu: 36,
          nv: 40,
          mod: (a, y) => (o.leggings ? 1 : 1 + 0.018 * Math.sin(a * 5 + y * 40) * Math.max(0, 0.45 - y)),
        }),
      )
      if (o.jogger)
        P.push(
          lathe((y) => LEG(y) + 0.012, hem - 0.03, hem + 0.012, trim, {
            cx: s * LX * 1.04,
            rz: 0.95,
            nu: 36,
            nv: 4,
            mod: (a) => 1 + 0.04 * Math.sin(a * 40),
          }),
        )
      else if (o.cuff)
        P.push(
          lathe((y) => legR(hem + 0.03) + 0.006, hem - 0.004, hem + 0.03, trim, {
            cx: s * LX * 1.04,
            rz: 0.95,
            nu: 36,
            nv: 3,
          }),
        )
      else if (!o.leggings)
        P.push(
          lathe((y) => legR(y) + 0.002, hem, hem + 0.01, trim, {
            cx: s * LX * 1.04,
            rz: 0.95,
            nu: 36,
            nv: 2,
          }),
        )
    }
    P.push(
      lathe((y) => TORSO(y) + 0.018 + (0.55 - y) * 0.05, 0.43, 0.6, mat, {
        rz: RZ,
      }),
    )
    return legR
  }
  const waist = (mat, kind, drawCord, hidden = false) => {
    if (hidden) {
      P.push(
        lathe((y) => TORSO(y) + 0.02, 0.5, 0.58, mat, {
          rz: RZ,
          nv: 6,
        }),
      )
      return
    }
    const r = (y) => TORSO(y) + 0.022
    P.push(
      lathe(r, 0.57, 0.61, mat, {
        rz: RZ,
        nv: 6,
        mod: kind === 'elastic' ? (a) => 1 + 0.02 * Math.sin(a * 70) : undefined,
      }),
    )
    if (kind !== 'elastic') {
      for (const a of [FRONT - 0.5, FRONT + 0.5, FRONT - 1.3, FRONT + 1.3, -FRONT])
        P.push(torsoPatch(a, () => 0.035, 0.617, 0.565, 0.026, mat, 3, 4))
      P.push(ellipsoid(onTorso(FRONT, 0.59, 0.03), 0.011, 0.011, 0.005, kind === 'denim' ? 'metal' : 'button', 12))
      P.push(torsoPatch(FRONT - 0.06, () => 0.05, 0.565, 0.47, 0.022, mat, 3, 8))
    }
    if (drawCord) {
      for (const s of [-1, 1]) {
        const start = onTorso(FRONT + s * 0.06, 0.585, 0.03)
        P.push(
          tube(
            bezier(start, add(start, [s * 0.008, -0.04, 0.012]), add(start, [s * 0.016, -0.09, 0.006])),
            () => 0.0038,
            drawCord,
            0,
            1,
            8,
            10,
          ),
        )
        P.push(ellipsoid(add(start, [s * 0.016, -0.097, 0.006]), 0.0055, 0.011, 0.0055, 'metal', 8))
      }
    }
  }
  const skirtLayer = (mat, top, hem, flare, folds, amp, scallop = 0) =>
    lathe(
      (y) => {
        const t = (top - y) / (top - hem)
        return TORSO(Math.max(top, 0.5)) + 0.02 + flare * Math.pow(Math.max(t, 0), 1.25)
      },
      hem,
      top,
      mat,
      {
        rz: 0.8,
        nu: 96,
        nv: 40,
        mod: (a, y) => {
          const t = Math.max(0, (top - y) / (top - hem))
          return 1 + amp * t * Math.sin(a * folds + Math.sin(a * 3) * 0.6)
        },
        yEnd: scallop ? (a) => hem + scallop * Math.abs(Math.sin(a * 11)) : undefined,
      },
    )
  const bow = (c, k, mat, facing = 1) => {
    for (const s of [-1, 1]) {
      P.push(
        ellipsoid(add(c, [s * 0.034 * k, 0.004 * k, 0]), 0.036 * k, 0.022 * k, 0.012 * k, mat, 16, (p) =>
          rotZ(s * 0.25)(rotY(facing < 0 ? Math.PI : 0)(p)),
        ),
      )
      P.push(
        tube(
          bezier(
            c,
            add(c, [s * 0.02 * k, -0.05 * k, 0.012 * facing * k]),
            add(c, [s * 0.034 * k, -0.11 * k, 0.006 * facing * k]),
          ),
          (t) => 0.011 * k * (1 - t * 0.3),
          mat,
          0,
          1,
          10,
          12,
          0.35,
        ),
      )
    }
    P.push(ellipsoid(c, 0.013 * k, 0.014 * k, 0.011 * k, mat, 10))
  }
  const butterfly = (a, y, extra, k) => {
    const c = onTorso(a, y, extra)
    const n = norm([c[0], 0, c[2]])
    const side = norm(cross([0, 1, 0], n))
    for (const s of [-1, 1]) {
      P.push(
        ellipsoid(
          add(add(c, mulv(side, s * 0.013 * k)), [0, 0.006 * k, 0]),
          0.013 * k,
          0.011 * k,
          0.002,
          'trimBottom',
          10,
          (p) => rotY(Math.atan2(n[0], n[2]))(p),
        ),
      )
      P.push(
        ellipsoid(
          add(add(c, mulv(side, s * 0.01 * k)), [0, -0.008 * k, 0]),
          0.009 * k,
          0.008 * k,
          0.002,
          'hairTie',
          10,
          (p) => rotY(Math.atan2(n[0], n[2]))(p),
        ),
      )
    }
    P.push(ellipsoid(add(c, mulv(n, 0.002)), 0.0025 * k, 0.014 * k, 0.0025, 'hair', 6))
  }
  switch (kind) {
    case 'dress': {
      tee('top', 'trim', {
        hem: 0.58,
        sleeve: 'short',
        loose: 0.012,
      })
      P.push(skirtLayer('top', 0.6, 0.27, 0.15, 13, 0.05))
      P.push(
        lathe((y) => TORSO(y) + 0.02, 0.585, 0.615, 'trim', {
          rz: RZ,
          nv: 3,
        }),
      )
      // bordado del escote
      for (let i = -5; i <= 5; i++)
        P.push(
          ellipsoid(
            onTorso(FRONT + i * 0.09, 0.798 - Math.abs(i) * 0.002 - (5 - Math.abs(i)) * 0.0035, 0.02),
            0.0065,
            0.0065,
            0.003,
            i % 2 ? 'white' : 'hairTie',
            8,
          ),
        )
      bow(onTorso(-FRONT, 0.6, 0.03), 1, 'trim', -1)
      break
    }
    case 'party-dress': {
      // cuerpo satinado ajustado
      P.push(
        lathe((y) => TORSO(y) + 0.011, 0.58, 0.79, 'satin', {
          rz: RZ,
        }),
      )
      for (const s of [-1, 1])
        P.push(ellipsoid(add(armPath(s)(0.06), [s * 0.008, 0.004, 0]), 0.05, 0.04, 0.045, 'tulle', 18))
      P.push(skirtLayer('satin', 0.6, 0.33, 0.12, 9, 0.03))
      P.push(skirtLayer('tulle', 0.6, 0.29, 0.2, 15, 0.06, 0.014))
      P.push(skirtLayer('tulle', 0.6, 0.26, 0.26, 11, 0.08, 0.016))
      P.push(
        lathe((y) => TORSO(y) + 0.02, 0.58, 0.62, 'trim', {
          rz: RZ,
          nv: 3,
        }),
      )
      bow(onTorso(FRONT, 0.6, 0.03), 1.25, 'trim')
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          y = 0.32 + ((i * 37) % 26) / 100
        const t = (0.6 - y) / 0.34
        const r = (TORSO(0.6) + 0.02 + 0.26 * Math.pow(t, 1.25)) * 1.01
        P.push(ellipsoid([Math.cos(a) * r, y, Math.sin(a) * r * 0.8], 0.0035, 0.0035, 0.0035, 'eyeShine', 6))
      }
      break
    }
    case 'skirt-tulle': {
      tee('top', 'trim', {
        tucked: true,
      })
      waist('bottom', 'elastic')
      P.push(skirtLayer('bottom', 0.585, 0.37, 0.1, 10, 0.03))
      P.push(skirtLayer('tulle', 0.585, 0.33, 0.17, 14, 0.06, 0.012))
      P.push(skirtLayer('tulle', 0.585, 0.31, 0.21, 11, 0.07, 0.014))
      for (const [a, y] of [
        [FRONT - 0.5, 0.48],
        [FRONT + 0.35, 0.42],
        [FRONT - 0.1, 0.38],
        [FRONT + 0.9, 0.5],
        [-0.4, 0.44],
      ]) {
        const t = (0.585 - y) / 0.275
        butterfly(a, y, 0.03 + 0.21 * Math.pow(t, 1.25) * 0.86 + 0.008, 1)
      }
      break
    }
    case 'tshirt':
      tee('top', 'trim')
      girl
        ? (pantsLegs('bottom', 'trimBottom', {
            hem: 0.37,
            cuff: true,
          }),
          waist('bottom', 'denim', undefined, true))
        : (pantsLegs('bottom', 'trimBottom', {
            hem: 0.07,
          }),
          waist('bottom', 'denim', undefined, true))
      break
    case 'blouse':
      tee('top', 'trim', {
        sleeve: 'puff',
        collar: 'peterpan',
        hem: 0.5,
      })
      pantsLegs('bottom', 'trimBottom', {
        hem: 0.07,
      })
      waist('bottom', 'denim', undefined, true)
      break
    case 'shirt':
      tee('top', 'trim', {
        sleeve: 'long',
        collar: 'shirt',
        hem: 0.45,
        loose: 0.018,
      })
      pantsLegs('bottom', 'trimBottom', {
        hem: 0.07,
      })
      waist('bottom', 'chino', undefined, true)
      break
    case 'pants': {
      tee('bottom', 'trimBottom', {
        tucked: true,
      })
      pantsLegs('top', 'trim', {
        hem: 0.07,
        wide: 0.026,
      })
      waist('top', 'elastic', 'white')
      break
    }
    case 'cargo': {
      tee('bottom', 'trimBottom', {
        tucked: true,
      })
      const lr = pantsLegs('top', 'trim', {
        hem: 0.07,
        wide: 0.024,
      })
      waist('top', 'chino')
      for (const s of [-1, 1]) {
        const cx = s * LX * 1.04,
          a = s > 0 ? 0.15 : Math.PI - 0.15
        P.push(legPatch(cx, lr, a, 0.5, 0.4, 0.3, 0.006, 'top'))
        P.push(legPatch(cx, lr, a, 0.54, 0.415, 0.388, 0.011, 'trim'))
        const r = lr(0.4) + 0.016
        P.push(ellipsoid([cx + Math.cos(a) * r, 0.401, Math.sin(a) * r * 0.95], 0.005, 0.005, 0.005, 'button', 8))
        P.push(
          lathe((y) => lr(y) + 0.003, 0.24, 0.247, 'trim', {
            cx,
            rz: 0.95,
            nu: 36,
            nv: 1,
          }),
        )
      }
      break
    }
    case 'jogger':
      tee('bottom', 'trimBottom', {
        tucked: true,
      })
      pantsLegs('top', 'trim', {
        hem: 0.09,
        jogger: true,
      })
      waist('trim', 'elastic', 'white')
      break
    case 'denim-shorts':
    case 'bermuda': {
      tee('bottom', 'trimBottom', {
        tucked: true,
      })
      pantsLegs('top', 'trim', {
        hem: kind === 'bermuda' ? 0.28 : 0.37,
        cuff: true,
        wide: 0.022,
      })
      waist('top', 'denim')
      for (const s of [-1, 1])
        P.push(ellipsoid(onTorso(FRONT + s * 0.75, 0.555, 0.026), 0.004, 0.004, 0.003, 'metal', 6))
      break
    }
    case 'sport-shorts': {
      tee('bottom', 'trimBottom', {
        tucked: true,
      })
      const lr = pantsLegs('top', 'trim', {
        hem: 0.37,
        wide: 0.026,
      })
      waist('top', 'elastic', 'white')
      for (const s of [-1, 1])
        P.push(legPatch(s * LX * 1.04, lr, s > 0 ? 0 : Math.PI, 0.09, 0.53, 0.375, 0.003, 'white'))
      break
    }
    case 'set-tee-leggings':
      tee('top', 'trim')
      pantsLegs('bottom', 'trimBottom', {
        hem: 0.07,
        leggings: true,
      })
      waist('bottom', 'elastic', undefined, true)
      break
    case 'set-sailor':
      tee('top', 'trim')
      pantsLegs('bottom', 'trimBottom', {
        hem: 0.3,
        cuff: true,
        wide: 0.024,
      })
      waist('bottom', 'chino', undefined, true)
      break
    case 'set-tiedye':
      tee('top', 'trim')
      pantsLegs('bottom', 'trimBottom', {
        hem: 0.37,
        wide: 0.024,
      })
      waist('bottom', 'elastic', undefined, true)
      break
  }
  return P
}
const NEUTRAL_DENIM = '#7F99BF'
const NEUTRAL_TEE = '#F6F3F5'
function lookFor(spec, color, name) {
  const k = spec.kind
  const solid = (c, p = 'jersey') => ({
    pattern: p,
    color: c,
    name: '',
  })
  const main = {
    pattern: spec.pattern === 'satin' ? 'jersey' : spec.pattern,
    color,
    name,
  }
  const isTop = ['tshirt', 'blouse', 'shirt', 'dress', 'party-dress'].includes(k)
  const isBottom = ['pants', 'cargo', 'jogger', 'denim-shorts', 'bermuda', 'sport-shorts', 'skirt-tulle'].includes(k)
  if (k === 'set-tee-leggings')
    return {
      top: main,
      bottom: solid(shade(color, 0.1)),
      trim: shade(color, 0.12),
      trimBottom: shade(color, 0.2),
    }
  if (k === 'set-sailor')
    return {
      top: main,
      bottom: {
        pattern: 'twill',
        color,
        name: '',
      },
      trim: color,
      trimBottom: shade(color, 0.12),
    }
  if (k === 'set-tiedye')
    return {
      top: {
        ...main,
        zoom: 0.55,
      },
      bottom: {
        ...main,
        zoom: 0.55,
      },
      trim: '#E9B6D0',
      trimBottom: '#E9B6D0',
    }
  if (k === 'skirt-tulle')
    return {
      top: solid(NEUTRAL_TEE),
      bottom: solid(color),
      trim: '#E9E1E6',
      trimBottom: shade(color, 0.35),
      tulle: color,
    }
  if (isTop)
    return {
      top: {
        ...main,
        zoom:
          spec.pattern === 'floral' ? 0.6 : spec.pattern === 'watercolor' ? 0.5 : spec.pattern === 'stripes' ? 0.7 : 1,
      },
      bottom: {
        pattern: 'denim',
        color: NEUTRAL_DENIM,
        name: '',
      },
      trim: spec.pattern === 'stripes' ? secondTone(name) : shade(color, k === 'shirt' ? 0.04 : 0.1),
      trimBottom: tint(NEUTRAL_DENIM, 0.15),
      decal: spec.graphic === 'adventure' ? 'adventure' : k === 'blouse' ? 'embroidery' : undefined,
    }
  if (isBottom)
    return {
      top: main,
      bottom: solid(NEUTRAL_TEE),
      trim: shade(color, spec.pattern === 'denim' ? -0.0 : 0.1),
      trimBottom: '#E9E1E6',
    }
  return {
    top: main,
    bottom: solid(NEUTRAL_TEE),
    trim: shade(color, 0.1),
    trimBottom: '#E9E1E6',
  }
}
/** Prendas sin ilustración (subidas con fotos): se deduce la forma de la categoría. */
export function specFor(p) {
  if (p.art) return p.art
  const c = p.category.toLowerCase(),
    n = p.name.toLowerCase()
  const kind = c.includes('vestido')
    ? n.includes('fiesta')
      ? 'party-dress'
      : 'dress'
    : c.includes('falda')
      ? 'skirt-tulle'
      : c.includes('blusa')
        ? 'blouse'
        : c.includes('camisa')
          ? 'shirt'
          : c.includes('pantal')
            ? n.includes('jogger')
              ? 'jogger'
              : n.includes('cargo')
                ? 'cargo'
                : 'pants'
            : c.includes('short')
              ? n.includes('bermuda')
                ? 'bermuda'
                : n.includes('jean')
                  ? 'denim-shorts'
                  : 'sport-shorts'
              : c.includes('conjunto')
                ? 'set-tee-leggings'
                : 'tshirt'
  return {
    kind,
    pattern: n.includes('raya') ? 'stripes' : n.includes('flor') ? 'floral' : 'jersey',
  }
}
const KIND_LABEL = {
  dress: 'vestido',
  'party-dress': 'vestido de fiesta',
  tshirt: 'camiseta',
  blouse: 'blusa',
  shirt: 'camisa',
  pants: 'pantalón',
  cargo: 'pantalón cargo',
  jogger: 'jogger',
  'denim-shorts': 'short de jean',
  bermuda: 'bermuda',
  'sport-shorts': 'short deportivo',
  'skirt-tulle': 'falda de tul',
  'set-tee-leggings': 'conjunto',
  'set-sailor': 'conjunto marinero',
  'set-tiedye': 'conjunto tie-dye',
}
/* ---------- matrices ---------- */
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2),
    nf = 1 / (near - far)
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]
}
function mul(a, b) {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}
const mRotY = (t) => [Math.cos(t), 0, -Math.sin(t), 0, 0, 1, 0, 0, Math.sin(t), 0, Math.cos(t), 0, 0, 0, 0, 1]
const mRotX = (t) => [1, 0, 0, 0, 0, Math.cos(t), Math.sin(t), 0, 0, -Math.sin(t), Math.cos(t), 0, 0, 0, 0, 1]
const mTrans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
/** Estatura (cm) que representa el maniquí a escala 1. */
export const BASE_CM = 110
const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUV;
uniform mat4 uProj, uView, uModel;
uniform float uH, uW, uGH, uAnchor, uGarment, uHead, uEye, uBlink, uBreath;
uniform vec2 uLook;
varying vec3 vNor, vPos, vObjNor, vWorld; varying vec2 vUV;
vec3 rotYp(vec3 p, float a) { return vec3(p.x * cos(a) + p.z * sin(a), p.y, -p.x * sin(a) + p.z * cos(a)); }
vec3 rotXp(vec3 p, float a) { return vec3(p.x, p.y * cos(a) - p.z * sin(a), p.y * sin(a) + p.z * cos(a)); }
void main() {
  vec3 p = aPos; vec3 n = aNor;
  // parpadeo
  if (uEye > 0.5) p.y = 0.957 + (p.y - 0.957) * uBlink;
  // la cabeza sigue al cursor
  if (uHead > 0.5) {
    vec3 pivot = vec3(0.0, 0.84, 0.0);
    p = rotXp(rotYp(p - pivot, uLook.x), uLook.y) + pivot;
    n = rotXp(rotYp(n, uLook.x), uLook.y);
  }
  // respiración suave en el pecho
  float chest = smoothstep(0.6, 0.72, p.y) * (1.0 - smoothstep(0.78, 0.84, p.y));
  p.xz *= 1.0 + uBreath * chest;
  // contextura: la cabeza cambia menos que el cuerpo
  float f = mix(uW, 1.0 + (uW - 1.0) * 0.25, step(0.84, aPos.y));
  // la prenda se ancla en hombros (arriba) o cintura (abajo) y se alarga o acorta según su talla
  float y = p.y * uH;
  if (uGarment > 0.5) {
    y = p.y > uAnchor ? p.y * uH : uAnchor * uH + (p.y - uAnchor) * uGH;
    y = max(y, 0.012);
    f *= max(1.0, 1.0 + (uGH / uH - 1.0) * 0.35);
  }
  vec3 q = vec3(p.x * f, y, p.z * f);
  n = normalize(n / vec3(f, uGarment > 0.5 ? uGH : uH, f));
  vec4 w = uModel * vec4(q, 1.0);
  vNor = mat3(uModel) * n; vObjNor = n; vPos = aPos; vWorld = w.xyz; vUV = aUV;
  gl_Position = uProj * uView * w;
}`
const FS = `
precision highp float;
varying vec3 vNor, vPos, vObjNor, vWorld; varying vec2 vUV;
uniform vec3 uColor; uniform sampler2D uTex;
uniform float uMode, uTexScale, uSpec, uShine, uSheen, uAlpha, uNet, uSkin;
uniform vec3 uCam;
vec3 triplanar(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  vec3 a = texture2D(uTex, p.zy * uTexScale).rgb;
  vec3 b = texture2D(uTex, p.xz * uTexScale).rgb;
  vec3 c = texture2D(uTex, vec2(p.x, p.y) * uTexScale).rgb;
  return a * w.x + b * w.y + c * w.z;
}
void main() {
  vec3 n = normalize(vNor);
  vec3 V = normalize(uCam - vWorld);
  if (dot(n, V) < 0.0) n = -n;               // telas de doble cara (tul, alas)
  vec4 base = vec4(uColor, 1.0);
  if (uMode > 0.5 && uMode < 1.5) base.rgb = triplanar(vPos, normalize(vObjNor));
  if (uMode > 1.5) { base = texture2D(uTex, vec2(vUV.x, vUV.y)); if (base.a < 0.15) discard; }
  // iluminación de estudio: luz principal, relleno, contraluz y cielo/suelo
  vec3 L1 = normalize(vec3(0.55, 0.75, 0.85)), L2 = normalize(vec3(-0.8, 0.25, 0.3)), L3 = normalize(vec3(0.0, 0.4, -1.0));
  float wrap = uSkin > 0.5 ? 0.35 : 0.18;
  float d1 = max((dot(n, L1) + wrap) / (1.0 + wrap), 0.0);
  float d2 = max(dot(n, L2), 0.0) * 0.32;
  float d3 = pow(max(dot(n, L3), 0.0), 2.0) * 0.25;
  vec3 hemi = mix(vec3(0.86, 0.8, 0.84), vec3(1.0, 0.98, 0.99), n.y * 0.5 + 0.5) * 0.36;
  float ao = mix(0.72, 1.0, smoothstep(-0.55, -0.2, vWorld.y)) * mix(0.85, 1.0, smoothstep(0.0, 0.3, abs(vPos.x) + 0.15));
  vec3 col = base.rgb * (hemi + vec3(1.0, 0.98, 0.96) * d1 * 0.78 + vec3(0.92, 0.94, 1.0) * d2) * ao + base.rgb * d3;
  // brillo especular (botones, metal, satén) y brillo de tela en los bordes
  vec3 H = normalize(L1 + V);
  col += uSpec * pow(max(dot(n, H), 0.0), uShine) * vec3(1.0);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);
  col += uSheen * fres * mix(base.rgb, vec3(1.0), 0.5) * 0.5;
  if (uSkin > 0.5) col += fres * vec3(0.25, 0.08, 0.05) * 0.4;
  float alpha = uAlpha;
  if (uNet > 0.5) {
    vec2 g = fract(vec2(vPos.x * 0.7 + vPos.z * 0.7, vPos.y) * 260.0);
    float net = smoothstep(0.2, 0.0, min(min(g.x, 1.0 - g.x), min(g.y, 1.0 - g.y)));
    col += net * 0.07; alpha = clamp(alpha + net * 0.12, 0.0, 1.0);
  }
  gl_FragColor = vec4(col, alpha);
}`
/** Estatura (cm) que representa el maniquí a escala 1. */

function hexToRgb(h) {
  const s = h.replace('#', '')
  const n = parseInt(
    s.length === 3
      ? s
          .split('')
          .map((c) => c + c)
          .join('')
      : s,
    16,
  )
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const svgToImage = (svg) =>
  new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
export default function Mannequin3D({ product, colorHex, colorName, settings, garmentHeightCm }) {
  const canvasRef = useRef(null)
  const view = useRef({
    yaw: -0.45,
    pitch: 0.08,
    dist: 2.75,
    targetDist: 2.75,
  })
  const texReq = useRef(0)
  const glRef = useRef(null)
  const [failed, setFailed] = useState(false)
  const [hint, setHint] = useState(true)
  const [ready, setReady] = useState(0)
  const mouse = useRef({
    x: 0,
    y: 0,
    inside: false,
  })
  const spec = specFor(product)
  const girl = settings.gender === 'niña'
  const setRef = useRef({
    h: 1,
    w: 1,
    gh: 1,
  })
  setRef.current = {
    h: settings.heightCm / BASE_CM,
    w: settings.build,
    gh: garmentHeightCm / BASE_CM,
  }
  const kindKey = `${spec.kind}|${girl}`
  // cambia telas cuando cambia el color
  useEffect(() => {
    var _a
    glRef.current?.setLook(lookFor(spec, colorHex, colorName))
  }, [colorHex, colorName, kindKey, ready])
  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
    })
    if (!gl) {
      setFailed(true)
      return
    }
    const compile = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true)
      return
    }
    gl.useProgram(prog)
    const U = {}
    for (const n of [
      'uProj',
      'uView',
      'uModel',
      'uColor',
      'uTex',
      'uMode',
      'uTexScale',
      'uSpec',
      'uShine',
      'uSheen',
      'uAlpha',
      'uNet',
      'uSkin',
      'uCam',
      'uH',
      'uW',
      'uGH',
      'uAnchor',
      'uGarment',
      'uHead',
      'uEye',
      'uBlink',
      'uBreath',
      'uLook',
    ])
      U[n] = gl.getUniformLocation(prog, n)
    const aPos = gl.getAttribLocation(prog, 'aPos'),
      aNor = gl.getAttribLocation(prog, 'aNor'),
      aUV = gl.getAttribLocation(prog, 'aUV')
    const ext = gl.getExtension('OES_element_index_uint')
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    const HEAD_MATS = ['hair', 'hairTie', 'eyes', 'eyeShine', 'mouth', 'cheek']
    const body = buildBody(girl),
      garment = buildGarment(spec.kind, girl)
    const tagged = [
      ...body.map((p) => ({
        p,
        garment: false,
      })),
      ...garment.map((p) => ({
        p,
        garment: true,
      })),
    ]
    const parts = tagged.map(({ p, garment: isGarment }) => {
      let minY = Infinity,
        maxY = -Infinity
      for (let i = 1; i < p.pos.length; i += 3) {
        minY = Math.min(minY, p.pos[i])
        maxY = Math.max(maxY, p.pos[i])
      }
      const head = !isGarment && (HEAD_MATS.includes(p.mat) || minY > 0.83)
      const eye = p.mat === 'eyes' || p.mat === 'eyeShine'
      // prendas de arriba se anclan en los hombros; las de abajo en la cintura
      const anchor = maxY > 0.7 ? 0.68 : 0.56
      const meta = {
        garment: isGarment,
        head,
        eye,
        anchor,
      }
      const mk = (data) => {
        const b = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
        return b
      }
      const ib = gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ext ? new Uint32Array(p.idx) : new Uint16Array(p.idx), gl.STATIC_DRAW)
      return {
        pb: mk(p.pos),
        nb: mk(p.nor),
        ub: mk(p.uv),
        ib,
        count: p.idx.length,
        mat: p.mat,
        ...meta,
      }
    })
    // el estampado del pecho como calcomanía sobre la prenda
    let decalPart = null
    const decalGeom =
      spec.graphic === 'adventure' || spec.kind === 'blouse'
        ? surface(
            (u, v) => {
              // sigue exactamente la superficie de la camiseta (misma holgura)
              const blouse = spec.kind === 'blouse'
              const y = lerp(blouse ? 0.79 : 0.75, blouse ? 0.63 : 0.57, v)
              const a = FRONT + lerp(-1, 1, u) * (blouse ? 0.62 : 0.5)
              const ease = 0.016 + 0.016 * Math.min(1, Math.max(0, (0.7 - y) / 0.12)) + Math.max(0, 0.58 - y) * 0.12
              const r =
                (TORSO(Math.max(y, 0.48)) + ease) * (1 + 0.012 * Math.sin(a * 7 + y * 30) * Math.max(0, 0.62 - y) * 6) +
                0.0025
              return [Math.cos(a) * r, y, Math.sin(a) * r * RZ]
            },
            'decal',
            18,
            18,
            (p) => [p[0], 0, p[2]],
          )
        : null
    if (decalGeom) {
      // u invertido para que el gráfico no salga en espejo
      for (let i = 0; i < decalGeom.uv.length; i += 2) decalGeom.uv[i] = 1 - decalGeom.uv[i]
      const mk = (data) => {
        const b = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
        return b
      }
      const ib = gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib)
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        ext ? new Uint32Array(decalGeom.idx) : new Uint16Array(decalGeom.idx),
        gl.STATIC_DRAW,
      )
      decalPart = {
        pb: mk(decalGeom.pos),
        nb: mk(decalGeom.nor),
        ub: mk(decalGeom.uv),
        ib,
        count: decalGeom.idx.length,
        mat: 'decal',
        garment: true,
        head: false,
        eye: false,
        anchor: 0.68,
      }
    }
    const makeTex = () => {
      const t = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([240, 230, 236, 255]))
      return t
    }
    const tex = {
      top: makeTex(),
      bottom: makeTex(),
      decal: makeTex(),
    }
    const upload = (t, img, repeat) => {
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w)
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    }
    let look = null
    glRef.current = {
      setLook: (l) => {
        var _a, _b
        look = l
        const req = ++texReq.current
        Promise.all([
          svgToImage(
            seamlessTile(l.top.pattern, l.top.color, l.top.name, (_a = l.top.zoom) !== null && _a !== void 0 ? _a : 1),
          ),
          svgToImage(
            seamlessTile(
              l.bottom.pattern,
              l.bottom.color,
              l.bottom.name,
              (_b = l.bottom.zoom) !== null && _b !== void 0 ? _b : 1,
            ),
          ),
          l.decal ? svgToImage(decalSVG(l.decal, l.top.color)) : Promise.resolve(null),
        ])
          .then(([a, b, d]) => {
            if (req !== texReq.current) return
            upload(tex.top, a, true)
            upload(tex.bottom, b, true)
            if (d) upload(tex.decal, d, false)
          })
          .catch(() => {})
      },
    }
    setReady((r) => r + 1)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    const SKIN = hexToRgb('#EEC1A2')
    const MATS = {
      skin: {
        c: SKIN,
        sheen: 0.1,
        skin: true,
        spec: 0.06,
        shine: 18,
      },
      hair: {
        c: hexToRgb('#5A3A2A'),
        spec: 0.22,
        shine: 40,
        sheen: 0.25,
      },
      hairTie: {
        c: hexToRgb('#D6255F'),
        spec: 0.3,
        shine: 30,
      },
      eyes: {
        c: hexToRgb('#2B1A25'),
        spec: 0.5,
        shine: 80,
      },
      eyeShine: {
        c: [1, 1, 1],
      },
      mouth: {
        c: hexToRgb('#C25A74'),
      },
      cheek: {
        c: hexToRgb('#F3A3A0'),
      },
      shoe: {
        c: hexToRgb('#FFFFFF'),
        spec: 0.15,
        shine: 20,
      },
      sole: {
        c: hexToRgb('#E7DCE2'),
      },
      top: {
        sheen: 0.55,
      },
      bottom: {
        sheen: 0.55,
      },
      trim: {
        sheen: 0.4,
      },
      trimBottom: {
        sheen: 0.4,
      },
      white: {
        c: hexToRgb('#FBFAFA'),
        sheen: 0.3,
      },
      button: {
        c: hexToRgb('#F4F0EA'),
        spec: 0.6,
        shine: 60,
      },
      metal: {
        c: hexToRgb('#C9A24E'),
        spec: 1.0,
        shine: 90,
      },
      satin: {
        spec: 0.55,
        shine: 30,
        sheen: 0.7,
      },
      tulle: {
        alpha: 0.42,
        sheen: 0.6,
        net: true,
      },
      decal: {
        sheen: 0.3,
      },
      stitch: {},
      cord: {
        c: [1, 1, 1],
      },
    }
    let raf = 0,
      dragging = false,
      lastX = 0,
      lastY = 0,
      idleAt = performance.now(),
      vel = 0
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointers = new Map()
    let pinch0 = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    const drawPart = (p) => {
      var _a, _b, _c, _d
      const m = MATS[p.mat]
      let color = m.c || [1, 1, 1]
      let mode = 0
      let texScale = 2.6
      if (look) {
        if (p.mat === 'top') {
          mode = 1
          gl.bindTexture(gl.TEXTURE_2D, tex.top)
        } else if (p.mat === 'bottom') {
          mode = 1
          gl.bindTexture(gl.TEXTURE_2D, tex.bottom)
        } else if (p.mat === 'decal') {
          mode = 2
          gl.bindTexture(gl.TEXTURE_2D, tex.decal)
        } else if (p.mat === 'trim') color = hexToRgb(look.trim)
        else if (p.mat === 'trimBottom') color = hexToRgb(look.trimBottom)
        else if (p.mat === 'satin') color = hexToRgb(look.top.color)
        else if (p.mat === 'tulle') color = hexToRgb(tint(look.tulle || look.top.color, 0.2))
      }
      if (p.mat === 'top' && (look === null || look === void 0 ? void 0 : look.top.pattern) === 'tiedye') texScale = 1.4
      gl.uniform3fv(U.uColor, color)
      gl.uniform1f(U.uMode, mode)
      gl.uniform1f(U.uTexScale, texScale)
      gl.uniform1f(U.uSpec, (_a = m.spec) !== null && _a !== void 0 ? _a : 0.03)
      gl.uniform1f(U.uShine, (_b = m.shine) !== null && _b !== void 0 ? _b : 12)
      gl.uniform1f(U.uSheen, (_c = m.sheen) !== null && _c !== void 0 ? _c : 0.15)
      gl.uniform1f(U.uAlpha, (_d = m.alpha) !== null && _d !== void 0 ? _d : 1)
      gl.uniform1f(U.uNet, m.net ? 1 : 0)
      gl.uniform1f(U.uSkin, m.skin ? 1 : 0)
      gl.uniform1f(U.uGarment, p.garment ? 1 : 0)
      gl.uniform1f(U.uAnchor, p.anchor)
      gl.uniform1f(U.uHead, p.head ? 1 : 0)
      gl.uniform1f(U.uEye, p.eye ? 1 : 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, p.pb)
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, p.nb)
      gl.enableVertexAttribArray(aNor)
      gl.vertexAttribPointer(aNor, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, p.ub)
      gl.enableVertexAttribArray(aUV)
      gl.vertexAttribPointer(aUV, 2, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.ib)
      gl.drawElements(gl.TRIANGLES, p.count, ext ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0)
    }
    const anim = {
      h: setRef.current.h,
      w: setRef.current.w,
      gh: setRef.current.gh,
      lookX: 0,
      lookY: 0,
      nextBlink: 1500,
    }
    const render = (t) => {
      resize()
      const v = view.current
      const target = setRef.current
      anim.h += (target.h - anim.h) * 0.12
      anim.w += (target.w - anim.w) * 0.12
      anim.gh += (target.gh - anim.gh) * 0.12
      const lt = mouse.current
      anim.lookX += ((lt.inside ? lt.x * 0.55 : 0) - anim.lookX) * 0.08
      anim.lookY += ((lt.inside ? lt.y * 0.25 : 0) - anim.lookY) * 0.08
      let blink = 1
      if (!reduce) {
        if (t > anim.nextBlink) anim.nextBlink = t + 2600 + Math.random() * 2600
        const bt = anim.nextBlink - t
        if (bt < 140) blink = Math.max(0.08, Math.abs(bt - 70) / 70)
      }
      gl.uniform1f(U.uH, anim.h)
      gl.uniform1f(U.uW, anim.w)
      gl.uniform1f(U.uGH, anim.gh)
      gl.uniform1f(U.uBlink, blink)
      gl.uniform1f(U.uBreath, reduce ? 0 : 0.008 * Math.sin(t / 650))
      gl.uniform2f(U.uLook, anim.lookX, anim.lookY)
      if (!dragging) {
        v.yaw += vel
        vel *= 0.93
        if (!reduce && t - idleAt > 2500 && Math.abs(vel) < 0.001) v.yaw += 0.005
      }
      v.dist += (v.targetDist - v.dist) * 0.15
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const aspect = canvas.width / canvas.height
      gl.uniformMatrix4fv(U.uProj, false, perspective(0.5, aspect, 0.05, 20))
      const zoomT = (2.75 - v.dist) / 1.3 // 0 lejos, 1 cerca
      // cámara fija para un niño de 130 cm: así se nota la diferencia de estatura
      const viewM = mul(mTrans(0, -0.02 - zoomT * 0.12, -v.dist * 1.13), mRotX(v.pitch))
      gl.uniformMatrix4fv(U.uView, false, viewM)
      gl.uniformMatrix4fv(U.uModel, false, mul(mRotY(v.yaw), mTrans(0, -0.6, 0)))
      // posición de cámara en coordenadas del mundo (para brillos)
      gl.uniform3fv(U.uCam, [0, 0.02 + zoomT * 0.12 + Math.sin(v.pitch) * v.dist, v.dist * Math.cos(v.pitch)])
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(U.uTex, 0)
      gl.disable(gl.BLEND)
      gl.depthMask(true)
      for (const p of parts) if (p.mat !== 'tulle') drawPart(p)
      if (decalPart) {
        gl.enable(gl.BLEND)
        drawPart(decalPart)
      }
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      for (const p of parts) if (p.mat === 'tulle') drawPart(p)
      gl.depthMask(true)
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)
    const down = (e) => {
      pointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      })
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinch0 = Math.hypot(a.x - b.x, a.y - b.y)
      }
      dragging = true
      lastX = e.clientX
      lastY = e.clientY
      vel = 0
      canvas.setPointerCapture(e.pointerId)
      setHint(false)
    }
    const move = (e) => {
      if (!pointers.has(e.pointerId)) return
      pointers.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      })
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch0) view.current.targetDist = Math.min(2.9, Math.max(1.45, view.current.targetDist * (pinch0 / d)))
        pinch0 = d
        return
      }
      const dx = (e.clientX - lastX) * 0.011,
        dy = (e.clientY - lastY) * 0.006
      lastX = e.clientX
      lastY = e.clientY
      view.current.yaw += dx
      vel = dx
      view.current.pitch = Math.min(0.5, Math.max(-0.2, view.current.pitch + dy))
    }
    const up = (e) => {
      pointers.delete(e.pointerId)
      if (pointers.size < 2) pinch0 = 0
      if (!pointers.size) {
        dragging = false
        idleAt = performance.now()
      }
    }
    const hover = (e) => {
      const rc = canvas.getBoundingClientRect()
      mouse.current = {
        x: ((e.clientX - rc.left) / rc.width) * 2 - 1,
        y: ((e.clientY - rc.top) / rc.height) * 2 - 1 - 0.3,
        inside: true,
      }
      // la mirada es relativa al frente del maniquí
      const yaw = ((view.current.yaw % TAU) + TAU) % TAU
      if (yaw > Math.PI / 2 && yaw < (3 * Math.PI) / 2) mouse.current.inside = false
    }
    const leave = () => {
      mouse.current.inside = false
    }
    const wheel = (e) => {
      e.preventDefault()
      view.current.targetDist = Math.min(2.9, Math.max(1.45, view.current.targetDist + e.deltaY * 0.0015))
      idleAt = performance.now()
    }
    const key = (e) => {
      const v = view.current
      if (e.key === 'ArrowLeft') v.yaw -= 0.3
      if (e.key === 'ArrowRight') v.yaw += 0.3
      if (e.key === '+' || e.key === '=') v.targetDist = Math.max(1.45, v.targetDist - 0.3)
      if (e.key === '-') v.targetDist = Math.min(2.9, v.targetDist + 0.3)
      idleAt = performance.now()
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointermove', hover)
    canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('wheel', wheel, {
      passive: false,
    })
    canvas.addEventListener('keydown', key)
    return () => {
      cancelAnimationFrame(raf)
      glRef.current = null
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointermove', hover)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('wheel', wheel)
      canvas.removeEventListener('keydown', key)
    }
  }, [kindKey])
  const turn = (a) => {
    view.current.yaw = a
    view.current.pitch = 0.08
  }
  const zoom = (d) => {
    view.current.targetDist = Math.min(2.9, Math.max(1.45, view.current.targetDist + d))
  }
  if (failed) {
    return (
      <div className="w-full h-full grid place-items-center text-center p-8 text-[#7A6671]">
        Tu navegador no permite mostrar la vista 3D. Puedes ver la prenda en las fotos.
      </div>
    )
  }
  return (
    <div className="relative w-full h-full bg-[radial-gradient(ellipse_at_50%_36%,#FFFFFF_0%,#FBF4F7_50%,#EFDDE7_100%)]">
      <div
        aria-hidden="true"
        className="absolute left-1/2 bottom-[7.5%] -translate-x-1/2 h-[4.5%] rounded-[50%] bg-[#3B1232]/18 blur-[7px] transition-[width] duration-300"
        style={{
          width: `${34 * settings.build}%`,
        }}
      />
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={`Vista 3D: ${KIND_LABEL[spec.kind]} en color ${colorName}. Usa las flechas para girar y + o - para acercar.`}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none outline-none"
      />
      <div className="absolute top-4 left-4 bg-white/90 rounded-lg px-3 py-1.5 text-[13px] text-[#5B4954]">
        {'Modelo 3D: '}
        {KIND_LABEL[spec.kind]}
      </div>
      <div className="absolute top-4 right-4 bg-white/90 rounded-lg px-3 py-1.5 text-sm text-[#3B1232] flex items-center gap-2">
        <span
          className="w-3.5 h-3.5 rounded-full ring-1 ring-[#F0E3EA]"
          style={{
            background: colorHex,
          }}
        />
        {colorName}
      </div>
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-1 bg-white/90 rounded-lg p-1">
        <button
          type="button"
          onClick={() => zoom(-0.35)}
          className="w-9 h-9 rounded-md text-lg font-600 text-[#3B1232] hover:bg-[#FCE4EE]"
          aria-label="Acercar"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoom(0.35)}
          className="w-9 h-9 rounded-md text-lg font-600 text-[#3B1232] hover:bg-[#FCE4EE]"
          aria-label="Alejar"
        >
          −
        </button>
      </div>
      <div className="absolute bottom-4 inset-x-4 flex items-center justify-between gap-2">
        <p className={`text-sm text-[#5B4954] transition-opacity ${hint ? 'opacity-100' : 'opacity-0'}`}>
          Arrastra para girar, rueda para acercar
        </p>
        <div className="flex gap-1 bg-white/90 rounded-lg p-1">
          {[
            ['Frente', 0],
            ['Lado', -Math.PI / 2],
            ['Espalda', Math.PI],
          ].map(([l, a]) => (
            <button
              key={l}
              type="button"
              onClick={() => turn(a)}
              className="h-8 px-3 rounded-md text-[13px] font-500 text-[#3B1232] hover:bg-[#FCE4EE]"
            >
              {l}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
