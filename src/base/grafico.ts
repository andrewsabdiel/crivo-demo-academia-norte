// Curva suave (Catmull-Rom convertida em Bézier) para os gráficos finos.
export function curva(valores: number[], w: number, h: number, max = Math.max(1, ...valores), margem = 4) {
  if (!valores.length) return "";
  const pts = valores.map((v, i) => [valores.length === 1 ? w : (i / (valores.length - 1)) * w, h - margem - (v / max) * (h - margem * 2)]);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
export const ultimoPonto = (valores: number[], w: number, h: number, max = Math.max(1, ...valores), margem = 4) =>
  [valores.length === 1 ? w : w, h - margem - ((valores[valores.length - 1] ?? 0) / max) * (h - margem * 2)];
