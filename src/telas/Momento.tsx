// Momento guiado: "a aluna sumida volta". O painel e o celular da Carla lado a lado; o check-in no celular grava de verdade
// (POST /alunos/2/checkin), a onda de pulso sai do card de check-ins, os contadores rolam e a linha da Carla vira "Voltou hoje".
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { CardFx, pulsar } from "../base/CardFx";
import { Avatar, Botao, Carregando, Chip, Entra, Falha, Icone, Link, Pontos, Rola, Titulo, avisar } from "../base/ui";

const CARLA = 2;
type Hoje = {
  hora: string; ativos: number;
  ocupacao: { noSalao: number; pct: number };
  checkins: { hoje: number; ultimos: { aluno_id: number; nome: string; em: number }[] };
  sumidos: { total: number; ids: number[]; lista: { id: number; nome: string; dias: number }[] };
  renovacoes: { semana: number };
};

export function TelaMomento() {
  const { dados, erro, recarregar } = useApi<Hoje>("/hoje");
  const [hora, setHora] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const voltou = !!dados && !dados.sumidos.ids.includes(CARLA);
  const checkin = async () => {
    setOcupado(true);
    try {
      const r = await api<{ hora: string }>(`/alunos/${CARLA}/checkin`, { metodo: "POST" });
      setHora(r.hora); pulsar(); dadosMudaram();
      avisar("Carla fez check-in. O painel já mostra.");
    } catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  const repetir = async () => {
    setOcupado(true);
    try { await api("/recomecar", { metodo: "POST" }); setHora(null); dadosMudaram(); avisar("Demonstração pronta para repetir"); }
    catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  const outros = dados?.sumidos.lista.filter((s) => s.id !== CARLA).slice(0, 2) ?? [];
  const diasCarla = dados?.sumidos.lista.find((s) => s.id === CARLA)?.dias ?? 14;
  return (
    <div className="moldura">
      <main className="painel momento" id="conteudo">
        <div className="momento-intro">
          <div>
            <p className="rotulo" style={{ color: "var(--acento-texto)" }}>Demonstração guiada</p>
            <Titulo texto="A aluna sumida volta" />
            <p className="sub" style={{ maxWidth: 620 }}>A Carla recebeu o lembrete. Toque em <b>Fazer check-in</b> no celular dela e veja o painel reagir.</p>
          </div>
          <Botao para="/">Ir para o painel<Icone nome="seta" tam={16} /></Botao>
        </div>
        {erro && <Falha texto={erro} tentar={recarregar} />}
        {!dados ? <Carregando altura={480} /> : (
          <div className="momento-g">
            <div className="col">
              <Entra i={0} className="vidro momento-numeros">
                {[["ativos", dados.ativos, undefined], ["check-ins", dados.checkins.hoje, undefined], ["sumidos", dados.sumidos.total, "var(--critico)"], ["renovações", dados.renovacoes.semana, undefined]].map(([r, v, cor]) => (
                  <div key={r as string}><Rola valor={v as number} estilo={{ fontSize: 34, fontWeight: 300, letterSpacing: "-.03em", color: cor as string | undefined }} /><small className="sec" style={{ display: "block" }}>{r as string}</small></div>
                ))}
              </Entra>
              <div className="g momento-cards">
                <CardFx efeito="condensa" rotulo="Ocupação agora" atraso={120}>
                  <div className="linha entre"><h2 className="h">Ocupação agora</h2><Chip tipo="aura">Ao vivo</Chip></div>
                  <div style={{ margin: "16px 0 6px" }}><Pontos texto={`${dados.ocupacao.pct}%`} altura={42} /></div>
                  <p style={{ fontSize: 12.5, marginTop: "auto" }}><b>{dados.ocupacao.noSalao} pessoas</b> no salão às {dados.hora}.</p>
                </CardFx>
                <CardFx efeito="pulso" opac={0.42} rotulo="Check-ins de hoje" atraso={220}>
                  <div className="linha entre"><h2 className="h">Check-ins de hoje</h2><span className="icone-escuro" style={{ width: 34, height: 34 }}><Icone nome="check" tam={16} /></span></div>
                  <Rola valor={dados.checkins.hoje} estilo={{ fontSize: 64, fontWeight: 300, letterSpacing: "-.04em", lineHeight: 1.1, marginTop: 14 }} />
                  <p className="sec" style={{ fontSize: 12.5, marginTop: "auto" }}>A onda de pulso sai deste card quando o check-in da Carla chega.</p>
                </CardFx>
              </div>
              <Entra i={3} como="section" className="vidro" rotulo="Alunos sumidos">
                <div className="cab-card"><h2 className="h">Alunos sumidos</h2><Link para="/lembretes" estilo={{ fontSize: 12.5, fontWeight: 600 }}>Lembretes</Link></div>
                <div className={`lista-linha ${voltou ? "voltou" : ""}`}>
                  <Avatar nome="Carla Mendes" tam={38} />
                  <span style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>Carla Mendes</b><small className="fraco" style={{ display: "block" }}>Plano mensal · musculação</small></span>
                  {voltou ? <Chip tipo="cheio"><Icone nome="check" tam={13} />Voltou hoje</Chip> : <Chip tipo="critico">{diasCarla} dias</Chip>}
                </div>
                {outros.map((s) => (
                  <div key={s.id} className="lista-linha"><Avatar nome={s.nome} tam={38} /><span style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{s.nome}</b></span><Chip tipo="critico">{s.dias} dias</Chip></div>
                ))}
              </Entra>
            </div>

            <div className="celular" aria-label="Celular da aluna Carla">
              <div className="celular-tela">
                <div className="linha" style={{ gap: 10 }}><Avatar nome="Carla Mendes" tam={36} /><div><b style={{ fontSize: 14 }}>Carla Mendes</b><br /><small className="fraco">App do aluno</small></div></div>
                {!voltou ? (
                  <>
                    <div className="notificacao"><span className="notificacao-icone"><Icone nome="zap" tam={18} cor="#fff" /></span><p><b>Academia Norte</b><br />Oi, Carla! Sentimos sua falta nas últimas duas semanas. Te esperamos amanhã?</p></div>
                    <div style={{ marginTop: "auto", textAlign: "center" }}>
                      <p className="sec" style={{ fontSize: 13, marginBottom: 14 }}>Chegou na recepção? Faça o check-in.</p>
                      <Botao tipo="principal" grande cheio aoClicar={checkin} desativado={ocupado}><Icone nome="qr" tam={20} />{ocupado ? "Registrando…" : "Fazer check-in"}</Botao>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="celular-ok">
                      <span><Icone nome="check" tam={44} largura={2.4} /></span>
                      <h3>Bem-vinda de volta, Carla!</h3>
                      <p className="sec">Check-in {hora ? `às ${hora.replace(":", "h")}` : "feito hoje"}. Seu treino de hoje está pronto.</p>
                    </div>
                    <Botao tipo="escuro" grande cheio para="/alunos/2">Ver a ficha da Carla</Botao>
                    <Botao tipo="fantasma" cheio aoClicar={repetir} desativado={ocupado}>Repetir a demonstração</Botao>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
