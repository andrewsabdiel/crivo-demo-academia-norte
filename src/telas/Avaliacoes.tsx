// Avaliações: agenda com "Registrar resultado", comparação antes e depois num card escuro com anéis âmbar,
// histórico em tabela e "Marcar avaliação".
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { CardFx } from "../base/CardFx";
import { diaMes, horaCurta, plural, primeiroNome } from "../base/formato";
import { Anel, Avatar, Botao, Cabeca, Carregando, Chip, Entra, Falha, Folha, Icone, Link, avisar } from "../base/ui";

type Av = { id: number; aluno_id: number; data: string; hora: string; avaliador: string; feita: number; peso: number | null; gordura: number | null; cintura: number | null; obs: string | null; nome: string; rotulo?: string; hoje?: boolean };
type Dados = { agenda: Av[]; semana: number; hoje: number; comparacao: { aluno_id: number; nome: string; antes: Av; depois: Av; historico: Av[] } | null; recentes: Av[]; comDuas: { id: number; nome: string }[] };
const num = (v: number | null, casas = 1) => (v === null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: casas }));

export function TelaAvaliacoes() {
  const [aluno, setAluno] = useState<number | null>(null);
  const { dados, erro, recarregar } = useApi<Dados>(`/avaliacoes${aluno ? `?aluno=${aluno}` : ""}`);
  const [registrar, setRegistrar] = useState<Av | null>(null);
  const [marcar, setMarcar] = useState(false);
  const c = dados?.comparacao;
  const dif = (k: "peso" | "gordura" | "cintura") => (c && c.antes[k] !== null && c.depois[k] !== null ? (c.depois[k]! - c.antes[k]!) : null);
  return (
    <>
      <Cabeca titulo="Avaliações" sub={dados ? `${plural(dados.semana, "avaliação", "avaliações")} nesta semana · ${dados.hoje} hoje, com Bruno Reis` : " "}
        direita={<Botao tipo="escuro" aoClicar={() => setMarcar(true)}><Icone nome="mais" tam={18} />Marcar avaliação</Botao>} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={520} /> : (
        <div className="g aval-g">
          <div className="col">
            <CardFx efeito="vidro" opac={0.4} rotulo="Agenda de avaliações">
              <div className="cab-card"><h2 className="h">Agenda</h2><Chip>{dados.agenda.length} marcadas</Chip></div>
              {dados.agenda.length === 0 && <p className="sec" style={{ fontSize: 13 }}>Nenhuma avaliação marcada.</p>}
              {dados.agenda.slice(0, 8).map((v) => (
                <div key={v.id} className="lista-linha">
                  <span className={`aval-dia ${v.hoje ? "hoje" : ""}`}><small>{v.rotulo?.split(" ")[0]}</small><b className="num">{v.hoje ? horaCurta(v.hora) : v.rotulo?.split(" ")[1]}</b></span>
                  <Avatar nome={v.nome} tam={34} />
                  <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 600, fontSize: 13.5 }}>{v.nome}</b><small className="fraco" style={{ display: "block" }}>{horaCurta(v.hora)} · {v.avaliador}</small></span>
                  <Botao tipo={v.hoje ? "principal" : "claro"} aoClicar={() => setRegistrar(v)}>Registrar</Botao>
                </div>
              ))}
            </CardFx>
            <Entra i={2} como="section" className="vidro" rotulo="Últimas avaliações feitas">
              <h2 className="h" style={{ marginBottom: 8 }}>Feitas recentemente</h2>
              {dados.recentes.map((v) => (
                <div key={v.id} className="lista-linha" style={{ minHeight: 48, fontSize: 13 }}>
                  <span className="num" style={{ width: 44 }}>{diaMes(v.data)}</span>
                  <Link para={`/alunos/${v.aluno_id}`} estilo={{ flex: 1, fontWeight: 600, textDecoration: "none" }}>{v.nome}</Link>
                  <span className="num">{num(v.peso)} kg</span><span className="num sec so-pc">{num(v.gordura)}%</span>
                </div>
              ))}
            </Entra>
          </div>
          <div className="col">
            {c ? (
              <Entra i={1} como="section" className="escuro" rotulo={`Evolução de ${c.nome}`}>
                <div className="linha quebra entre" style={{ gap: 10 }}>
                  <div className="linha" style={{ gap: 10 }}><Avatar nome={c.nome} tam={40} /><div><b style={{ fontWeight: 600 }}>{c.nome}</b><br /><small>{diaMes(c.antes.data)} → {diaMes(c.depois.data)}</small></div></div>
                  {dados.comDuas.length > 1 && (
                    <select className="entrada seletor-escuro" aria-label="Comparar outro aluno" value={c.aluno_id} onChange={(e) => setAluno(Number(e.target.value))}>
                      {dados.comDuas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                    </select>
                  )}
                </div>
                <div className="aneis aneis-escuro" style={{ margin: "22px 0 10px" }}>
                  {([["peso", "kg", "Peso"], ["gordura", "%", "Gordura"], ["cintura", "cm", "Cintura"]] as const).map(([k, u, r]) => {
                    const d = dif(k);
                    const ref = c.antes[k] ?? 1;
                    return <Anel key={k} escuro tam={104} cor="var(--acento)" trilho="rgba(254,253,249,.14)" pct={d === null ? 0 : Math.min(100, (Math.abs(d) / ref) * 100 * 8)}
                      centro={<b className="num" style={{ fontSize: 18, fontWeight: 500 }}>{d === null ? "—" : `${d > 0 ? "+" : d < 0 ? "−" : ""}${num(Math.abs(d))}`}</b>} legenda={<>{r} <small>({u})</small></>} />;
                  })}
                </div>
                {c.depois.obs && <p style={{ fontSize: 13, lineHeight: 1.5, padding: "12px 14px", borderRadius: 14, background: "rgba(254,253,249,.08)" }}>“{c.depois.obs}” <small>— {c.depois.avaliador}</small></p>}
              </Entra>
            ) : <div className="escuro"><p>Ainda não há duas avaliações do mesmo aluno para comparar.</p></div>}
            {c && (
              <Entra i={3} como="section" className="vidro" rotulo="Histórico" estilo={{ padding: 0, overflow: "hidden" }}>
                <table className="tabela">
                  <thead><tr><th style={{ paddingLeft: 18 }}>Data</th><th>Peso</th><th>Gordura</th><th>Cintura</th></tr></thead>
                  <tbody>{c.historico.map((v) => <tr key={v.id}><td style={{ paddingLeft: 18 }} className="num">{diaMes(v.data)}</td><td className="num">{num(v.peso)} kg</td><td className="num">{num(v.gordura)}%</td><td className="num">{num(v.cintura, 0)} cm</td></tr>)}</tbody>
                </table>
              </Entra>
            )}
          </div>
        </div>
      )}
      <Folha aberta={!!registrar} aoFechar={() => setRegistrar(null)} rotulo="Registrar resultado" largura={500}>
        {registrar && <Registrar av={registrar} aoFechar={() => setRegistrar(null)} aoSalvar={(id) => setAluno(id)} />}
      </Folha>
      <Folha aberta={marcar} aoFechar={() => setMarcar(false)} rotulo="Marcar avaliação" largura={480}>
        <Marcar aoFechar={() => setMarcar(false)} />
      </Folha>
    </>
  );
}

