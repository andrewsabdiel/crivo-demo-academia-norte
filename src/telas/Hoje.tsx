// Hoje: visão do dia. Agenda em pílulas (brilho de vidro), ocupação ao vivo (aura que condensa),
// destaque escuro, "para resolver" com a ação principal, faixa de números (onda de pulso) e áreas da academia.
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { CardFx } from "../base/CardFx";
import { curva } from "../base/grafico";
import { dataLonga, horaCurta, plural, primeiroNome, reais } from "../base/formato";
import { ir } from "../base/rota";
import { Avatar, Botao, Cabeca, Carregando, Chip, Circulo, Entra, Falha, Icone, Link, LinkMais, Pilha, Pontos, Rola, TresPontos, Trilho, avisar } from "../base/ui";

type Aula = { id: number; nome: string; professor: string; sala: string; hora: string; duracao: number; vagas: number; reservas: number; estado: "passou" | "agora" | "proxima" };
type Hoje = {
  agora: number; hoje: string; hora: string; aberta: boolean;
  ocupacao: { noSalao: number; capacidade: number; pct: number; porHora: number[]; passada: number[]; pico: number };
  checkins: { hoje: number; ontem: number; ultimos: { aluno_id: number; nome: string; em: number }[] };
  ativos: number;
  sumidos: { total: number; ids: number[]; lista: { id: number; nome: string; dias: number }[] };
  renovacoes: { semana: number; atrasados: number; valorAtraso: number };
  aulas: Aula[];
  avaliacoes: { id: number; aluno_id: number; nome: string; hora: string }[];
  recebidoMes: number;
  destaque: { modalidade: string; pct: number; n: number } | null;
  areas: { nome: string; agora: number; equipe: string }[];
};

