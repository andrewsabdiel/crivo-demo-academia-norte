// Card com shader (aura que condensa, onda de pulso, brilho de vidro).
// Só desenha quando precisa: na entrada, com o mouse em cima ou com uma onda ativa, e só enquanto o card está visível.
// Sem WebGL ou com movimento reduzido, o card aparece pronto com o vidro em CSS.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { COMUM, FRAG, type Efeito } from "./shaders-glsl";
import { reduzido } from "./ui";

const PAD = 40;
const DUR: Record<Efeito, number> = { condensa: 1150, pulso: 950, vidro: 1050 };
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
const COR = { a1: hex("#ffcc5a"), a2: hex("#ffa337"), a3: hex("#f78955"), acento: hex("#fcb60d"), card: hex("#fefdf9"), tela: hex("#eeede9") };
const RESERVA: Record<Efeito, string> = {
  condensa: "radial-gradient(120% 90% at 20% 110%, #f78955 0%, transparent 55%), linear-gradient(160deg, #ffcc5a, #ffa337)",
  pulso: "linear-gradient(165deg, rgba(255,255,255,.62), rgba(255,255,255,.34))",
  vidro: "linear-gradient(165deg, rgba(255,255,255,.62), rgba(255,255,255,.34))",
};

/** Pede uma onda de pulso nos cards "pulso" que estão na tela (ex.: quando um check-in chega). */
export function pulsar() { dispatchEvent(new CustomEvent("fx-pulso")); }

type Props = { efeito: Efeito; opac?: number; atraso?: number; rotulo?: string; className?: string; estilo?: React.CSSProperties; children: ReactNode };

export function CardFx({ efeito, opac = 1, atraso = 0, rotulo, className = "", estilo, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [pronto, setPronto] = useState(reduzido());
  const [semGl, setSemGl] = useState(false);

  useEffect(() => {
    const el = ref.current!, cv = cvRef.current!;
    const red = reduzido();
    const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl || gl.isContextLost()) { setSemGl(true); setPronto(true); return; }
    let pr: WebGLProgram;
    try {
      const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? ""); return o; };
      pr = gl.createProgram()!;
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, COMUM + FRAG[efeito]));
      gl.linkProgram(pr); gl.useProgram(pr);
    } catch { setSemGl(true); setPronto(true); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const u: Record<string, WebGLUniformLocation | null> = {};
    ["uRes", "uDpr", "uTime", "uProg", "uMouse", "uHover", "uRing", "uPad", "uA1", "uA2", "uA3", "uAcento", "uCard", "uTela", "uOpac"].forEach((n) => (u[n] = gl.getUniformLocation(pr, n)));

    const t0 = performance.now();
    const agora = () => (performance.now() - t0) / 1000;
    const st = { prog: red ? 1 : 0, ini: red ? null as number | null : performance.now() + 150 + atraso, hover: 0, alvo: 0, mouse: [0, 0], ring: [0, 0, -99], sujo: true, visivel: true };

    const pos = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))]; };
    const entra = (e: PointerEvent) => { st.alvo = 1; st.mouse = pos(e); acordar(); };
    const move = (e: PointerEvent) => { st.mouse = pos(e); st.sujo = true; acordar(); };
    const sai = () => { st.alvo = 0; acordar(); };
    const toca = (e: PointerEvent) => { if (efeito === "pulso" && !red) { const m = pos(e); st.ring = [m[0], m[1], agora()]; acordar(); } };
    const onda = () => { if (red) return; const W = cv.offsetWidth / 2 - PAD, H = cv.offsetHeight / 2 - PAD; st.ring = [-W * 0.55, -H * 0.6, agora()]; acordar(); };
    el.addEventListener("pointerenter", entra); el.addEventListener("pointermove", move); el.addEventListener("pointerleave", sai); el.addEventListener("pointerdown", toca);
    if (efeito === "pulso") addEventListener("fx-pulso", onda);

    const desenhar = (t: number) => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const W = cv.offsetWidth, H = cv.offsetHeight; const w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (!W || !H) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, red ? 2 : t);
      gl.uniform1f(u.uProg, st.prog); gl.uniform2f(u.uMouse, st.mouse[0], st.mouse[1]); gl.uniform1f(u.uHover, red ? 0 : st.hover);
      gl.uniform3f(u.uRing, st.ring[0], st.ring[1], st.ring[2]); gl.uniform1f(u.uPad, PAD);
      gl.uniform3f(u.uA1, ...COR.a1); gl.uniform3f(u.uA2, ...COR.a2); gl.uniform3f(u.uA3, ...COR.a3);
      gl.uniform3f(u.uAcento, ...COR.acento); gl.uniform3f(u.uCard, ...COR.card); gl.uniform3f(u.uTela, ...COR.tela); gl.uniform1f(u.uOpac, opac);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    let quadro = 0;
    const passo = () => {
      quadro = 0;
      if (!st.visivel || document.hidden) return;
      const t = agora(), ms = performance.now();
      let continuar = false;
      if (st.ini !== null) {
        const p = (ms - st.ini) / DUR[efeito];
        st.prog = Math.max(0, Math.min(1, p));
        if (st.prog > 0.55) setPronto(true);
        if (p >= 1) st.ini = null;
        continuar = true;
      }
      if (!red) {
        if (Math.abs(st.hover - st.alvo) > 0.002) { st.hover += (st.alvo - st.hover) * 0.12; continuar = true; } else st.hover = st.alvo;
        if (t - st.ring[2] < 2) continuar = true;
        // a aura e o vidro mexem devagar enquanto o mouse está em cima; parados, ficam congelados
        if (efeito !== "pulso" && st.hover > 0) continuar = true;
      }
      desenhar(t); st.sujo = false;
      if (continuar) quadro = requestAnimationFrame(passo);
    };
    const acordar = () => { if (!quadro) quadro = requestAnimationFrame(passo); };

    const obs = new IntersectionObserver(([e]) => { st.visivel = e.isIntersecting; if (st.visivel) acordar(); }, { rootMargin: "80px" });
    obs.observe(el);
    const ro = new ResizeObserver(() => acordar());
    ro.observe(el);
    const vis = () => acordar();
    document.addEventListener("visibilitychange", vis);
    acordar();

    return () => {
      cancelAnimationFrame(quadro); obs.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", vis);
      el.removeEventListener("pointerenter", entra); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", sai); el.removeEventListener("pointerdown", toca);
      removeEventListener("fx-pulso", onda);
      // Libera o contexto só se o card saiu da página de verdade (no modo estrito o React desmonta e remonta o mesmo canvas).
      setTimeout(() => { if (!cv.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); }, 0);
    };
  }, [efeito, opac, atraso]);

  return (
    <section ref={ref} aria-label={rotulo} className={`card-fx fx-${efeito} ${semGl ? "sem-gl" : ""} ${className}`} style={{ ...(semGl ? { background: RESERVA[efeito] } : null), ...estilo }}>
      <canvas ref={cvRef} aria-hidden="true" />
      <div className="fx-conteudo" style={{ opacity: pronto ? 1 : 0 }}>{children}</div>
    </section>
  );
}
