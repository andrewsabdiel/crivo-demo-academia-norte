// App do aluno: reservar aula. Dias em pílula deslizante; cada aula com a lotação e o botão de reservar ou cancelar.
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../../base/api";
import { dataLonga, horaCurta } from "../../base/formato";
import { Botao, Cabeca, Carregando, Chip, Entra, Falha, Icone, Segmentado, avisar } from "../../base/ui";

type Dados = { data: string; hoje: string; dias: { data: string; rotulo: string; dia: number }[]; aulas: { id: number; nome: string; professor: string; sala: string; hora: string; duracao: number; vagas: number; reservas: number; passou: boolean; minha: number | null }[]; minhas: number };

export function AppAulas() {
  const [data, setData] = useState<string | null>(null);
  const { dados, erro, recarregar } = useApi<Dados>(`/app/aulas${data ? `?data=${data}` : ""}`);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const reservar = async (id: number, nome: string) => {
    setOcupado(id);
    try { await api("/app/reservas", { corpo: { aula_id: id, data: dados!.data } }); avisar(`Vaga reservada em ${nome}`); dadosMudaram(); }
    catch (e) { avisar((e as Error).message); } finally { setOcupado(null); }
  };
  const cancelar = async (rid: number, aid: number, nome: string) => {
    setOcupado(aid);
    try { await api(`/reservas/${rid}`, { metodo: "DELETE" }); avisar(`Reserva em ${nome} cancelada`); dadosMudaram(); }
    catch (e) { avisar((e as Error).message); } finally { setOcupado(null); }
  };
  return (
    <>
      <Cabeca titulo={"Reservar\naula"} sub={dados ? `${dataLonga(dados.data)} · você tem ${dados.minhas} ${dados.minhas === 1 ? "reserva" : "reservas"}` : " "} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={420} /> : (
        <>
          <div style={{ marginBottom: 16 }}>
            <Segmentado<string> rotulo="Escolher o dia" valor={dados.data} aoMudar={setData}
              opcoes={dados.dias.map((d, i) => ({ valor: d.data, rotulo: <>{i === 0 ? "Hoje" : d.rotulo} <span className="num">{d.dia}</span></> }))} />
          </div>
          {dados.aulas.length === 0 && <div className="vidro"><p className="sec">Nenhuma aula neste dia.</p></div>}
          <div className="app-aulas">
            {dados.aulas.map((a, i) => {
              const cheia = a.reservas >= a.vagas;
              return (
                <Entra key={`${dados.data}${a.id}`} i={i} como="section" className={`vidro app-aula ${a.minha ? "minha" : ""}`} rotulo={a.nome}>
                  <div className="app-aula-hora"><b className="num">{horaCurta(a.hora)}</b><small className="sec">{a.duracao} min</small></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="linha quebra" style={{ gap: 8 }}><b style={{ fontSize: 16, fontWeight: 600 }}>{a.nome}</b>{a.minha && <Chip tipo="cheio"><Icone nome="check" tam={13} />Reservada</Chip>}{cheia && !a.minha && <Chip tipo="acento">Lotada</Chip>}</div>
                    <small className="sec">{a.professor} · {a.sala}</small>
                    <div className="linha" style={{ gap: 10, marginTop: 10 }}>
                      <span className="trilho" style={{ flex: 1 }}><span style={{ width: `${Math.min(100, (a.reservas / a.vagas) * 100)}%`, background: cheia ? "var(--acento)" : "var(--texto)" }} /></span>
                      <small className="num sec">{a.vagas - a.reservas > 0 ? `${a.vagas - a.reservas} vagas` : "sem vagas"}</small>
                    </div>
                  </div>
                  <div className="app-aula-acao">
                    {a.passou ? <Botao desativado>Já começou</Botao>
                      : a.minha ? <Botao tipo="fantasma" aoClicar={() => cancelar(a.minha!, a.id, a.nome)} desativado={ocupado === a.id}>Cancelar</Botao>
                      : <Botao tipo="escuro" aoClicar={() => reservar(a.id, a.nome)} desativado={cheia || ocupado === a.id}>{cheia ? "Lotada" : "Reservar"}</Botao>}
                  </div>
                </Entra>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
