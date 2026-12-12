// Peças da interface: ícones, avatares, pílulas, botões táteis, títulos que saem do desfoque,
// anéis de medida, números em pontos, contador que rola, folha que sobe e avisos.
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { DIGITOS, ICONES, type NomeIcone } from "./glifos";
import { aoClicar } from "./rota";
import { iniciais as fazIniciais } from "./formato";

export const reduzido = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Icone({ nome, tam = 20, largura = 1.7, cor = "currentColor" }: { nome: NomeIcone; tam?: number; largura?: number; cor?: string }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={largura} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}
      dangerouslySetInnerHTML={{ __html: ICONES[nome] }} />
  );
}

const CORES_AVATAR = ["#f3dfb3", "#e7e2d6", "#f6d2c2", "#dfe3d6", "#efd9c9", "#e2dfe8"];
export function Avatar({ nome, tam = 36, i }: { nome: string; tam?: number; i?: number }) {
  const n = i ?? [...nome].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  return <span className="avatar" aria-hidden="true" style={{ width: tam, height: tam, fontSize: Math.max(11, Math.round(tam / 3)), background: CORES_AVATAR[n % CORES_AVATAR.length] }}>{fazIniciais(nome)}</span>;
}
export function Pilha({ nomes, tam = 28, anel }: { nomes: string[]; tam?: number; anel?: string }) {
  return <span className="pilha" style={anel ? ({ "--anel": anel } as React.CSSProperties) : undefined}>{nomes.map((n) => <Avatar key={n} nome={n} tam={tam} />)}</span>;
}

export function Chip({ tipo = "", children }: { tipo?: string; children: ReactNode }) {
  return <span className={`chip ${tipo}`}>{children}</span>;
}

export function Link({ para, children, className, rotulo, estilo, atual }: { para: string; children: ReactNode; className?: string; rotulo?: string; estilo?: React.CSSProperties; atual?: boolean }) {
  return <a href={para} onClick={aoClicar} className={className} aria-label={rotulo} style={estilo} aria-current={atual ? "page" : undefined}>{children}</a>;
}

type BotaoProps = { children: ReactNode; tipo?: "principal" | "escuro" | "claro" | "fantasma"; para?: string; aoClicar?: () => void; grande?: boolean; cheio?: boolean; desativado?: boolean; rotulo?: string; submit?: boolean; className?: string };
export function Botao({ children, tipo = "claro", para, aoClicar: clique, grande, cheio, desativado, rotulo, submit, className = "" }: BotaoProps) {
  const cls = `botao ${tipo === "principal" ? "principal-b" : tipo === "escuro" ? "escuro-b" : tipo === "fantasma" ? "fantasma" : ""} ${grande ? "grande" : ""} ${cheio ? "cheio" : ""} ${className}`;
  if (para) return <Link para={para} className={cls} rotulo={rotulo}>{children}</Link>;
  return <button type={submit ? "submit" : "button"} className={cls} onClick={clique} disabled={desativado} aria-label={rotulo}>{children}</button>;
}

export function Circulo({ icone, rotulo, escuro, tam = 46, para, aoClicar: clique, ponto, children }: { icone?: NomeIcone; rotulo: string; escuro?: boolean; tam?: number; para?: string; aoClicar?: () => void; ponto?: boolean; children?: ReactNode }) {
  const conteudo = <>{icone ? <Icone nome={icone} tam={Math.round(tam * 0.4)} /> : children}{ponto && <span className="bolinha" aria-hidden="true" />}</>;
  const est = { width: tam, height: tam, position: "relative" as const };
  if (para) return <Link para={para} className={`circulo ${escuro ? "escuro-c" : ""}`} rotulo={rotulo} estilo={est}>{conteudo}</Link>;
  return <button type="button" className={`circulo ${escuro ? "escuro-c" : ""}`} aria-label={rotulo} onClick={clique} style={est}>{conteudo}</button>;
}

export const TresPontos = () => (
  <span aria-hidden="true" style={{ display: "inline-flex", gap: 3 }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: 4, height: 4, borderRadius: "50%", background: "currentColor" }} />)}</span>
);

/** Título monumental: cada palavra sai do desfoque, uma depois da outra (do Reel da Medora). */
export function Titulo({ texto, nivel = 1, className = "titulo" }: { texto: string; nivel?: 1 | 2; className?: string }) {
  const Tag = nivel === 1 ? "h1" : "h2";
  const partes = texto.split("\n");
  let p = 0;
  return (
    <Tag className={className} key={texto} aria-label={texto.replace(/\n/g, " ")}>
      {partes.map((linha, li) => (
        <span key={li} aria-hidden="true">
          {linha.split(" ").map((w, wi) => <span key={wi} className="palavra" style={{ "--p": p++ } as React.CSSProperties}>{w}{wi < linha.split(" ").length - 1 ? " " : ""}</span>)}
          {li < partes.length - 1 && <br />}
        </span>
      ))}
    </Tag>
  );
}

