// Casca das telas: foto da academia ao fundo, painel de vidro, menu com a pílula escura que desliza,
// controles em pílulas no alto e, no celular, a barra inferior. O app do aluno tem a sua própria casca.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { api, dadosMudaram, garantirSessao, useApi } from "./base/api";
import { ir } from "./base/rota";
import { Avatar, Botao, Circulo, Folha, Icone, Link, TresPontos, avisar } from "./base/ui";
import type { NomeIcone } from "./base/glifos";

export const MENU: { chave: string; nome: string; para: string; icone: NomeIcone }[] = [
  { chave: "hoje", nome: "Hoje", para: "/", icone: "hoje" },
  { chave: "alunos", nome: "Alunos", para: "/alunos", icone: "alunos" },
  { chave: "aulas", nome: "Aulas", para: "/aulas", icone: "aulas" },
  { chave: "lembretes", nome: "Lembretes", para: "/lembretes", icone: "lembretes" },
  { chave: "planos", nome: "Planos e cobrança", para: "/planos", icone: "planos" },
  { chave: "avaliacoes", nome: "Avaliações", para: "/avaliacoes", icone: "avaliacoes" },
  { chave: "treinos", nome: "Treinos", para: "/treinos", icone: "treinos" },
];

export function Fundo() {
  return <div className="fundo" aria-hidden="true"><img src="/imagens/capa-treino.jpg" alt="" fetchPriority="high" /></div>;
}

type Hoje = { ativos: number; aulas: unknown[]; sumidos: { total: number }; renovacoes: { semana: number }; avaliacoes: unknown[]; aberta: boolean; hora: string };

function Menu({ ativo }: { ativo: string }) {
  const { dados } = useApi<Hoje>("/hoje");
  const cont: Record<string, string | null> = dados
    ? { alunos: String(dados.ativos), aulas: `${dados.aulas.length} hoje`, lembretes: String(dados.sumidos.total + dados.renovacoes.semana), avaliacoes: dados.avaliacoes.length ? `${dados.avaliacoes.length} hoje` : null }
    : {};
  return (
    <nav className="menu" aria-label="Áreas do painel">
      <Link para="/" className="marca" rotulo="Academia Norte, início"><span className="marca-ponto" aria-hidden="true" /><span>Academia Norte</span></Link>
      {MENU.map((m) => (
        <Link key={m.chave} para={m.para} className="menu-item" atual={m.chave === ativo} rotulo={m.nome}>
          {m.chave === ativo && <span className="pilula-ativa" aria-hidden="true" />}
          <Icone nome={m.icone} tam={19} /><span className="rot">{m.nome}</span>
          {cont[m.chave] && <span className="cont num">{cont[m.chave]}</span>}
        </Link>
      ))}
      <div className="perfil">
        <Avatar nome="Rafa Souza" tam={56} i={0} />
        <b>Rafa Souza</b><small>Gerente da unidade</small>
        <div className="perfil-acoes">
          <Botao para="/app" rotulo="Ver o app do aluno"><Icone nome="perfil" tam={17} /><span className="rot">App do aluno</span></Botao>
        </div>
      </div>
    </nav>
  );
}

/** Opções da demonstração: app do aluno, momento guiado e recomeçar os dados. */
export function MenuDemo({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [expira, setExpira] = useState<number | null>(null);
  useEffect(() => { if (aberto) garantirSessao().then((s: any) => setExpira(s?.expira ?? null)); }, [aberto]);
  const recomecar = async () => {
    setOcupado(true);
    try { await api("/recomecar", { corpo: {} }); dadosMudaram(); avisar("Dados de exemplo restaurados"); aoFechar(); }
    catch { avisar("Não deu para recomeçar agora"); }
    finally { setOcupado(false); }
  };
  const horas = expira ? Math.max(1, Math.round((expira - Date.now()) / 3600_000)) : 24;
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} rotulo="Sobre esta demonstração" largura={560}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 6 }}>
        <div className="rotulo">Demonstração</div>
        <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: "-.04em", lineHeight: 1 }}>Teste à vontade</h2>
        <p className="sec" style={{ fontSize: 14, lineHeight: 1.5 }}>
          Este sistema é uma demonstração da CRIVO com dados de exemplo. Tudo o que você fizer aqui (check-ins, reservas, pagamentos, lembretes) fica salvo só para você por mais {horas} {horas === 1 ? "hora" : "horas"}. O relógio da academia começa às 18h40, o horário mais cheio. Nenhuma mensagem é enviada de verdade.
        </p>
        <div className="g" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
          <Botao para="/momento" grande><Icone nome="zap" tam={18} />Ver o momento guiado</Botao>
          <Botao para="/app" grande><Icone nome="perfil" tam={18} />Abrir o app do aluno</Botao>
        </div>
        <Botao tipo="escuro" grande aoClicar={recomecar} desativado={ocupado}>{ocupado ? "Recomeçando…" : "Recomeçar com os dados de exemplo"}</Botao>
      </div>
    </Folha>
  );
}

