export type Ponto = [x: number, y: number]

/* ---------- Cédula ---------- */

export type Rosacea = { nome: string; petalas: number; cor: number; r: number; x: number; y: number }

/** A maior categoria fica no centro; as quatro seguintes encostam nela sem sobrepor. */
export function disporRosaceas(cats: { nome: string; centavos: number; quantos: number }[], W: number, H: number): Rosacea[] {
  const estreito = W < 700
  const cx = estreito ? W / 2 : W * 0.695
  const cy = H * (estreito ? 0.5 : 0.5)
  const R0 = estreito ? Math.min(W * 0.35, H * 0.2) : Math.min(H * 0.4, W * 0.2)
  const cabe = estreito ? R0 * 0.31 : Math.max(R0 * 0.24, (W - cx - R0) * 0.46)
  const vagas: Ponto[] = estreito ? [[1, -0.95], [1, 0.95], [-1, 0.95], [-1, -0.95]] : [[1, -0.5], [1, 0.85], [-1, 0.8], [-1, -0.12]]
  const max = cats[0]?.centavos || 1
  return cats.slice(0, 5).map((c, i) => {
    const o: Rosacea = { nome: c.nome, petalas: 5 + Math.min(c.quantos, 12) * 2 + (i % 2), cor: i % 3, r: R0, x: cx, y: cy }
    const vaga = vagas[i - 1]
    if (vaga) {
      o.r = Math.max(R0 * 0.24, Math.min(cabe, R0 * 0.72 * Math.sqrt(c.centavos / max)))
      const d = R0 + o.r + 4
      const dy = Math.max(o.r + 10 - cy, Math.min(H - o.r - 10 - cy, vaga[1] * R0))
      o.y = cy + dy
      o.x = cx + vaga[0] * Math.sqrt(Math.max(0, d * d - dy * dy))
    }
    return o
  })
}

/* ---------- Jardim: diagrama de potência com área proporcional ao valor ---------- */

export type Canteiro = { nome: string; centavos: number; x: number; y: number; peso: number; alvo: number; cor: number; forma: Ponto[] }

function cortar(P: Ponto[], a: number, b: number, c: number): Ponto[] {
  const saida: Ponto[] = []
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length]!
    const u = a * p[0] + b * p[1] - c
    const v = a * q[0] + b * q[1] - c
    if (u <= 0) saida.push(p)
    if (u * v < 0) {
      const t = u / (u - v)
      saida.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])
    }
  })
  return saida
}

export function centroide(P: Ponto[]): { area: number; x: number; y: number } {
  let A = 0, x = 0, y = 0
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length]!
    const k = p[0] * q[1] - q[0] * p[1]
    A += k
    x += (p[0] + q[0]) * k
    y += (p[1] + q[1]) * k
  })
  return A ? { area: Math.abs(A / 2), x: x / (3 * A), y: y / (3 * A) } : { area: 0, x: 0, y: 0 }
}

export function moldura(W: number, H: number): Ponto[] {
  return Array.from({ length: 44 }, (_, i) => {
    const t = (i / 44) * Math.PI * 2
    const eixo = (v: number, m: number) => m / 2 + Math.sign(v) * Math.abs(v) ** 0.36 * (m / 2)
    return [eixo(Math.cos(t), W), eixo(Math.sin(t), H)]
  })
}

export function plantar(cats: { nome: string; centavos: number }[], W: number, H: number, antes: Canteiro[]): Canteiro[] {
  const total = cats.reduce((t, c) => t + c.centavos, 0) || 1
  const area = centroide(moldura(W, H)).area
  const livres = Array.from({ length: Math.max(8, cats.length) }, (_, i) => i).filter(i => !antes.some(a => a.cor === i && cats.some(c => c.nome === a.nome)))
  return cats.map((c, i) => {
    const v = antes.find(a => a.nome === c.nome)
    const raio = 0.3 * Math.sqrt((i + 0.5) / cats.length)
    return {
      ...c, alvo: (c.centavos / total) * area, forma: v?.forma ?? [], peso: v?.peso ?? 0, cor: v?.cor ?? livres.shift()!,
      x: v?.x ?? W / 2 + Math.cos(i * 2.4) * W * raio, y: v?.y ?? H / 2 + Math.sin(i * 2.4) * H * raio,
    }
  })
}

/** Um passo de ajuste. Muda os canteiros recebidos. */
export function crescer(S: Canteiro[], W: number, H: number, borda: Ponto[]) {
  for (const s of S) {
    let P = borda
    for (const o of S) {
      if (o !== s && P.length) P = cortar(P, 2 * (o.x - s.x), 2 * (o.y - s.y), o.x ** 2 + o.y ** 2 - s.x ** 2 - s.y ** 2 + s.peso - o.peso)
    }
    s.forma = P
  }
  for (const s of S) {
    const c = centroide(s.forma)
    if (c.area < 1) {
      s.peso += W * H * 0.02
      continue
    }
    s.x += (c.x - s.x) * 0.5
    s.y += (c.y - s.y) * 0.5
    s.peso += (s.alvo - c.area) * 0.24
  }
}

/** Redistribui os pontos, suaviza os cantos e abre o caminho entre canteiros. */
export function arredondar(P: Ponto[], cx: number, cy: number): Ponto[] {
  const N = 140
  const lados = P.map((p, i) => Math.hypot(P[(i + 1) % P.length]![0] - p[0], P[(i + 1) % P.length]![1] - p[1]))
  const total = lados.reduce((a, b) => a + b, 0)
  let R: Ponto[] = []
  let i = 0, andado = 0
  for (let k = 0; k < N; k++) {
    const t = (k / N) * total
    while (i < P.length - 1 && andado + lados[i]! < t) andado += lados[i++]!
    const f = lados[i] ? (t - andado) / lados[i]! : 0
    const p = P[i]!, q = P[(i + 1) % P.length]!
    R.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f])
  }
  for (let v = 0; v < 44; v++) {
    R = R.map((p, j) => {
      const a = R[(j + N - 1) % N]!, b = R[(j + 1) % N]!
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]
    })
  }
  return R.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1
    return [x + ((cx - x) / d) * 4, y + ((cy - y) / d) * 4]
  })
}

/** Largura livre, centrada em cx, na altura y. */
export function larguraEm(R: Ponto[], cx: number, y: number): number {
  let esq = -Infinity, dir = Infinity
  R.forEach((p, i) => {
    const q = R[(i + 1) % R.length]!
    if ((p[1] - y) * (q[1] - y) > 0 || p[1] === q[1]) return
    const x = p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])
    if (x <= cx) esq = Math.max(esq, x)
    else dir = Math.min(dir, x)
  })
  return Number.isFinite(esq) && Number.isFinite(dir) ? 2 * Math.min(cx - esq, dir - cx) : 0
}
