// Aulas: grade de 7 dias em colunas de vidro; cada aula é uma pílula com a lotação.
// A aula escolhida abre numa folha com quem reservou, reservar para um aluno e cancelar. "Nova aula" cria na grade.
import { useEffect, useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { CardFx } from "../base/CardFx";
import { diaMes, dataLonga, horaCurta, plural, primeiroNome } from "../base/formato";
import { Anel, Avatar, Botao, Cabeca, Carregando, Chip, Circulo, Entra, Falha, Folha, Icone, Segmentado, avisar } from "../base/ui";

type AulaDia = { id: number; nome: string; professor: string; sala: string; dia: number; hora: string; duracao: number; vagas: number; reservas: number; passou: boolean };
type Grade = { hoje: string; agora: number; dias: { data: string; rotulo: string; dia: number; hoje: boolean; aulas: AulaDia[] }[]; professores: string[] };
const somaDias = (d: string, n: number) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

export function TelaAulas() {
  const [inicio, setInicio] = useState<string | null>(null);
  const { dados, erro, recarregar } = useApi<Grade>(`/aulas${inicio ? `?inicio=${inicio}` : ""}`);
  const [aberta, setAberta] = useState<{ id: number; data: string } | null>(null);
  const [nova, setNova] = useState(false);
  const [diaCel, setDiaCel] = useState(0);
  const hoje = dados?.hoje;
  const primeiro = inicio ?? hoje;
  const total = dados ? dados.dias.reduce((s, d) => s + d.aulas.length, 0) : 0;
  const ocup = dados ? Math.round((dados.dias.flatMap((d) => d.aulas).reduce((s, a) => s + a.reservas / a.vagas, 0) / Math.max(1, total)) * 100) : 0;
  const lotadas = dados ? dados.dias.flatMap((d) => d.aulas).filter((a) => a.reservas >= a.vagas && !a.passou).length : 0;

  return (
    <>
      <Cabeca titulo={"Grade\nda semana"} sub={dados ? `${diaMes(dados.dias[0].data)} a ${diaMes(dados.dias[6].data)} · ${plural(total, "aula", "aulas")} · ${ocup}% das vagas reservadas` : " "}
        direita={<Botao tipo="escuro" aoClicar={() => setNova(true)}><Icone nome="mais" tam={18} />Nova aula</Botao>} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={520} /> : (
        <>
          <div className="g aulas-topo" style={{ marginBottom: 16 }}>
            <CardFx efeito="vidro" opac={0.4} rotulo="Resumo da semana">
              <div className="linha quebra" style={{ gap: 24 }}>
                <Anel pct={ocup} tam={84} centro={<b className="num">{ocup}%</b>} legenda="das vagas" />
                <div className="aulas-resumo">
                  <div><small className="sec">Aulas</small><b>{total}</b></div>
                  <div><small className="sec">Lotadas</small><b style={{ color: lotadas ? "var(--acento-texto)" : undefined }}>{lotadas}</b></div>
                  <div><small className="sec">Professores</small><b>{dados.professores.length}</b></div>
                </div>
              </div>
            </CardFx>
            <Entra i={1} className="vidro linha entre" estilo={{ gap: 10 }}>
              <Circulo icone="voltar" rotulo="Semana anterior" tam={42} aoClicar={() => primeiro && hoje && primeiro > hoje ? setInicio(somaDias(primeiro, -7) < hoje ? hoje : somaDias(primeiro, -7)) : undefined} />
              <div style={{ textAlign: "center" }}><b style={{ fontWeight: 600 }}>{primeiro === hoje ? "Próximos 7 dias" : "Semana seguinte"}</b><br /><small className="sec num">{diaMes(dados.dias[0].data)} a {diaMes(dados.dias[6].data)}</small></div>
              <Circulo icone="seta" rotulo="Próxima semana" tam={42} aoClicar={() => primeiro && setInicio(somaDias(primeiro, 7))} />
            </Entra>
          </div>

          <div className="so-cel" style={{ marginBottom: 12 }}>
            <Segmentado<string> rotulo="Escolher o dia" valor={String(diaCel)} aoMudar={(v) => setDiaCel(Number(v))}
              opcoes={dados.dias.map((d, i) => ({ valor: String(i), rotulo: <>{d.rotulo} <span className="num">{d.dia}</span></> }))} />
          </div>

          <div className="semana">
            {dados.dias.map((d, i) => (
              <Entra key={d.data} i={i + 2} como="section" className={`vidro dia ${d.hoje ? "hoje" : ""} ${i === diaCel ? "dia-cel" : ""}`} rotulo={dataLonga(d.data)}>
                <div className="dia-cab"><span>{d.rotulo}</span><b className="num">{d.dia}</b>{d.hoje && <Chip tipo="cheio">hoje</Chip>}</div>
                {d.aulas.length === 0 && <p className="fraco" style={{ fontSize: 12, padding: "8px 2px" }}>Sem aulas</p>}
                {d.aulas.map((a) => {
                  const cheia = a.reservas >= a.vagas;
                  return (
                    <button key={a.id} type="button" className={`aula ${cheia ? "cheia" : ""} ${a.passou ? "passou" : ""}`} onClick={() => setAberta({ id: a.id, data: d.data })}
                      aria-label={`${a.nome}, ${horaCurta(a.hora)}, ${a.reservas} de ${a.vagas} vagas${a.passou ? ", já aconteceu" : ""}`}>
                      <span className="num aula-hora">{horaCurta(a.hora)}</span>
                      <span className="aula-nome">{a.nome}</span>
                      <span className="aula-vagas num">{a.reservas}/{a.vagas}</span>
                      <span className="aula-barra"><span style={{ width: `${Math.min(100, (a.reservas / a.vagas) * 100)}%` }} /></span>
                    </button>
                  );
                })}
              </Entra>
            ))}
          </div>
        </>
      )}
      <Folha aberta={!!aberta} aoFechar={() => setAberta(null)} rotulo="Detalhes da aula" largura={560}>
        {aberta && <DetalheAula id={aberta.id} data={aberta.data} />}
      </Folha>
      <Folha aberta={nova} aoFechar={() => setNova(false)} rotulo="Nova aula" largura={520}>
        <NovaAula professores={dados?.professores ?? []} aoFechar={() => setNova(false)} />
      </Folha>
    </>
  );
}