function Registrar({ av, aoFechar, aoSalvar }: { av: Av; aoFechar: () => void; aoSalvar: (aluno: number) => void }) {
  const [f, setF] = useState({ peso: "", gordura: "", cintura: "", obs: "" });
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const valor = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const peso = valor(f.peso);
    if (peso === null || isNaN(peso) || peso < 30 || peso > 250) { setErro("Informe o peso em kg, entre 30 e 250."); return; }
    setOcupado(true);
    try { await api(`/avaliacoes/${av.id}/registrar`, { corpo: { peso, gordura: valor(f.gordura), cintura: valor(f.cintura), obs: f.obs } }); avisar(`Avaliação de ${primeiroNome(av.nome)} registrada`); dadosMudaram(); aoSalvar(av.aluno_id); aoFechar(); }
    catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  const campo = (k: keyof typeof f, rot: string, ph: string) => (
    <label className="campo">{rot}<input inputMode="decimal" value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErro(null); }} placeholder={ph} /></label>
  );
  return (
    <form onSubmit={enviar} className="col" style={{ gap: 14 }} noValidate>
      <div className="linha" style={{ gap: 12 }}><Avatar nome={av.nome} tam={44} /><div><h2 style={{ fontSize: 24, fontWeight: 400, letterSpacing: "-.03em" }}>{av.nome}</h2><small className="sec">Avaliação de {diaMes(av.data)}, {horaCurta(av.hora)}</small></div></div>
      <div className="g" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 12 }}>
        {campo("peso", "Peso (kg)", "78,5")}{campo("gordura", "Gordura (%)", "18,2")}{campo("cintura", "Cintura (cm)", "84")}
      </div>
      <label className="campo">Observação<textarea value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} placeholder="Ex.: manter o foco em mobilidade de ombro" /></label>
      {erro && <p role="alert" style={{ color: "var(--critico)", fontSize: 13, fontWeight: 600 }}>{erro}</p>}
      <div className="linha" style={{ gap: 8 }}><Botao tipo="principal" submit grande desativado={ocupado}>{ocupado ? "Salvando…" : "Salvar resultado"}</Botao><Botao tipo="fantasma" aoClicar={aoFechar}>Cancelar</Botao></div>
    </form>
  );
}