function Controles() {
  const { dados } = useApi<Hoje>("/hoje");
  const [demo, setDemo] = useState(false);
  const [busca, setBusca] = useState(() => new URLSearchParams(location.search).get("busca") ?? "");
  const enviar = (e: React.FormEvent) => { e.preventDefault(); ir(`/alunos${busca.trim() ? `?busca=${encodeURIComponent(busca.trim())}` : ""}`); };
  return (
    <div className="controles">
      <div className="grupo-pilula">
        <Link para="/aulas" className="linha" estilo={{ gap: 10, paddingRight: 12, textDecoration: "none", fontSize: 13, fontWeight: 600 }}>
          <span className="icone-escuro"><Icone nome="aulas" tam={18} /></span>Hoje
        </Link>
        <span className="linha" style={{ gap: 8, padding: "0 14px 0 10px", minHeight: 40, borderRadius: 999, background: "rgba(255,255,255,.6)", fontSize: 12, lineHeight: 1.15, whiteSpace: "nowrap" }}>
          <Icone nome="relogio" tam={18} />
          <span><b style={{ fontSize: 13 }}>{dados ? (dados.aberta ? "Aberta" : "Fechada") : "Aberta"}</b><br /><span className="sec num">{dados ? `agora, ${dados.hora}` : "06h às 23h"}</span></span>
        </span>
      </div>
      <form className="busca" role="search" onSubmit={enviar}>
        <span className="icone-escuro"><Icone nome="busca" tam={18} /></span>
        <input type="search" aria-label="Buscar aluno" placeholder="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </form>
      <Circulo icone="sino" rotulo="Lembretes para hoje" escuro para="/lembretes" ponto={!!dados && dados.sumidos.total > 0} tam={50} />
      <Circulo rotulo="Sobre a demonstração" tam={50} aoClicar={() => setDemo(true)}><TresPontos /></Circulo>
      <MenuDemo aberto={demo} aoFechar={() => setDemo(false)} />
    </div>
  );
}

const ABAS: { chave: string; nome: string; para: string; icone: NomeIcone }[] = [
  { chave: "hoje", nome: "Hoje", para: "/", icone: "hoje" },
  { chave: "alunos", nome: "Alunos", para: "/alunos", icone: "alunos" },
  { chave: "aulas", nome: "Aulas", para: "/aulas", icone: "aulas" },
  { chave: "lembretes", nome: "Lembretes", para: "/lembretes", icone: "lembretes" },
];

function AbasCelular({ ativo }: { ativo: string }) {
  const [mais, setMais] = useState(false);
  const outros = MENU.filter((m) => !ABAS.some((a) => a.chave === m.chave));
  const noMais = outros.some((o) => o.chave === ativo);
  return (
    <>
      <nav className="abas" aria-label="Áreas do painel">
        {ABAS.map((a) => <Link key={a.chave} para={a.para} atual={a.chave === ativo} rotulo={a.nome}><Icone nome={a.icone} tam={21} /><span aria-hidden="true">{a.nome}</span></Link>)}
        <button type="button" aria-current={noMais ? "page" : undefined} onClick={() => setMais(true)}><TresPontos /><span>Mais</span></button>
      </nav>
      <Folha aberta={mais} aoFechar={() => setMais(false)} rotulo="Mais áreas">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {outros.map((o) => (
            <button key={o.chave} type="button" className="botao grande cheio" style={{ justifyContent: "flex-start" }} onClick={() => { setMais(false); ir(o.para); }}>
              <Icone nome={o.icone} tam={19} />{o.nome}
            </button>
          ))}
          <button type="button" className="botao grande cheio" style={{ justifyContent: "flex-start" }} onClick={() => { setMais(false); ir("/momento"); }}><Icone nome="zap" tam={19} />Momento guiado</button>
          <button type="button" className="botao grande cheio" style={{ justifyContent: "flex-start" }} onClick={() => { setMais(false); ir("/app"); }}><Icone nome="perfil" tam={19} />App do aluno</button>
        </div>
      </Folha>
    </>
  );
}