export function Cabeca({ titulo, sub, direita }: { titulo: string; sub?: ReactNode; direita?: ReactNode }) {
  return (
    <div className="cabeca">
      <div><Titulo texto={titulo} />{sub && <p className="sub">{sub}</p>}</div>
      {direita && <div className="linha quebra" style={{ animation: "sobe .7s var(--sai) .3s both" }}>{direita}</div>}
    </div>
  );
}

export function Entra({ i = 0, className = "", children, como: Tag = "div", rotulo, estilo }: { i?: number; className?: string; children: ReactNode; como?: "div" | "section"; rotulo?: string; estilo?: React.CSSProperties }) {
  return <Tag className={`entra ${className}`} style={{ "--i": i, ...estilo } as React.CSSProperties} aria-label={rotulo}>{children}</Tag>;
}

export function CabCard({ titulo, direita, rotulo }: { titulo: ReactNode; direita?: ReactNode; rotulo?: string }) {
  return <div className="cab-card">{rotulo ? <div className="rotulo">{rotulo}</div> : <h2 className="h">{titulo}</h2>}{direita}</div>;
}

export function LinkMais({ para, children = "Ver tudo" }: { para: string; children?: ReactNode }) {
  return <Link para={para} className="linha" estilo={{ gap: 2, fontSize: 12.5, fontWeight: 600, textDecoration: "none", minHeight: 32 }}>{children}<Icone nome="seta" tam={14} /></Link>;
}

/** Trilho segmentado tátil: a pílula branca desliza até a opção escolhida. */
export function Segmentado<T extends string>({ opcoes, valor, aoMudar, rotulo }: { opcoes: { valor: T; rotulo: ReactNode }[]; valor: T; aoMudar: (v: T) => void; rotulo: string }) {
  const id = useId();
  return (
    <div className="segmentado" role="tablist" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" role="tab" aria-selected={o.valor === valor} onClick={() => aoMudar(o.valor)}>
          {o.valor === valor && <motion.span layoutId={`seg-${id}`} className="marcador" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
          <span>{o.rotulo}</span>
        </button>
      ))}
    </div>
  );
}

/** Anel de medida: número fino no centro e o arco desenhado na entrada. */
export function Anel({ pct, centro, legenda, tam = 96, cor = "var(--texto)", trilho = "rgba(30,29,26,.10)", escuro, largura = 6 }: { pct: number; centro: ReactNode; legenda?: ReactNode; tam?: number; cor?: string; trilho?: string; escuro?: boolean; largura?: number }) {
  const r = tam / 2 - largura;
  const circ = 2 * Math.PI * r;
  const [v, setV] = useState(reduzido() ? pct : 0);
  useEffect(() => { const t = setTimeout(() => setV(pct), 350); return () => clearTimeout(t); }, [pct]);
  return (
    <div className="anel" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, minWidth: 0 }}>
      <span style={{ position: "relative", width: tam, height: tam, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        <svg aria-hidden="true" width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
          <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={trilho} strokeWidth={largura} />
          <circle className="valor" cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={cor} strokeWidth={largura} strokeLinecap="round" strokeDasharray={`${(circ * Math.max(0.5, Math.min(100, v))) / 100} ${circ}`} />
        </svg>
        <span className="num" style={{ position: "relative", fontSize: Math.round(tam * 0.27), fontWeight: 300, letterSpacing: "-.03em", color: escuro ? "var(--card)" : "var(--texto)" }}>{centro}</span>
      </span>
      {legenda && <span style={{ fontSize: 12, color: escuro ? "var(--card)" : "var(--sec)", textAlign: "center" }}>{legenda}</span>}
    </div>
  );
}

/** Número em matriz de pontos (dígitos 5×7). Na troca de valor, cada ponto acende ou apaga sozinho. */
export function Pontos({ texto, altura = 46, cor = "var(--texto)", rotulo }: { texto: string; altura?: number; cor?: string; rotulo?: string }) {
  const [montado, setMontado] = useState(reduzido());
  useEffect(() => { const t = requestAnimationFrame(() => requestAnimationFrame(() => setMontado(true))); return () => cancelAnimationFrame(t); }, []);
  const passo = altura / 7, r = passo * 0.36;
  const celulas: { k: string; x: number; y: number; on: boolean; d: number }[] = [];
  let x = 0;
  [...texto].forEach((ch, pos) => {
    const g = DIGITOS[ch];
    if (!g) { x += 3; return; }
    g.forEach((linha, li) => [...linha].forEach((b, ci) => celulas.push({ k: `${pos}-${li}-${ci}`, x: (x + ci) * passo + passo / 2, y: li * passo + passo / 2, on: b === "1", d: (pos * 35 + li * 5 + ci) * 6 })));
    x += g[0].length + 1;
  });
  const largura = Math.max(passo, (x - 1) * passo);
  return (
    <svg className="pontos" role="img" aria-label={rotulo ?? texto} width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} fill={cor} style={{ display: "block", overflow: "visible" }}>
      {celulas.map((c) => <circle key={c.k} cx={c.x} cy={c.y} r={r} className={c.on && montado ? "" : "apagado"} style={{ transitionDelay: `${c.d}ms` }} />)}
    </svg>
  );
}