function Marcar({ aoFechar }: { aoFechar: () => void }) {
  const { dados: lista } = useApi<{ alunos: { id: number; nome: string }[] }>("/alunos");
  const { dados: sessao } = useApi<{ hoje: string }>("/sessao");
  const [f, setF] = useState({ aluno: "", data: "", hora: "18:00" });
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const data = f.data || sessao?.hoje || "";
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.aluno) { setErro("Escolha o aluno."); return; }
    setOcupado(true);
    try { await api("/avaliacoes", { corpo: { aluno_id: Number(f.aluno), data, hora: f.hora } }); avisar(`Avaliação marcada para ${diaMes(data)}, ${horaCurta(f.hora)}`); dadosMudaram(); aoFechar(); }
    catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <form onSubmit={enviar} className="col" style={{ gap: 14 }} noValidate>
      <div><h2 style={{ fontSize: 26, fontWeight: 400, letterSpacing: "-.03em" }}>Marcar avaliação</h2><p className="sec" style={{ fontSize: 13, marginTop: 4 }}>Com Bruno Reis. O aluno recebe o lembrete na véspera.</p></div>
      <label className="campo">Aluno<select value={f.aluno} onChange={(e) => { setF({ ...f, aluno: e.target.value }); setErro(null); }} aria-invalid={!!erro}><option value="">Escolha o aluno</option>{(lista?.alunos ?? []).map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}</select></label>
      <div className="g" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
        <label className="campo">Dia<input type="date" value={data} min={sessao?.hoje} onChange={(e) => setF({ ...f, data: e.target.value })} /></label>
        <label className="campo">Horário<select value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })}>{["07:00", "08:00", "10:00", "16:00", "17:00", "18:00", "19:30", "20:30"].map((h) => <option key={h} value={h}>{horaCurta(h)}</option>)}</select></label>
      </div>
      {erro && <p role="alert" style={{ color: "var(--critico)", fontSize: 13, fontWeight: 600 }}>{erro}</p>}
      <div className="linha" style={{ gap: 8 }}><Botao tipo="principal" submit grande desativado={ocupado}>{ocupado ? "Marcando…" : "Marcar"}</Botao><Botao tipo="fantasma" aoClicar={aoFechar}>Cancelar</Botao></div>
    </form>
  );
}
