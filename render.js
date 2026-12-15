import { W, D, end, overlap } from './models.js'
const tau = Math.PI * 2
const dyes = new Map()
function tint(hex, k) {
  const key = hex + k
  if (!dyes.has(key)) {
    let n = parseInt(hex.slice(1), 16)
    dyes.set(
      key,
      'rgb(' +
        [n >> 16, (n >> 8) & 255, n & 255]
          .map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))
          .join(',') +
        ')',
    )
  }
  return dyes.get(key)
}
// Orthographic projection. The same faces used for painting are kept for picking.
export function render(
  canvas,
  parts,
  {
    angle = 0.48,
    pitch = 0.49,
    zoom = 1,
    panX = 0,
    panY = 0,
    board = true,
    ghost = [],
    focus,
    thumb = false,
    hover = false,
  } = {},
) {
  const ctx = canvas.getContext('2d'),
    ratio = thumb ? 1 : Math.min(devicePixelRatio || 1, 2)
  const width = thumb ? canvas.width : canvas.clientWidth,
    height = thumb ? canvas.height : canvas.clientHeight
  if (!width || !height) return
  if (
    !thumb &&
    (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio))
  ) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const c = Math.cos(angle),
    s = Math.sin(angle),
    t = Math.sin(pitch),
    u = Math.cos(pitch) * 0.91
  const all = parts.concat(ghost)
  const project = (x, z, y) => [
    (x - W / 2) * c - (z - D / 2) * s,
    ((x - W / 2) * s + (z - D / 2) * c) * t - y * u,
  ]
  const corners = (p, y) =>
    [
      [p.x, p.z],
      [p.x + p.w, p.z],
      [p.x + p.w, p.z + p.d],
      [p.x, p.z + p.d],
    ].map(([x, z]) => project(x, z, y))
  const base = { x: 0, z: 0, w: W, d: D, y: -0.52, h: 0.52, c: '#6ed966' }
  const bounds = thumb ? all : (hover ? parts : all).concat(base)
  const points = bounds.flatMap((p) => [...corners(p, p.y), ...corners(p, end(p))])
  const xs = points.map((a) => a[0]),
    ys = points.map((a) => a[1])
  const l = Math.min(...xs),
    r = Math.max(...xs),
    top = Math.min(...ys) - 0.18,
    low = Math.max(...ys)
  const size = thumb
    ? Math.min(width / (r - l + 0.28), height / (low - top + 0.28))
    : Math.min(width / Math.max(22.5, r - l + 1.3), height / Math.max(13.2, low - top + 0.8)) * zoom
  const ox = width * (0.5 + panX) - (thumb ? (l + r) / 2 : 0) * size
  const oy = height * (0.5 + panY) - ((low + top) / 2) * size
  ctx.translate(ox, oy)
  ctx.scale(size, size)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const hits = []
  function paint(path, color, stroke, line = 0.025) {
    if (color) {
      ctx.fillStyle = color
      ctx.fill(path)
    }
    if (stroke) {
      ctx.lineWidth = line
      ctx.strokeStyle = stroke
      ctx.stroke(path)
    }
  }
  function polygon(pts, color, stroke, line = 0.025, radius = 0.045) {
    const path = new Path2D(),
      last = pts[pts.length - 1]
    path.moveTo((last[0] + pts[0][0]) / 2, (last[1] + pts[0][1]) / 2)
    pts.forEach(([x, y], i) => path.arcTo(x, y, ...pts[(i + 1) % pts.length], radius))
    path.closePath()
    paint(path, color, stroke, line)
    return path
  }
  function oval(x, y, rx, ry, color, stroke, line) {
    const path = new Path2D()
    path.ellipse(x, y, rx, ry, 0, 0, tau)
    paint(path, color, stroke, line)
    return path
  }
  function gradient(x1, y1, x2, y2, ...stops) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2)
    stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v))
    return g
  }
  function cylinder(x, y, r, h, col, plate = false) {
    const shape = new Path2D()
    shape.ellipse(x, y, r, r * t, 0, 0, Math.PI)
    shape.ellipse(x, y - h, r, r * t, 0, Math.PI, tau)
    shape.closePath()
    paint(
      shape,
      gradient(x - r, y, x + r, y, ...[-0.18, 0.03, -0.05, -0.23, -0.32].map((v) => tint(col, v))),
      tint(col, -0.27),
      0.014,
    )
    oval(
      x,
      y - h,
      r,
      r * t,
      gradient(x, y - h - r * t, x, y - h + r * t, tint(col, plate ? 0.26 : 0.32), col),
      tint(col, plate ? 0.19 : 0.23),
      0.02,
    )
    return shape
  }
  function stud(x, z, y, col, plate) {
    const [a, b] = project(x, z, y)
    oval(a + 0.035, b + 0.026, 0.341, 0.342 * t, 'rgba(40,48,45,.16)')
    cylinder(a, b, 0.297, 0.18 * u, col, plate)
  }
  function decoration(p) {
    const { x, z, w, d, y, kind } = p
    if (!kind || c <= 0) return
    const f = (a, b) => project(x + a, z + d, y + b)
    const rect = (a, b, m, n, color, rad = 0.035) =>
      polygon([f(a, b), f(a + m, b), f(a + m, b + n), f(a, b + n)], color, null, 0, rad)
    const dot = (a, b, r, col) => oval(...f(a, b), r * c, r * u, col)
    if (kind === 'wheel' || kind === 'lens') {
      dot(1, 1, 0.94, '#182940')
      dot(1, 1, 0.69, kind === 'wheel' ? '#92a8c6' : '#4edaff')
      dot(1, 1, 0.32, kind === 'wheel' ? '#f7f9fa' : '#2560ad')
    }
    if (kind === 'bunny') {
      for (const i of [1.5, 4.5]) {
        dot(i, 1.8, 0.35, '#293751')
        dot(i - 0.08, 1.94, 0.12, 'white')
        dot(i, 0.98, 0.28, '#ffb2c7')
      }
      dot(3, 1.3, 0.28, '#ff7399')
      rect(2.95, 0.78, 0.1, 0.32, '#69425b')
      rect(2.63, 0.76, 0.74, 0.1, '#69425b')
    }
    if (kind === 'door') {
      rect(0.17, 0.18, 1.66, 3.55, '#125bc6')
      rect(0.23, 0.22, 1.54, 3.45, '#2085fc')
      rect(0.44, 2, 1.12, 1.35, '#eefaff')
      rect(0.55, 2.12, 0.9, 1.11, '#72dfff')
      dot(1.55, 1.55, 0.22, '#165598')
      dot(1.59, 1.61, 0.213, '#ffbd00')
      dot(1.54, 1.68, 0.14, '#ffe555')
    }
    if (kind === 'window') {
      for (const a of [0.19, 1.59])
        for (const b of [0.16, 1.08]) {
          rect(a, b, 1.21, 0.76, '#388bc7')
          rect(a, b, 1.14, 0.67, '#75ddff')
          polygon([f(a + 0.08, b), f(a + 0.35, b), f(a + 0.92, b + 0.66), f(a + 0.65, b + 0.66)], '#b7f4ff')
        }
    }
    if (kind === 'eye') {
      dot(2, 1.85, 0.43, 'white')
      dot(2.08, 1.85, 0.32, '#293751')
      dot(2.17, 1.98, 0.1, 'white')
    }
    if (kind === 'port') {
      dot(2, 1, 0.95, '#2955ba')
      dot(2, 1, 0.68, '#4edaff')
      dot(1.82, 1.25, 0.22, 'white')
    }
    if (kind === 'face') {
      for (const i of [1.5, 4.5]) {
        dot(i, 1.8, 0.36, '#293751')
        dot(i - 0.07, 1.95, 0.1, 'white')
      }
      dot(3, 1.4, 0.7, '#293751')
      rect(2.2, 1.32, 1.6, 1, '#fafcff')
    }
  }
  function brick(p, plate = false) {
    const { x, z, y, w, d, c: col, kind } = p,
      Y = end(p),
      gap = plate ? 0 : 0.018
    const q = { x: x + gap, z: z + gap, w: w - gap * 2, d: d - gap * 2 }
    const topPts = corners(q, Y),
      bottom = corners(q, y)
    const hit = { p, faces: [], top: null }
    const round = kind === 'round' || kind === 'flower'
    if (round) {
      const [a, b] = project(x + 0.5, z + 0.5, y)
      hit.faces.push(cylinder(a, b, 0.495, (Y - y) * u, col))
      if (kind === 'flower') {
        for (let i = 0; i < 6; i++) {
          const [px, py] = project(
            x + 0.5 + 0.4 * Math.cos((i * tau) / 6),
            z + 0.5 + 0.4 * Math.sin((i * tau) / 6),
            Y,
          )
          cylinder(px, py, 0.3, 0.15, col)
        }
      }
      stud(x + 0.5, z + 0.5, Y, kind === 'flower' ? '#ffcf2f' : col, false)
    } else {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        if (topPts[i][0] < topPts[j][0]) continue
        const front = i % 2 === 0
        const shadow = front ? -0.055 : -0.22
        const edge = [topPts[i], topPts[j], bottom[j], bottom[i]]
        const color = gradient(
          ...topPts[i],
          ...bottom[i],
          tint(col, shadow + 0.07),
          tint(col, shadow),
          tint(col, shadow - 0.07),
        )
        hit.faces.push(polygon(edge, color, tint(col, shadow - 0.16), 0.025, 0.045))
      }
      decoration(p)
      hit.top = polygon(
        topPts,
        gradient(...topPts[0], ...topPts[2], tint(col, 0.25), tint(col, 0.075)),
        tint(col, 0.32),
        0.033,
        plate ? 0.19 : 0.06,
      )
      if (plate || !thumb || w * d <= 60) {
        // Project the building silhouettes onto the base in a single translucent pass.
        const shade = new Path2D()
        if (plate) {
          for (const obj of all) {
            const off = end(obj) * 0.26
            const shift = { ...obj, x: obj.x + off, z: obj.z + off * 0.34 }
            const pts = corners(shift, 0)
            shade.moveTo(...pts[0])
            pts.slice(1).forEach((pt) => shade.lineTo(...pt))
            shade.closePath()
          }
        }
        for (let i = 0; i < w - 0.01; i++)
          for (let j = 0; j < d - 0.01; j++) {
            if (!plate && parts.some((o) => o.y === Y && overlap({ x: x + i, z: z + j, w: 1, d: 1 }, o)))
              continue
            stud(x + i + 0.5, z + j + 0.5, Y, col, plate)
          }
        if (plate) {
          ctx.save()
          ctx.clip(hit.top)
          ctx.shadowColor = '#16492c55'
          ctx.shadowBlur = size * 0.22
          paint(shade, 'rgba(18,81,53,.21)')
          ctx.restore()
        }
      }
    }
    if (focus === p) paint(hit.top || hit.faces[0], '#ffffff35', 'white', 0.085)
    hits.push(hit)
  }
  if (board) {
    ctx.save()
    ctx.shadowColor = '#38744861'
    ctx.shadowBlur = size * 0.55
    ctx.shadowOffsetY = size * 0.39
    polygon(corners(base, -0.52), '#48a65b', null, 0, 0.21)
    ctx.restore()
    brick(base, true)
  }
  // Draw each brick after any other brick that could appear behind it.
  const pending = new Set(all),
    ordered = []
  function visit(a) {
    if (!pending.delete(a)) return
    for (const b of pending) {
      if (b.y >= end(a)) continue
      const behindX = s > 0 ? b.x + b.w <= a.x : b.x >= a.x + a.w
      const behindZ = c > 0 ? b.z + b.d <= a.z : b.z >= a.z + a.d
      if (
        (end(b) <= a.y && overlap(a, b)) ||
        (b.y < end(a) &&
          end(b) > a.y &&
          (behindX || behindZ) &&
          !(s > 0 ? b.x >= a.x + a.w : b.x + b.w <= a.x) &&
          !(c > 0 ? b.z >= a.z + a.d : b.z + b.d <= a.z))
      )
        visit(b)
    }
    ordered.push(a)
  }
  all
    .slice()
    .sort((a, b) => a.y - b.y || (a.x - b.x) * s + (a.z - b.z) * c)
    .forEach(visit)
  for (const p of ordered) {
    ctx.globalAlpha = ghost.includes(p) ? 0.6 : 1
    brick(p)
  }
  ctx.globalAlpha = 1
  ctx.resetTransform()
  return function pick(mx, my) {
    const a = (mx - ox) / size,
      b = (my - oy) / size
    for (let i = hits.length - 1; i >= 0; i--) {
      const { p, faces, top } = hits[i]
      if (ghost.includes(p)) continue
      const upper = top && ctx.isPointInPath(top, a, b)
      if (!upper && !faces.some((f) => ctx.isPointInPath(f, a, b))) continue
      const depth = (b + end(p) * u) / t
      const clamp = (v, min, max) => Math.floor(Math.max(min, Math.min(v, max - 0.01)))
      return {
        part: p === base ? null : p,
        x: clamp(a * c + depth * s + W / 2, p.x, p.x + p.w),
        z: clamp(depth * c - a * s + D / 2, p.z, p.z + p.d),
      }
    }
  }
}
export function preview(parts, w = 360, h = 240, angle = 0.48, pitch = 0.5) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  if (parts.length) render(cv, parts, { thumb: true, board: false, angle, pitch })
  return cv.toDataURL()
}