/** Contador que rola: cada dígito é uma fita de 0 a 9 que desliza até o valor (mola). */
export function Rola({ valor, className = "", estilo }: { valor: string | number; className?: string; estilo?: React.CSSProperties }) {
  const texto = typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor;
  const [mostrar, setMostrar] = useState(reduzido() ? texto : texto.replace(/\d/g, "0"));
  useEffect(() => { const t = setTimeout(() => setMostrar(texto), 60); return () => clearTimeout(t); }, [texto]);
  const chars = [...texto];
  return (
    <span className={`num ${className}`} style={estilo} aria-label={texto} role="text">
      <span className="rola" aria-hidden="true">
        {chars.map((ch, i) => {
          const alvo = mostrar[i] ?? ch;
          if (!/\d/.test(ch)) return <span key={`${i}${ch}`} className="fixo">{ch}</span>;
          const d = /\d/.test(alvo) ? Number(alvo) : 0;
          return (
            <span key={`${chars.length}-${i}`} style={{ display: "inline-block", overflow: "hidden", height: "1em" }}>
              <span className="fita" style={{ transform: `translateY(${-d}em)`, transitionDelay: `${(chars.length - i) * 40}ms` }}>
                {Array.from({ length: 10 }, (_, n) => <span key={n}>{n}</span>)}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

export function Trilho({ pct, i = 0, cor }: { pct: number; i?: number; cor?: string }) {
  return <span className="trilho" aria-hidden="true"><span style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: cor, "--i": i } as React.CSSProperties} /></span>;
}

export function Carregando({ altura = 320 }: { altura?: number }) {
  return <div className="vidro" aria-busy="true" style={{ minHeight: altura, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--sec)", fontSize: 13 }}>Carregando…</div>;
}

export function Falha({ texto, tentar }: { texto: string; tentar?: () => void }) {
  return <div className="vidro linha quebra" role="alert" style={{ justifyContent: "space-between" }}><span>{texto}</span>{tentar && <Botao aoClicar={tentar}>Tentar de novo</Botao>}</div>;
}

// ---------------------------------------------------------------- avisos
type Aviso = { id: number; texto: string };
let avisos: Aviso[] = [];
const ouvAviso = new Set<() => void>();
export function avisar(texto: string) {
  const id = Date.now() + Math.random();
  avisos = [...avisos.slice(-2), { id, texto }];
  ouvAviso.forEach((f) => f());
  setTimeout(() => { avisos = avisos.filter((a) => a.id !== id); ouvAviso.forEach((f) => f()); }, 3200);
}
export function Avisos() {
  const lista = useSyncExternalStore((f) => { ouvAviso.add(f); return () => { ouvAviso.delete(f); }; }, () => avisos);
  return (
    <div className="avisos" role="status" aria-live="polite">
      <AnimatePresence>
        {lista.map((a) => (
          <motion.div key={a.id} className="aviso" initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}>
            <span className="icone-ok"><Icone nome="check" tam={16} largura={2.2} /></span>{a.texto}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- folha que sobe (ficha do aluno, formulários)
export function Folha({ aberta, aoFechar, rotulo, children, largura }: { aberta: boolean; aoFechar: () => void; rotulo: string; children: ReactNode; largura?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const antes = useRef<Element | null>(null);
  const arrasto = useDragControls();
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  useLayoutEffect(() => {
    if (!aberta) return;
    antes.current = document.activeElement;
    const t = setTimeout(() => ref.current?.focus(), 30);
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") fechar.current(); };
    addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); removeEventListener("keydown", tecla); document.body.style.overflow = ""; (antes.current as HTMLElement | null)?.focus?.(); };
  }, [aberta]);
  return (
    <AnimatePresence>
      {aberta && (
        <>
          <motion.div key="veu" className="veu" onClick={aoFechar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
          <motion.div
            key="folha" ref={ref} className="folha" role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1}
            style={largura ? { width: `min(${largura}px, 100vw)` } : undefined}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 34, mass: 0.9 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 0.7 }} dragListener={false} dragControls={arrasto}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) aoFechar(); }}
          >
            <div className="folha-alca" aria-hidden="true" onPointerDown={(e) => arrasto.start(e)} />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