type Detalhe = { aula: AulaDia; data: string; rotulo: string; reservados: { reserva_id: number; aluno_id: number; nome: string; criada: number }[] };

function DetalheAula({ id, data }: { id: number; data: string }) {
  const { dados, erro, recarregar } = useApi<Detalhe>(`/aulas/${id}/${data}`);
  const { dados: lista } = useApi<{ alunos: { id: number; nome: string }[] }>("/alunos");
  const [aluno, setAluno] = useState("");
  const [ocupado, setOcupado] = useState(false);
  if (erro) return <Falha texto={erro} tentar={recarregar} />;
  if (!dados) return <div className="sec" style={{ minHeight: 300, display: "grid", placeItems: "center" }}>Carregando…</div>;
  const a = dados.aula, n = dados.reservados.length, cheia = n >= a.vagas;
  const fora = (lista?.alunos ?? []).filter((x) => !dados.reservados.some((r) => r.aluno_id === x.id));
  const reservar = async () => {
    if (!aluno) return;
    setOcupado(true);
    try { await api("/reservas", { corpo: { aula_id: id, aluno_id: Number(aluno), data } }); avisar(`Vaga reservada para ${primeiroNome(fora.find((x) => x.id === Number(aluno))?.nome ?? "")}`); setAluno(""); dadosMudaram(); }
    catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  const cancelar = async (rid: number, nome: string) => {
    try { await api(`/reservas/${rid}`, { metodo: "DELETE" }); avisar(`Reserva de ${primeiroNome(nome)} cancelada`); dadosMudaram(); } catch (e) { avisar((e as Error).message); }
  };
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="linha entre" style={{ alignItems: "flex-start", gap: 16 }}>
        <div>
          <span className="rotulo">{dataLonga(data)}</span>
          <h2 style={{ fontSize: 30, fontWeight: 400, letterSpacing: "-.03em", marginTop: 4 }}>{a.nome}</h2>
          <p className="sec" style={{ fontSize: 13, marginTop: 4 }}>{horaCurta(a.hora)} · {a.duracao} min · {a.sala} · com {a.professor}</p>
          <div style={{ marginTop: 10 }}>{cheia ? <Chip tipo="cheio">Lotada</Chip> : <Chip tipo="aura">{a.vagas - n} vagas livres</Chip>}</div>
        </div>
        <Anel pct={(n / a.vagas) * 100} tam={92} cor={cheia ? "var(--acento)" : "var(--texto)"} centro={<b className="num">{n}/{a.vagas}</b>} legenda="reservas" />
      </div>
      {!a.passou && (
        <div className="vidro solido" style={{ padding: 14 }}>
          <label className="campo">Reservar para um aluno
            <div className="linha" style={{ gap: 8 }}>
              <select value={aluno} onChange={(e) => setAluno(e.target.value)} style={{ flex: 1, minWidth: 0 }} disabled={cheia}>
                <option value="">{cheia ? "Aula lotada" : "Escolha o aluno"}</option>
                {fora.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
              </select>
              <Botao tipo="escuro" aoClicar={reservar} desativado={!aluno || ocupado || cheia}>Reservar</Botao>
            </div>
          </label>
        </div>
      )}
      <div>
        <h3 className="h" style={{ marginBottom: 6 }}>Quem reservou</h3>
        {n === 0 ? <p className="sec" style={{ fontSize: 13 }}>Ninguém reservou ainda.</p> : dados.reservados.map((r) => (
          <div key={r.reserva_id} className="lista-linha" style={{ minHeight: 50 }}>
            <Avatar nome={r.nome} tam={32} />
            <span style={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{r.nome}</span>
            {!a.passou && <Botao tipo="fantasma" aoClicar={() => cancelar(r.reserva_id, r.nome)}>Cancelar</Botao>}
          </div>
        ))}
      </div>
    </div>
  );
}

function NovaAula({ professores, aoFechar }: { professores: string[]; aoFechar: () => void }) {
  const [f, setF] = useState({ nome: "", dia: "1", hora: "19:00", duracao: "50", vagas: "16", professor: "", sala: "Estúdio 1" });
  useEffect(() => { if (!f.professor && professores[0]) setF((x) => ({ ...x, professor: professores[0] })); }, [professores, f.professor]);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const muda = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); setErro(null); };
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.nome.trim().length < 2) { setErro("Dê um nome para a aula."); return; }
    setOcupado(true);
    try { await api("/aulas", { corpo: { ...f, dia: Number(f.dia), duracao: Number(f.duracao), vagas: Number(f.vagas) } }); avisar(`${f.nome.trim()} entrou na grade`); dadosMudaram(); aoFechar(); }
    catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <form onSubmit={enviar} className="col" style={{ gap: 14 }} noValidate>
      <div><h2 style={{ fontSize: 26, fontWeight: 400, letterSpacing: "-.03em" }}>Nova aula</h2><p className="sec" style={{ fontSize: 13, marginTop: 4 }}>Ela se repete toda semana no dia escolhido.</p></div>
      <label className="campo">Nome<input value={f.nome} onChange={muda("nome")} placeholder="Ex.: Mobilidade" autoComplete="off" aria-invalid={!!erro} /></label>
      <div className="g" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 }}>
        <label className="campo">Dia<select value={f.dia} onChange={muda("dia")}>{["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"].map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
        <label className="campo">Horário<input type="time" value={f.hora} onChange={muda("hora")} step={900} /></label>
        <label className="campo">Duração (min)<input type="number" inputMode="numeric" min={15} max={180} value={f.duracao} onChange={muda("duracao")} /></label>
        <label className="campo">Vagas<input type="number" inputMode="numeric" min={1} max={60} value={f.vagas} onChange={muda("vagas")} /></label>
        <label className="campo">Professor<select value={f.professor} onChange={muda("professor")}>{professores.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="campo">Sala<select value={f.sala} onChange={muda("sala")}>{["Estúdio 1", "Estúdio 2", "Sala de bike", "Tatame"].map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      {erro && <p role="alert" style={{ color: "var(--critico)", fontSize: 13, fontWeight: 600 }}>{erro}</p>}
      <div className="linha" style={{ gap: 8 }}><Botao tipo="principal" submit grande desativado={ocupado}>{ocupado ? "Criando…" : "Criar aula"}</Botao><Botao tipo="fantasma" aoClicar={aoFechar}>Cancelar</Botao></div>
    </form>
  );
}
