// Alunos: bento com anéis da semana, novos e horário de pico; filtros em pílula deslizante, busca e tabela de vidro.
// A ficha do aluno sobe numa folha de vidro por cima da lista (a lista fica parada atrás, sem transição de tela).
import { useEffect, useMemo, useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { pulsar } from "../base/CardFx";
import { SITUACAO, dataLonga, diaMes, plural, primeiroNome, quandoFoi, reais, maiuscula } from "../base/formato";
import { ir, useParametro } from "../base/rota";
import { Anel, Avatar, Botao, Cabeca, Carregando, Chip, Circulo, Entra, Falha, Folha, Icone, Link, Pilha, Rola, Segmentado, avisar } from "../base/ui";

export const NOME_PLANO: Record<string, string> = { mensal: "Mensal", trimestral: "Trimestral", anual: "Anual" };
type Filtro = "todos" | "sumidos" | "vencendo" | "novos";
type Linha = { id: number; nome: string; modalidade: string; plano: string; dias: number | null; ultimo: number | null; situacao: string; restricao: string | null; vence: string | null; diasVence: number | null; desde: number };
type Lista = {
  contagem: Record<Filtro, number>; alunos: Linha[];
  semana: { vieramPct: number; sumidos: number; vencendo: number; total: number };
  pico: { de: number; ate: number; barras: number[] };
  novos: { total: number; nomes: string[] };
};

export function TelaAlunos({ ficha }: { ficha?: number }) {
  const buscaUrl = useParametro("busca") ?? "";
  const novoUrl = useParametro("novo") === "1";
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState(buscaUrl);
  const [termo, setTermo] = useState(buscaUrl);
  useEffect(() => { setBusca(buscaUrl); setTermo(buscaUrl); }, [buscaUrl]);
  useEffect(() => { const t = setTimeout(() => setTermo(busca), 220); return () => clearTimeout(t); }, [busca]);
  const { dados, erro, recarregar } = useApi<Lista>(`/alunos?filtro=${filtro}${termo.trim() ? `&busca=${encodeURIComponent(termo.trim())}` : ""}`);
  const [base, setBase] = useState<Lista | null>(null);
  useEffect(() => { if (dados && filtro === "todos" && !termo.trim()) setBase(dados); }, [dados, filtro, termo]);
  const resumo = base ?? dados;
  const [mostrar, setMostrar] = useState(16);
  useEffect(() => setMostrar(16), [filtro, termo]);
  const [novo, setNovo] = useState(false);
  useEffect(() => { if (novoUrl) setNovo(true); }, [novoUrl]);
  const fecharNovo = () => { setNovo(false); if (novoUrl) ir("/alunos", { substituir: true, transicao: false, rolar: false }); };

  return (
    <>
      <Cabeca titulo="Alunos" sub={resumo ? `${plural(resumo.semana.total, "aluno", "alunos")} · ${plural(resumo.semana.sumidos, "sumido", "sumidos")} · ${resumo.semana.vencendo} com plano vencendo` : " "}
        direita={<Botao tipo="escuro" aoClicar={() => setNovo(true)}><Icone nome="mais" tam={18} />Novo aluno</Botao>} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!resumo ? <Carregando altura={520} /> : (
        <>
          <div className="g alunos-bento" style={{ marginBottom: 16 }}>
            <Entra i={0} como="section" className="vidro" rotulo="Esta semana">
              <div className="cab-card"><h2 className="h">Esta semana</h2><Chip>{resumo.semana.total} alunos</Chip></div>
              <div className="aneis">
                <Anel pct={resumo.semana.vieramPct} centro={<b className="num">{resumo.semana.vieramPct}%</b>} legenda="vieram treinar" />
                <Anel pct={(resumo.semana.sumidos / resumo.semana.total) * 100} cor="var(--critico)" centro={<b className="num">{resumo.semana.sumidos}</b>} legenda="sumidos" />
                <Anel pct={(resumo.semana.vencendo / resumo.semana.total) * 100} cor="var(--acento)" centro={<b className="num">{resumo.semana.vencendo}</b>} legenda="plano vencendo" />
              </div>
            </Entra>
            <Entra i={1} como="section" className="escuro" rotulo="Novos do mês" estilo={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="linha entre"><h2 className="h">Novos do mês</h2><Circulo icone="filtro" rotulo="Filtrar os novos" escuro tam={32} aoClicar={() => setFiltro("novos")} /></div>
              <div className="linha" style={{ gap: 12, marginTop: "auto" }}>
                <Rola valor={resumo.novos.total} estilo={{ fontSize: 52, fontWeight: 300, letterSpacing: "-.04em", lineHeight: 1 }} />
                <span style={{ fontSize: 12.5, lineHeight: 1.35 }}>matrículas<br /><small>nos últimos 30 dias</small></span>
              </div>
              <div className="linha entre" style={{ paddingTop: 12, borderTop: "1px solid rgba(254,253,249,.14)" }}>
                <Pilha nomes={resumo.novos.nomes} tam={30} />
                <small>{resumo.novos.nomes.slice(0, 2).map(primeiroNome).join(", ")}{resumo.novos.total > 2 ? " e outros" : ""}</small>
              </div>
            </Entra>
            <Entra i={2} como="section" className="vidro" rotulo="Horário de pico">
              <div className="cab-card"><h2 className="h">Horário de pico</h2><Chip tipo="acento">{resumo.pico.de}h às {resumo.pico.ate}h</Chip></div>
              <div className="barras" aria-hidden="true">
                {resumo.pico.barras.map((v, i) => {
                  const h = i + 6, noPico = h >= resumo.pico.de && h < resumo.pico.ate;
                  return <span key={i} style={{ height: `${Math.max(6, v)}%`, background: noPico ? "var(--acento)" : "rgba(30,29,26,.78)", animationDelay: `${200 + i * 35}ms` }} />;
                })}
              </div>
              <div className="linha entre num fraco" style={{ fontSize: 11, marginTop: 6 }}><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
              <p className="sec" style={{ fontSize: 12, marginTop: 8 }}>Check-ins das últimas duas semanas, por hora.</p>
            </Entra>
          </div>

          <Entra i={3} como="section" className="vidro" rotulo="Lista de alunos" estilo={{ padding: 0, overflow: "hidden" }}>
            <div className="linha quebra entre lista-topo" style={{ padding: "16px 16px 8px", gap: 12 }}>
              <Segmentado<Filtro> rotulo="Filtrar alunos" valor={filtro} aoMudar={setFiltro} opcoes={[
                { valor: "todos", rotulo: <>Todos <span className="num fraco">{resumo.contagem.todos}</span></> },
                { valor: "sumidos", rotulo: <>Sumidos <span className="num fraco">{resumo.contagem.sumidos}</span></> },
                { valor: "vencendo", rotulo: <>Vencendo <span className="num fraco">{resumo.contagem.vencendo}</span></> },
                { valor: "novos", rotulo: <>Novos <span className="num fraco">{resumo.contagem.novos}</span></> },
              ]} />
              <label className="busca" style={{ flex: "0 1 260px" }}>
                <span className="icone-escuro" style={{ width: 34, height: 34 }}><Icone nome="busca" tam={16} /></span>
                <input type="search" aria-label="Buscar na lista" placeholder="Nome do aluno" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </label>
            </div>
            {!dados ? <div style={{ padding: 40, textAlign: "center" }} className="sec">Carregando…</div> : dados.alunos.length === 0 ? (
              <div style={{ padding: "36px 20px", textAlign: "center" }}>
                <p style={{ fontWeight: 600 }}>Ninguém encontrado</p>
                <p className="sec" style={{ fontSize: 13, marginTop: 4 }}>{termo ? `Nenhum aluno com "${termo}" neste filtro.` : "Nenhum aluno neste filtro agora."}</p>
                {termo && <div style={{ marginTop: 14 }}><Botao aoClicar={() => setBusca("")}>Limpar a busca</Botao></div>}
              </div>
            ) : (
              <table className="tabela alunos-tabela">
                <thead><tr><th>Aluno</th><th className="so-pc">Plano</th><th className="so-pc">Último treino</th><th>Situação</th><th aria-label="Abrir" /></tr></thead>
                <tbody>
                  {dados.alunos.slice(0, mostrar).map((a, i) => (
                    <tr key={a.id} className="linha-clicavel" style={{ animationDelay: `${Math.min(i, 12) * 28}ms` }}
                      onClick={() => ir(`/alunos/${a.id}${location.search}`, { transicao: false, rolar: false })}>
                      <td>
                        <span className="linha" style={{ gap: 10 }}>
                          <Avatar nome={a.nome} tam={34} />
                          <span style={{ minWidth: 0 }}>
                            <a href={`/alunos/${a.id}`} onClick={(e) => e.preventDefault()} style={{ fontWeight: 600, textDecoration: "none", display: "block" }}>{a.nome}</a>
                            <small className="fraco">{maiuscula(a.modalidade)}{a.restricao ? " · restrição" : ""}</small>
                          </span>
                        </span>
                      </td>
                      <td className="so-pc">{NOME_PLANO[a.plano] ?? a.plano}{a.vence && <small className="fraco" style={{ display: "block" }}>vence {diaMes(a.vence)}</small>}</td>
                      <td className="so-pc num">{a.dias === null ? "—" : a.dias === 0 ? "hoje" : a.dias === 1 ? "ontem" : `há ${a.dias} dias`}</td>
                      <td><Chip tipo={SITUACAO[a.situacao]?.tipo}>{SITUACAO[a.situacao]?.rotulo ?? a.situacao}</Chip></td>
                      <td style={{ width: 40 }}><Icone nome="seta" tam={16} cor="var(--ter)" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {dados && dados.alunos.length > mostrar && (
              <div style={{ padding: "6px 16px 16px", display: "flex", justifyContent: "center" }}>
                <Botao aoClicar={() => setMostrar((m) => m + 24)}>Mostrar mais {Math.min(24, dados.alunos.length - mostrar)} de {dados.alunos.length - mostrar}</Botao>
              </div>
            )}
          </Entra>
        </>
      )}

      <Folha aberta={ficha !== undefined} aoFechar={() => ir(`/alunos${location.search}`, { transicao: false, rolar: false })} rotulo="Ficha do aluno" largura={760}>
        {ficha !== undefined && <Ficha id={ficha} />}
      </Folha>
      <Folha aberta={novo} aoFechar={fecharNovo} rotulo="Cadastrar aluno" largura={520}>
        <NovoAluno aoFechar={fecharNovo} />
      </Folha>
    </>
  );
}

// ---------------------------------------------------------------- ficha
type Cob = { id: number; valor: number; vencimento: string; pago_em: number | null; forma: string | null };
type Ficha = {
  aluno: { id: number; nome: string; telefone: string | null; modalidade: string; plano: string; desde: number; restricao: string | null; objetivo: string | null; personal: string | null; nascimento: string | null };
  situacao: string; dias: number | null; ultimo: number | null; aberta: Cob | null; diasVence: number | null; agora: number;
  frequencia: { semanas: (boolean | null)[][]; porSemana: number; treinos12: number; sequencia: number; horario: string | null };
  avaliacoes: { id: number; data: string; hora: string; feita: number; peso: number | null; gordura: number | null; cintura: number | null }[];
  exercicios: unknown[]; reservas: { id: number; data: string; nome: string; hora: string; professor: string }[];
  cobrancas: Cob[];
};

function Ficha({ id }: { id: number }) {
  const { dados: f, erro, recarregar } = useApi<Ficha>(`/alunos/${id}`);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [restricao, setRestricao] = useState("");
  if (erro) return <div style={{ padding: 8 }}><Falha texto={erro} tentar={recarregar} /></div>;
  if (!f) return <div style={{ minHeight: 420, display: "grid", placeItems: "center" }} className="sec">Carregando a ficha…</div>;
  const a = f.aluno;
  const fazer = async (chave: string, acao: () => Promise<void>) => { setOcupado(chave); try { await acao(); } catch (e) { avisar((e as Error).message); } finally { setOcupado(null); } };
  const checkin = () => fazer("checkin", async () => {
    const r = await api<{ repetido: boolean; hora: string; checkinsHoje: number }>(`/alunos/${id}/checkin`, { metodo: "POST" });
    if (r.repetido) avisar(`${primeiroNome(a.nome)} já tinha feito check-in às ${r.hora.replace(":", "h")}`);
    else { pulsar(); avisar(`Check-in de ${primeiroNome(a.nome)} às ${r.hora.replace(":", "h")} · ${r.checkinsHoje} hoje`); }
    dadosMudaram();
  });
  const pagar = (cid: number) => fazer("pagar", async () => { await api(`/cobrancas/${cid}/pagar`, { corpo: { forma: "pix" } }); avisar("Pagamento registrado no Pix"); dadosMudaram(); });
  const lembrar = () => fazer("lembrar", async () => { await api("/lembretes", { corpo: { motivo: "sumido", aluno_id: id } }); avisar("Lembrete pronto na aba Lembretes"); dadosMudaram(); });
  const salvarRestricao = () => fazer("restricao", async () => { await api(`/alunos/${id}`, { metodo: "PATCH", corpo: { restricao } }); setEditando(false); avisar("Restrição salva"); dadosMudaram(); });
  const sit = SITUACAO[f.situacao];
  const feitas = f.avaliacoes.filter((v) => v.feita);
  const marcada = f.avaliacoes.find((v) => !v.feita);
  return (
    <div className="ficha">
      <div className="linha quebra" style={{ gap: 14, alignItems: "flex-start" }}>
        <Avatar nome={a.nome} tam={64} />
        <div style={{ flex: "1 1 220px", minWidth: 0 }}>
          <div className="linha quebra" style={{ gap: 8 }}><h2 style={{ fontSize: 28, fontWeight: 400, letterSpacing: "-.03em" }}>{a.nome}</h2><Chip tipo={sit?.tipo}>{sit?.rotulo}</Chip></div>
          <p className="sec" style={{ fontSize: 13, marginTop: 4 }}>{maiuscula(a.modalidade)} · plano {(NOME_PLANO[a.plano] ?? a.plano).toLowerCase()} · aluno desde {dataLonga(new Date(a.desde - 3 * 3600_000).toISOString().slice(0, 10)).split(", ")[1]}</p>
        </div>
      </div>
      <div className="linha quebra" style={{ gap: 8, margin: "16px 0 20px" }}>
        <Botao tipo="principal" aoClicar={checkin} desativado={!!ocupado}><Icone nome="check" tam={18} />{ocupado === "checkin" ? "Registrando…" : "Fazer check-in"}</Botao>
        <Botao para={`/treinos/${id}`}><Icone nome="treinos" tam={18} />Ver treino</Botao>
        {f.situacao === "sumido" && <Botao aoClicar={lembrar} desativado={!!ocupado}><Icone nome="lembretes" tam={18} />Preparar lembrete</Botao>}
      </div>

      <div className="g ficha-g">
        <div className="vidro solido ficha-num">
          {[["Treinos em 12 semanas", f.frequencia.treinos12], ["Por semana", f.frequencia.porSemana.toLocaleString("pt-BR")], ["Semanas seguidas", f.frequencia.sequencia], ["Costuma vir", f.frequencia.horario ?? "—"]].map(([r, v]) => (
            <div key={r as string}><small className="sec">{r}</small><div style={{ fontSize: 24, letterSpacing: "-.02em" }}><Rola valor={v as string | number} /></div></div>
          ))}
        </div>
        <div className="escuro" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="rotulo">Próxima cobrança</span>
          {f.aberta ? (
            <>
              <b style={{ fontSize: 28, fontWeight: 400, letterSpacing: "-.02em" }}>{reais(f.aberta.valor)}</b>
              <small>{f.diasVence !== null && f.diasVence < 0 ? `venceu há ${-f.diasVence} dias` : f.diasVence === 0 ? "vence hoje" : `vence em ${f.diasVence} dias · ${diaMes(f.aberta.vencimento)}`}</small>
              <div style={{ marginTop: "auto" }}><Botao tipo={f.diasVence !== null && f.diasVence < 0 ? "principal" : "claro"} cheio aoClicar={() => pagar(f.aberta!.id)} desativado={!!ocupado}><Icone nome="pix" tam={17} />Marcar como pago</Botao></div>
            </>
          ) : <small>Nenhuma cobrança em aberto.</small>}
        </div>
      </div>

      <section className="vidro solido" style={{ marginTop: 16 }} aria-label="Frequência nas últimas 12 semanas">
        <div className="cab-card"><h3 className="h">Frequência · 12 semanas</h3><small className="sec">{f.dias === null ? "nunca veio" : `último treino ${quandoFoi(f.ultimo, f.agora)}`}</small></div>
        <div className="mapa" role="img" aria-label={`${f.frequencia.treinos12} treinos nas últimas 12 semanas`}>
          {f.frequencia.semanas.map((s, si) => (
            <span key={si} className="mapa-col">
              {s.map((d, di) => <span key={di} className={d === null ? "vazio" : d ? "veio" : ""} style={{ animationDelay: `${(si * 7 + di) * 6}ms` }} />)}
            </span>
          ))}
        </div>
        <div className="linha" style={{ gap: 14, fontSize: 11.5, marginTop: 10 }} aria-hidden="true">
          <span className="linha" style={{ gap: 6 }}><span className="mapa-amostra veio" />treinou</span>
          <span className="linha" style={{ gap: 6 }}><span className="mapa-amostra" />não veio</span>
        </div>
      </section>

      <div className="g ficha-g2" style={{ marginTop: 16 }}>
        <section className="vidro solido" aria-label="Restrição e objetivo">
          <div className="cab-card"><h3 className="h">Restrição</h3>{!editando && <Botao tipo="fantasma" aoClicar={() => { setRestricao(a.restricao ?? ""); setEditando(true); }}>Editar</Botao>}</div>
          {editando ? (
            <div className="col" style={{ gap: 10 }}>
              <textarea className="entrada" aria-label="Restrição do aluno" value={restricao} onChange={(e) => setRestricao(e.target.value)} placeholder="Ex.: tendinite no ombro direito" autoFocus />
              <div className="linha" style={{ gap: 8 }}><Botao tipo="escuro" aoClicar={salvarRestricao} desativado={!!ocupado}>Salvar</Botao><Botao tipo="fantasma" aoClicar={() => setEditando(false)}>Cancelar</Botao></div>
            </div>
          ) : a.restricao ? (
            <p className="linha" style={{ gap: 8, fontSize: 13.5, alignItems: "flex-start" }}><span style={{ color: "var(--critico)" }}><Icone nome="atencao" tam={18} /></span>{a.restricao}</p>
          ) : <p className="sec" style={{ fontSize: 13 }}>Nenhuma restrição registrada.</p>}
          {a.objetivo && <p className="sec" style={{ fontSize: 12.5, marginTop: 10 }}>Objetivo: {a.objetivo}</p>}
        </section>
        <section className="vidro solido" aria-label="Avaliações">
          <div className="cab-card"><h3 className="h">Avaliações</h3><Link para="/avaliacoes" estilo={{ fontSize: 12.5, fontWeight: 600 }}>Agenda</Link></div>
          {marcada && <p style={{ fontSize: 13, marginBottom: 8 }}><Chip tipo="acento">Marcada</Chip> <span className="num">{diaMes(marcada.data)} às {marcada.hora.replace(":", "h")}</span></p>}
          {feitas.length === 0 ? <p className="sec" style={{ fontSize: 13 }}>Ainda sem avaliação feita.</p> : feitas.slice(-3).reverse().map((v) => (
            <div key={v.id} className="lista-linha" style={{ minHeight: 44, fontSize: 13 }}>
              <span className="num" style={{ width: 48 }}>{diaMes(v.data)}</span>
              <span className="num">{v.peso !== null ? `${v.peso.toLocaleString("pt-BR")} kg` : "—"}</span>
              <span className="num sec">{v.gordura !== null ? `${v.gordura.toLocaleString("pt-BR")}% gordura` : ""}</span>
            </div>
          ))}
        </section>
      </div>

      <div className="g ficha-g2" style={{ marginTop: 16 }}>
        <section className="vidro solido" aria-label="Próximas aulas">
          <h3 className="h" style={{ marginBottom: 8 }}>Próximas aulas</h3>
          {f.reservas.length === 0 ? <p className="sec" style={{ fontSize: 13 }}>Sem aulas reservadas.</p> : f.reservas.map((r) => (
            <div key={r.id} className="lista-linha" style={{ minHeight: 44, fontSize: 13 }}><span className="num" style={{ width: 48 }}>{diaMes(r.data)}</span><b style={{ fontWeight: 600 }}>{r.nome}</b><span className="sec num">{r.hora.replace(":", "h")}</span></div>
          ))}
        </section>
        <section className="vidro solido" aria-label="Pagamentos">
          <h3 className="h" style={{ marginBottom: 8 }}>Pagamentos</h3>
          {f.cobrancas.slice(0, 4).map((x) => (
            <div key={x.id} className="lista-linha" style={{ minHeight: 44, fontSize: 13 }}>
              <span className="num" style={{ width: 48 }}>{diaMes(x.vencimento)}</span>
              <span className="num" style={{ flex: 1 }}>{reais(x.valor)}</span>
              {x.pago_em ? <Chip>Pago · {x.forma}</Chip> : <Chip tipo={(f.diasVence ?? 0) < 0 && x.id === f.aberta?.id ? "critico" : "acento"}>Em aberto</Chip>}
            </div>
          ))}
        </section>
      </div>
      {a.telefone && <p className="fraco" style={{ fontSize: 12, marginTop: 14 }}>Telefone fictício da demonstração: {a.telefone}. Nenhuma mensagem é enviada.</p>}
    </div>
  );
}

// ---------------------------------------------------------------- novo aluno
function NovoAluno({ aoFechar }: { aoFechar: () => void }) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [modalidade, setModalidade] = useState("musculação");
  const [plano, setPlano] = useState("mensal");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const valor = useMemo(() => ({ mensal: 12900, trimestral: 34900, anual: 118800 }[plano] ?? 0), [plano]);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 3) { setErro("Escreva o nome completo do aluno."); return; }
    setOcupado(true);
    try {
      const r = await api<{ id: number }>("/alunos", { corpo: { nome, telefone, modalidade, plano } });
      dadosMudaram(); avisar(`${primeiroNome(nome.trim())} cadastrado, primeira mensalidade paga`);
      aoFechar();
      setTimeout(() => ir(`/alunos/${r.id}`, { transicao: false, rolar: false }), 320);
    } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <form onSubmit={enviar} className="col" style={{ gap: 14 }} noValidate>
      <div><h2 style={{ fontSize: 26, fontWeight: 400, letterSpacing: "-.03em" }}>Novo aluno</h2><p className="sec" style={{ fontSize: 13, marginTop: 4 }}>Entra na lista na hora, com a primeira mensalidade marcada como paga.</p></div>
      <label className="campo">Nome completo<input value={nome} onChange={(e) => { setNome(e.target.value); setErro(null); }} autoComplete="off" placeholder="Ex.: Joana Prado" aria-invalid={!!erro} /></label>
      <label className="campo">Telefone (opcional)<input value={telefone} onChange={(e) => setTelefone(e.target.value)} inputMode="tel" autoComplete="off" placeholder="(11) 90000-0000" /></label>
      <div className="g" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
        <label className="campo">Modalidade<select value={modalidade} onChange={(e) => setModalidade(e.target.value)}>{["musculação", "funcional", "spinning", "pilates", "lutas"].map((m) => <option key={m} value={m}>{maiuscula(m)}</option>)}</select></label>
        <label className="campo">Plano<select value={plano} onChange={(e) => setPlano(e.target.value)}>{Object.entries(NOME_PLANO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      </div>
      <p className="sec num" style={{ fontSize: 13 }}>Valor do plano: <b style={{ color: "var(--texto)" }}>{reais(valor)}</b></p>
      {erro && <p role="alert" style={{ color: "var(--critico)", fontSize: 13, fontWeight: 600 }}>{erro}</p>}
      <div className="linha" style={{ gap: 8, marginTop: 4 }}>
        <Botao tipo="principal" submit grande desativado={ocupado}>{ocupado ? "Cadastrando…" : "Cadastrar aluno"}</Botao>
        <Botao tipo="fantasma" aoClicar={aoFechar}>Cancelar</Botao>
      </div>
    </form>
  );
}