export function TelaHoje() {
  const { dados, erro, recarregar } = useApi<Hoje>("/hoje");
  const saudacao = dados ? (Number(dados.hora.slice(0, 2)) < 12 ? "Bom dia" : Number(dados.hora.slice(0, 2)) < 18 ? "Boa tarde" : "Boa noite") : "";
  return (
    <>
      <Cabeca titulo={"Visão\ndo dia"} sub={dados ? `${dataLonga(dados.hoje)} · ${saudacao}, Rafa` : " "} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={520} /> : (
        <>
          <div className="g hoje-l1" style={{ marginBottom: 16 }}>
            <Agenda d={dados} />
            <Ocupacao d={dados} />
            <Destaque d={dados} />
          </div>
          <div className="g hoje-l2">
            <Resolver d={dados} />
            <div className="col">
              <Numeros d={dados} />
              <Areas d={dados} />
            </div>
          </div>
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------- agenda
function Agenda({ d }: { d: Hoje }) {
  type Item = { hora: string; nome: string; det: string; tipo: "aula" | "lotada" | "avaliacao"; pessoas: string[]; para: string };
  const itens: Item[] = [
    ...d.aulas.filter((a) => a.estado !== "passou").map((a) => ({
      hora: a.hora, nome: a.nome, det: `${a.reservas}/${a.vagas}`, tipo: (a.reservas >= a.vagas ? "lotada" : "aula") as Item["tipo"],
      pessoas: [a.professor], para: "/aulas",
    })),
    ...d.avaliacoes.map((v) => ({ hora: v.hora, nome: "Avaliação", det: primeiroNome(v.nome), tipo: "avaliacao" as const, pessoas: [v.nome, "Bruno Reis"], para: "/avaliacoes" })),
  ].sort((a, b) => a.hora.localeCompare(b.hora)).slice(0, 5);
  const horaAgora = Number(d.hora.slice(0, 2)), minAgora = Number(d.hora.slice(3, 5));
  return (
    <CardFx efeito="vidro" opac={0.42} rotulo="Agenda de hoje" atraso={0}>
      <div className="cab-card">
        <h2 className="h">Agenda · agora {d.hora}</h2>
        <LinkMais para="/aulas">Grade da semana</LinkMais>
      </div>
      {itens.length === 0 && <p className="sec" style={{ fontSize: 13.5, padding: "20px 0" }}>Nenhuma aula ou avaliação até o fim do dia.</p>}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {itens.map((it, i) => {
          const h = Number(it.hora.slice(0, 2)), m = Number(it.hora.slice(3, 5));
          const desl = 4 + (m / 60) * 28 + (i % 2) * 6;
          const agoraAqui = h === horaAgora;
          const cores = it.tipo === "aula" ? { bg: "var(--texto)", fg: "var(--card)", sub: "var(--sobre-escuro-2)", anel: "var(--texto)" }
            : it.tipo === "lotada" ? { bg: "var(--acento)", fg: "var(--texto)", sub: "var(--acento-texto)", anel: "var(--acento)" }
            : { bg: "rgba(255,255,255,.92)", fg: "var(--texto)", sub: "var(--ter)", anel: "#fff" };
          return (
            <div key={`${it.hora}${it.nome}${i}`} className="linha" style={{ gap: 8, height: 52 }}>
              <span className="num sec" style={{ width: 38, flex: "none", fontSize: 12 }}>{horaCurta(it.hora)}</span>
              <div style={{ position: "relative", flex: 1, height: "100%", borderTop: "1px dashed rgba(30,29,26,.12)" }}>
                <a href={it.para} onClick={(e) => { e.preventDefault(); ir(it.para); }} className="agenda-pilula"
                  style={{ left: `${desl}%`, background: cores.bg, color: cores.fg, animationDelay: `${300 + i * 90}ms` }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {it.nome} <span style={{ fontWeight: 500, color: cores.sub }}>· {it.det}{it.tipo === "lotada" ? " · lotada" : ""}</span>
                  </span>
                  <Pilha nomes={it.pessoas} tam={28} anel={cores.anel} />
                </a>
                {agoraAqui && (
                  <span aria-label={`Agora, ${d.hora}`} style={{ position: "absolute", zIndex: 0, left: 0, right: 0, top: `${(minAgora / 60) * 100}%`, height: 2, background: "var(--acento)", borderRadius: 2 }}>
                    <span className="num" style={{ position: "absolute", right: 0, top: -9, fontSize: 10.5, fontWeight: 700, color: "var(--acento-texto)", background: "var(--acento-suave)", padding: "2px 6px", borderRadius: 999 }}>{d.hora}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="linha quebra" style={{ gap: 16, marginTop: 14, fontSize: 12, color: "var(--sec)" }}>
        {([["Aula com vaga", "var(--texto)"], ["Lotada", "var(--acento)"], ["Avaliação", "#fff"]] as const).map(([t, c]) => (
          <span key={t} className="linha" style={{ gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: c, boxShadow: "inset 0 0 0 1px rgba(30,29,26,.18)" }} />{t}</span>
        ))}
      </div>
    </CardFx>
  );
}

// ---------------------------------------------------------------- ocupação
function Ocupacao({ d }: { d: Hoje }) {
  const o = d.ocupacao;
  const ate = Math.max(1, Math.min(18, Number(d.hora.slice(0, 2)) - 6 + 1));
  const hoje = o.porHora.slice(0, ate), passada = o.passada;
  const max = Math.max(1, ...hoje, ...passada);
  const W = 200, H = 70;
  const ultimoX = ate === 1 ? 0 : ((ate - 1) / 17) * W;
  const ultimoY = H - 4 - ((hoje[hoje.length - 1] ?? 0) / max) * (H - 8);
  const total = d.areas.reduce((s, a) => s + a.agora, 0) || 1;
  return (
    <CardFx efeito="condensa" rotulo="Ocupação agora" atraso={140}>
      <div className="linha entre"><h2 className="h">Ocupação agora</h2><Chip tipo="aura">Ao vivo</Chip></div>
      <div style={{ margin: "16px 0 2px" }}><Pontos texto={`${o.pct}%`} altura={46} rotulo={`${o.pct} por cento`} /></div>
      <p style={{ marginTop: 8, fontSize: 12.5 }}><b>{plural(o.noSalao, "pessoa", "pessoas")} no salão.</b> Pico costuma ser às {o.pico}h.</p>
      <svg role="img" aria-label="Check-ins por hora: hoje e a mesma semana passada" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: "100%", height: 78, display: "block", overflow: "visible", margin: "12px 0 8px" }}>
        <path d={curva(passada, W, H, max)} fill="none" stroke="rgba(30,29,26,.35)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="desenha" />
        <path d={curva(hoje, ultimoX || 1, H, max)} fill="none" stroke="var(--texto)" strokeWidth={2} vectorEffect="non-scaling-stroke" className="desenha" />
        <circle cx={ultimoX} cy={ultimoY} r={4.5} fill="var(--texto)" />
      </svg>
      <div className="linha" style={{ gap: 12, fontSize: 11, marginBottom: 6 }}><span>— hoje</span><span style={{ opacity: 0.6 }}>— mesmo dia, semana passada</span></div>
      <div style={{ marginTop: "auto" }}>
        {d.areas.map((a, i) => (
          <div key={a.nome} className="linha" style={{ gap: 8, padding: "5px 0", fontSize: 13 }}>
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: ["var(--texto)", "rgba(30,29,26,.45)", "#fff"][i] }} />
            <span style={{ flex: 1 }}>{a.nome}</span><b className="num" style={{ fontWeight: 600 }}>{Math.round((a.agora / total) * 100)}%</b>
          </div>
        ))}
      </div>
    </CardFx>
  );
}

// ---------------------------------------------------------------- destaque escuro
function Destaque({ d }: { d: Hoje }) {
  const mod = d.destaque ? d.destaque.modalidade.charAt(0).toUpperCase() + d.destaque.modalidade.slice(1) : "Musculação";
  return (
    <Entra i={2} como="section" className="escuro" rotulo="Mais procurado hoje" estilo={{ display: "flex", flexDirection: "column", gap: 12, padding: 18 }}>
      <div className="linha entre"><h2 className="h">Mais procurado hoje</h2><Circulo icone="seta" rotulo="Abrir treinos" escuro tam={32} para="/treinos" /></div>
      <div style={{ position: "relative", flex: 1, minHeight: 150, borderRadius: 18, overflow: "hidden" }}>
        <img src="/imagens/capa-treino.jpg" alt="Aluno ajustando a munhequeira ao lado do rack" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "72% 40%" }} />
        <span style={{ position: "absolute", left: 10, bottom: 10, fontSize: 11.5, fontWeight: 700, padding: "6px 10px", borderRadius: 999, color: "var(--texto)", background: "rgba(255,255,255,.72)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
          <Rola valor={d.checkins.hoje} /> check-ins hoje
        </span>
      </div>
      <div><b style={{ fontSize: 14, fontWeight: 600 }}>{mod} · {d.destaque?.pct ?? 0}% dos check-ins</b><br /><small>Treino A de peito, ombro e tríceps é o mais montado</small></div>
      <div className="linha" style={{ paddingTop: 12, borderTop: "1px solid rgba(254,253,249,.14)" }}>
        <Pilha nomes={["Bruno Reis", "Camila Alves"]} tam={30} />
        <span style={{ fontSize: 12.5, lineHeight: 1.3 }}><b style={{ fontWeight: 600 }}>Bruno Reis</b><br /><small>ajustou 3 cargas do Lucas por causa do ombro</small></span>
      </div>
    </Entra>
  );
}

// ---------------------------------------------------------------- para resolver
function Resolver({ d }: { d: Hoje }) {
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const itens = [
    { icone: "alunos" as const, t: `${plural(d.sumidos.total, "aluno sumido", "alunos sumidos")}`, s: "10 dias ou mais sem check-in", critico: true, para: "/lembretes" },
    { icone: "planos" as const, t: `${plural(d.renovacoes.semana, "plano vence", "planos vencem")} na semana`, s: d.renovacoes.atrasados ? `${d.renovacoes.atrasados} em atraso · ${reais(d.renovacoes.valorAtraso)}` : "nenhum em atraso", critico: false, para: "/planos" },
    { icone: "avaliacoes" as const, t: d.avaliacoes.length ? `${plural(d.avaliacoes.length, "avaliação", "avaliações")} hoje` : "Sem avaliações hoje", s: d.avaliacoes.length ? d.avaliacoes.map((v) => horaCurta(v.hora)).join(" e ") + ", com Bruno" : "agenda da semana", critico: false, para: "/avaliacoes" },
    { icone: "lembretes" as const, t: "Momento guiado", s: "a aluna sumida volta", critico: false, para: "/momento" },
  ];
  const lembrar = async () => {
    setOcupado(true);
    try {
      await api("/lembretes", { corpo: { motivo: "sumido", alunos: d.sumidos.ids } });
      setEnviado(true); dadosMudaram();
      avisar(`${plural(d.sumidos.total, "lembrete pronto", "lembretes prontos")} para a recepção`);
    } catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <Entra i={3} como="section" className="vidro" rotulo="Para resolver hoje" estilo={{ display: "flex", flexDirection: "column", gap: 8, padding: 18 }}>
      <div className="linha entre" style={{ marginBottom: 6 }}><h2 className="h">Para resolver hoje</h2><Circulo icone="mais" rotulo="Cadastrar aluno" escuro tam={38} para="/alunos?novo=1" /></div>
      {itens.map((it) => (
        <Link key={it.t} para={it.para} className="linha resolver-item">
          <span style={{ width: 36, height: 36, flex: "none", borderRadius: 12, background: it.critico ? "var(--critico-suave)" : "rgba(255,255,255,.85)", color: it.critico ? "var(--critico)" : "var(--texto)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icone nome={it.icone} tam={18} /></span>
          <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 13.5, fontWeight: 600 }}>{it.t}</span><span style={{ fontSize: 11.5, color: "var(--ter)" }}>{it.s}</span></span>
          <Icone nome="seta" tam={15} cor="var(--ter)" />
        </Link>
      ))}
      <div style={{ marginTop: "auto", paddingTop: 6 }}>
        {enviado
          ? <Botao para="/lembretes" grande cheio><Icone nome="check" tam={18} />Ver as mensagens prontas</Botao>
          : <Botao tipo="principal" grande cheio aoClicar={lembrar} desativado={ocupado || !d.sumidos.total}><Icone nome="zap" tam={18} />{ocupado ? "Preparando…" : `Lembrar os ${d.sumidos.total} sumidos`}</Botao>}
      </div>
    </Entra>
  );
}

// ---------------------------------------------------------------- números (onda de pulso)
function Numeros({ d }: { d: Hoje }) {
  const delta = d.checkins.hoje - d.checkins.ontem;
  const nums = [
    { r: "Ativos", v: d.ativos, delta: "", frac: 82, cor: undefined },
    { r: "Check-ins", v: d.checkins.hoje, delta: `${delta >= 0 ? "+" : "−"}${Math.abs(delta)} que ontem`, frac: Math.min(100, (d.checkins.hoje / Math.max(1, d.ativos)) * 100), cor: undefined },
    { r: "Sumidos", v: d.sumidos.total, delta: "", frac: (d.sumidos.total / Math.max(1, d.ativos)) * 100 * 3, cor: "var(--critico)" },
    { r: "Renovações", v: d.renovacoes.semana, delta: "na semana", frac: (d.renovacoes.semana / Math.max(1, d.ativos)) * 100 * 3, cor: undefined },
  ];
  const spark = d.ocupacao.porHora.slice(0, Math.max(2, Number(d.hora.slice(0, 2)) - 5));
  return (
    <CardFx efeito="pulso" opac={0.4} rotulo="Números de hoje" atraso={300}>
      <div className="linha quebra" style={{ gap: "14px 24px" }}>
        <div className="linha" style={{ gap: 10, flex: "none" }}>
          <h2 style={{ fontSize: 22, fontWeight: 400, letterSpacing: "-.02em" }}>Hoje</h2>
          <span style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(255,255,255,.55)", boxShadow: "var(--vidro-borda)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Icone nome="alunos" tam={17} /></span>
        </div>
        <div style={{ flex: "1 1 360px", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))", gap: "12px 20px", minWidth: 0 }}>
          {nums.map((n, i) => (
            <div key={n.r} style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11.5, color: "var(--sec)" }}>{n.r}</div>
              <div className="linha" style={{ gap: 8, marginTop: 2 }}>
                <Rola valor={n.v} estilo={{ fontSize: 22, fontWeight: 400, letterSpacing: "-.02em", color: n.cor }} />
                <span style={{ flex: 1, minWidth: 24 }}><Trilho pct={n.frac} i={i} cor={n.cor} /></span>
              </div>
              {n.delta && <div className="num" style={{ fontSize: 11, color: "var(--sec)", marginTop: 2 }}>{n.delta}</div>}
            </div>
          ))}
        </div>
        <svg className="so-pc" role="img" aria-label="Check-ins por hora hoje" viewBox="0 0 110 40" style={{ width: 110, height: 40, flex: "none", overflow: "visible" }}>
          <path d={curva(spark, 104, 40)} fill="none" stroke="var(--sec)" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
          <circle cx={104} cy={40 - 4 - ((spark[spark.length - 1] ?? 0) / Math.max(1, ...spark)) * 32} r={4.5} fill="var(--acento)" stroke="var(--texto)" strokeWidth={1.6} />
        </svg>
      </div>
    </CardFx>
  );
}

// ---------------------------------------------------------------- áreas (card escuro em colunas)
function Areas({ d }: { d: Hoje }) {
  const total = d.areas.reduce((s, a) => s + a.agora, 0) || 1;
  const eq = [["Diego Martins", "Rafa Souza"], ["Bruno Reis", "Camila Alves"], ["Paula Teixeira", "Diego Martins"]];
  return (
    <Entra i={5} como="section" className="escuro" rotulo="Áreas e equipe">
      <img src="/imagens/capa-treino.jpg" alt="" aria-hidden="true" style={{ position: "absolute", right: "-6%", bottom: "-30%", width: "62%", opacity: 0.16, filter: "grayscale(1) blur(1px)", pointerEvents: "none" }} />
      <div className="linha entre" style={{ position: "relative", marginBottom: 16 }}><h2 className="h">Áreas e equipe agora</h2><Link para="/aulas" rotulo="Ver aulas" className="alvo" estilo={{ color: "var(--card)", width: 32, height: 32, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><TresPontos /></Link></div>
      <div className="areas">
        {d.areas.map((a, i) => (
          <div key={a.nome} className="area">
            <div className="linha entre" style={{ alignItems: "flex-start" }}>
              <div><b style={{ fontSize: 14, fontWeight: 600 }}>{a.nome}</b><br /><small>{a.equipe}</small></div>
              <Pilha nomes={eq[i]} tam={34} />
            </div>
            <div>
              <div className="linha entre" style={{ fontSize: 12, marginBottom: 6 }}><span>Agora</span><span className="num fraco">{Math.round((a.agora / total) * 100)}% do salão</span></div>
              <Trilho pct={(a.agora / total) * 100} i={i + 4} />
            </div>
            <div className="linha" style={{ gap: 6, fontSize: 12.5 }}><Icone nome="alunos" tam={17} /><b className="num" style={{ fontWeight: 500 }}><Rola valor={a.agora} /></b><small>{a.agora === 1 ? "pessoa treinando" : "pessoas treinando"}</small></div>
          </div>
        ))}
      </div>
      <div className="linha quebra" style={{ position: "relative", gap: 10, marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(254,253,249,.14)", fontSize: 12.5 }}>
        <span className="fraco">Últimos check-ins:</span>
        {d.checkins.ultimos.slice(0, 4).map((k) => <span key={k.em} className="linha" style={{ gap: 6 }}><Avatar nome={k.nome} tam={24} />{primeiroNome(k.nome)}</span>)}
      </div>
    </Entra>
  );
}