export function CascaPainel({ ativo, migalha, children }: { ativo: string; migalha: { rotulo: string; para?: string }[]; children: ReactNode }) {
  return (
    <div className="moldura">
      <div className="painel">
        <Menu ativo={ativo} />
        <main className="principal" id="conteudo">
          <header className="topo">
            <nav className="migalha" aria-label="Você está em">
              {migalha.map((m, i) => (
                <span key={i} className="linha" style={{ gap: 6 }}>
                  {i > 0 && <span aria-hidden="true" style={{ color: "var(--ter)" }}>/</span>}
                  {i === migalha.length - 1 ? <b>{m.rotulo}</b> : <Link para={m.para ?? "/"}>{m.rotulo}</Link>}
                </span>
              ))}
            </nav>
            <Controles />
          </header>
          {children}
        </main>
      </div>
      <AbasCelular ativo={ativo} />
    </div>
  );
}

// ---------------------------------------------------------------- app do aluno
const MENU_APP: { chave: string; nome: string; para: string; icone: NomeIcone }[] = [
  { chave: "inicio", nome: "Início", para: "/app", icone: "hoje" },
  { chave: "aulas", nome: "Aulas", para: "/app/aulas", icone: "aulas" },
  { chave: "treino", nome: "Meu treino", para: "/app/treino", icone: "treinos" },
];

export function CascaApp({ ativo, children }: { ativo: string; children: ReactNode }) {
  const [demo, setDemo] = useState(false);
  return (
    <div className="moldura">
      <div className="painel app">
        <header className="app-topo topo">
          <Link para="/app" className="marca" rotulo="Academia Norte, início do app" estilo={{ padding: 0, flex: "1 1 160px", minHeight: 44 }}><span className="marca-ponto" aria-hidden="true" /><span>Academia Norte</span></Link>
          <nav className="app-nav" aria-label="Área do aluno">
            {MENU_APP.map((m) => (
              <Link key={m.chave} para={m.para} atual={m.chave === ativo} rotulo={m.nome}>
                {m.chave === ativo && <span className="pilula-ativa" aria-hidden="true" />}
                <Icone nome={m.icone} tam={18} /><span>{m.nome}</span>
              </Link>
            ))}
          </nav>
          <div className="linha" style={{ flex: "1 1 160px", justifyContent: "flex-end" }}>
            <Botao para="/" className="so-pc"><Icone nome="voltar" tam={16} />Painel da academia</Botao>
            <Circulo rotulo="Sobre a demonstração" aoClicar={() => setDemo(true)}><TresPontos /></Circulo>
            <span className="linha" style={{ gap: 10, padding: "4px 14px 4px 4px", borderRadius: 999, background: "rgba(255,255,255,.55)", boxShadow: "var(--vidro-borda)" }}>
              <Avatar nome="Lucas Ferreira" tam={38} i={0} /><b style={{ fontSize: 13.5 }}>Lucas</b>
            </span>
          </div>
        </header>
        <main className="principal" id="conteudo">{children}</main>
      </div>
      <nav className="abas" aria-label="Área do aluno">
        {MENU_APP.map((m) => <Link key={m.chave} para={m.para} atual={m.chave === ativo} rotulo={m.nome}><Icone nome={m.icone} tam={21} /><span aria-hidden="true">{m.nome}</span></Link>)}
        <Link para="/" rotulo="Painel da academia"><Icone nome="voltar" tam={21} /><span aria-hidden="true">Painel</span></Link>
      </nav>
      <MenuDemo aberto={demo} aoFechar={() => setDemo(false)} />
    </div>
  );
}

/** Popover simples de vidro (usado em "mais opções" de listas). */
export function Popover({ aberto, aoFechar, children }: { aberto: boolean; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) aoFechar(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); };
    setTimeout(() => addEventListener("click", fora));
    addEventListener("keydown", esc);
    return () => { removeEventListener("click", fora); removeEventListener("keydown", esc); };
  }, [aberto, aoFechar]);
  return (
    <AnimatePresence>
      {aberto && (
        <motion.div ref={ref} className="vidro solido" role="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 20, padding: 8, minWidth: 220, display: "flex", flexDirection: "column", gap: 4 }}
          initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }} transition={{ type: "spring", stiffness: 500, damping: 34 }}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
