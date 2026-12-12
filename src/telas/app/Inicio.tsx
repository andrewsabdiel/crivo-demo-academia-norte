// App do aluno (Lucas): check-in com a aura que condensa, o treino de hoje com foto, a semana em pontos e as próximas aulas.
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../../base/api";
import { CardFx, pulsar } from "../../base/CardFx";
import { dataLonga, diaMes, horaCurta, plural, reais } from "../../base/formato";
import { Anel, Botao, Cabeca, Carregando, Chip, Entra, Falha, Icone, LinkMais, Pontos, avisar } from "../../base/ui";

type Inicio = {
  aluno: { nome: string; restricao: string | null }; agora: number; hoje: string;
  semana: { data: string; rotulo: string; veio: boolean; hoje: boolean; futuro: boolean }[]; treinosSemana: number; meta: number; sequencia: number;
  checkinHoje: boolean;
  reservas: { id: number; data: string; nome: string; hora: string; professor: string; sala: string; rotulo: string }[];
  treino: { nome: string; exercicios: number; comObs: number; minutos: number };
  ocupacao: number; plano: { nome: string; vence: string | null; valor: number | null };
};

export function AppInicio() {
  const { dados, erro, recarregar } = useApi<Inicio>("/app/inicio");
  const [ocupado, setOcupado] = useState(false);
  const [hora, setHora] = useState<string | null>(null);
  const checkin = async () => {
    setOcupado(true);
    try {
      const r = await api<{ repetido: boolean; hora: string }>("/app/checkin", { metodo: "POST" });
      setHora(r.hora); pulsar();
      avisar(r.repetido ? `Seu check-in já estava feito às ${r.hora.replace(":", "h")}` : `Check-in feito às ${r.hora.replace(":", "h")}. Bom treino!`);
      dadosMudaram();
    } catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <>
      <Cabeca titulo={"Oi,\nLucas"} sub={dados ? `${dataLonga(dados.hoje)} · salão ${dados.ocupacao}% cheio agora` : " "} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={480} /> : (
        <div className="g app-inicio">
          <CardFx efeito="condensa" rotulo="Check-in" className="app-checkin">
            <div className="linha entre"><h2 className="h">Check-in</h2><Chip tipo="aura">Salão {dados.ocupacao}%</Chip></div>
            {dados.checkinHoje ? (
              <div style={{ marginTop: "auto" }}>
                <span className="icone-escuro" style={{ width: 52, height: 52 }}><Icone nome="check" tam={26} /></span>
                <p style={{ fontSize: 22, letterSpacing: "-.02em", marginTop: 14 }}>Check-in feito{hora ? ` às ${hora.replace(":", "h")}` : " hoje"}.</p>
                <small>Bom treino. O painel da academia já mostra você no salão.</small>
              </div>
            ) : (
              <div style={{ marginTop: "auto" }}>
                <div className="linha" style={{ gap: 10, alignItems: "flex-end" }}><Pontos texto={`${dados.treinosSemana}/${dados.meta}`} altura={40} rotulo={`${dados.treinosSemana} de ${dados.meta} treinos na semana`} /><small style={{ paddingBottom: 2 }}>treinos na semana</small></div>
                <p style={{ fontSize: 13, margin: "12px 0 14px" }}>Chegou? Faça o check-in pelo app, sem fila na catraca.</p>
                <Botao tipo="escuro" grande cheio aoClicar={checkin} desativado={ocupado}><Icone nome="qr" tam={20} />{ocupado ? "Registrando…" : "Fazer check-in"}</Botao>
              </div>
            )}
          </CardFx>

          <Entra i={1} como="section" className="escuro app-treino-card" rotulo="Treino de hoje">
            <img src="/imagens/supino-reto.jpg" alt="Aluno fazendo supino reto com barra" />
            <div className="app-treino-texto">
              <span className="rotulo">Treino de hoje</span>
              <b style={{ fontSize: 22, fontWeight: 500, letterSpacing: "-.02em" }}>{dados.treino.nome}</b>
              <small>{plural(dados.treino.exercicios, "exercício", "exercícios")} · cerca de {dados.treino.minutos} min{dados.treino.comObs ? ` · ${plural(dados.treino.comObs, "observação", "observações")} do Bruno` : ""}</small>
              <div style={{ marginTop: 12 }}><Botao tipo="principal" para="/app/treino"><Icone nome="play" tam={17} />Começar treino</Botao></div>
            </div>
          </Entra>

          <Entra i={2} como="section" className="vidro" rotulo="Sua semana">
            <div className="cab-card"><h2 className="h">Sua semana</h2>{dados.sequencia > 0 && <Chip tipo="acento">{plural(dados.sequencia, "semana seguida", "semanas seguidas")}</Chip>}</div>
            <div className="linha entre" style={{ gap: 16, flexWrap: "wrap" }}>
              <div className="semana-pontos">
                {dados.semana.map((d, i) => (
                  <span key={d.data} className={`sp ${d.veio ? "veio" : ""} ${d.hoje ? "hoje" : ""} ${d.futuro ? "futuro" : ""}`} style={{ animationDelay: `${200 + i * 60}ms` }}>
                    <i aria-hidden="true">{d.veio ? <Icone nome="check" tam={14} /> : null}</i><small>{d.rotulo}</small>
                  </span>
                ))}
              </div>
              <Anel pct={(dados.treinosSemana / dados.meta) * 100} tam={78} cor="var(--acento)" centro={<b className="num">{dados.treinosSemana}/{dados.meta}</b>} legenda="meta" />
            </div>
          </Entra>

          <Entra i={3} como="section" className="vidro" rotulo="Próximas aulas">
            <div className="cab-card"><h2 className="h">Próximas aulas</h2><LinkMais para="/app/aulas">Reservar</LinkMais></div>
            {dados.reservas.length === 0 ? <p className="sec" style={{ fontSize: 13 }}>Nenhuma aula reservada.</p> : dados.reservas.map((r) => (
              <div key={r.id} className="lista-linha">
                <span className="aval-dia"><small>{r.rotulo}</small><b className="num">{horaCurta(r.hora)}</b></span>
                <span style={{ flex: 1 }}><b style={{ fontWeight: 600, fontSize: 13.5 }}>{r.nome}</b><small className="fraco" style={{ display: "block" }}>{r.sala} · {r.professor}</small></span>
              </div>
            ))}
          </Entra>

          <Entra i={4} como="section" className="vidro" rotulo="Seu plano" estilo={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="rotulo">Seu plano</span>
            <b style={{ fontSize: 20, fontWeight: 500 }}>{dados.plano.nome}</b>
            {dados.plano.vence && <small className="sec">Próxima parcela {dados.plano.valor ? reais(dados.plano.valor) : ""} em {diaMes(dados.plano.vence)}</small>}
            {dados.aluno.restricao && <p className="linha" style={{ gap: 8, fontSize: 12.5, marginTop: 8 }}><span style={{ color: "var(--critico)" }}><Icone nome="atencao" tam={16} /></span>{dados.aluno.restricao}: seu treino já está ajustado.</p>}
          </Entra>
        </div>
      )}
    </>
  );
}
