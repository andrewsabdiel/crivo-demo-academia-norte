// Planos e cobrança: recebido no mês em pontos (aura que condensa), a semana e o atraso em cards escuros,
// adimplência em anel, a lista de cobranças com "Marcar como pago" e os planos da academia.
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { CardFx, pulsar } from "../base/CardFx";
import { diaMes, maiuscula, milReais, nomeMes, plural, primeiroNome, reais } from "../base/formato";
import { Anel, Avatar, Botao, Cabeca, Carregando, Chip, Entra, Falha, Folha, Icone, Pontos, Rola, Segmentado, avisar } from "../base/ui";
import { NOME_PLANO } from "./Alunos";

type Linha = { id: number; aluno_id: number; valor: number; vencimento: string; pago_em: number | null; forma: string | null; nome: string; plano: string; dias: number; estado: "atraso" | "semana" | "aberta" | "pago" };
type Dados = {
  mes: string; mesPassado: string; recebido: number; anterior: number; mesmoDia: number; variacao: number | null; previsto: number; diaDoMes: number;
  semana: { valor: number; qtd: number }; atraso: { valor: number; qtd: number; maisAntigo: number; alunos: number[] };
  lista: Linha[]; planos: { chave: string; nome: string; valor: number; meses: number; alunos: number }[]; adimplencia: number;
};
const ESTADO: Record<Linha["estado"], { r: string; t: string }> = { atraso: { r: "Em atraso", t: "critico" }, semana: { r: "Vence na semana", t: "acento" }, aberta: { r: "Em aberto", t: "" }, pago: { r: "Pago", t: "aura" } };

export function TelaPlanos() {
  const { dados, erro, recarregar } = useApi<Dados>("/cobrancas");
  const [filtro, setFiltro] = useState<"abertas" | "pagas">("abertas");
  const [pagar, setPagar] = useState<Linha | null>(null);
  const [cobrando, setCobrando] = useState(false);
  const cobrarAtrasados = async () => {
    if (!dados?.atraso.alunos.length) return;
    setCobrando(true);
    try { await api("/lembretes", { corpo: { motivo: "vencimento", alunos: dados.atraso.alunos } }); avisar(`${plural(dados.atraso.qtd, "lembrete de cobrança pronto", "lembretes de cobrança prontos")} em Lembretes`); dadosMudaram(); }
    catch (e) { avisar((e as Error).message); } finally { setCobrando(false); }
  };
  const lista = dados?.lista.filter((l) => (filtro === "pagas" ? l.estado === "pago" : l.estado !== "pago")) ?? [];
  return (
    <>
      <Cabeca titulo={"Planos e\ncobrança"} sub={dados ? `${maiuscula(nomeMes(dados.mes))} · dia ${dados.diaDoMes} · previsão de ${reais(dados.previsto)} no mês` : " "} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={520} /> : (
        <>
          <div className="g planos-l1" style={{ marginBottom: 16 }}>
            <CardFx efeito="condensa" rotulo={`Recebido em ${nomeMes(dados.mes)}`}>
              <div className="linha entre"><h2 className="h">Recebido em {nomeMes(dados.mes).toLowerCase()}</h2>{dados.variacao !== null && <Chip tipo="aura">{dados.variacao >= 0 ? "+" : "−"}{Math.abs(dados.variacao)}% que em {nomeMes(dados.mesPassado).toLowerCase()}</Chip>}</div>
              <div className="linha" style={{ gap: 10, alignItems: "flex-end", margin: "18px 0 6px" }}>
                <span style={{ fontSize: 15, fontWeight: 600, paddingBottom: 4 }}>R$</span>
                <Pontos texto={milReais(dados.recebido)} altura={46} rotulo={reais(dados.recebido)} />
                <span style={{ fontSize: 15, fontWeight: 600, paddingBottom: 4 }}>mil</span>
              </div>
              <p style={{ fontSize: 12.5, marginTop: 8 }}>Até o dia {dados.diaDoMes} de {nomeMes(dados.mesPassado).toLowerCase()}: <b>{reais(dados.mesmoDia)}</b>. No mês inteiro: {reais(dados.anterior)}.</p>
              <div style={{ marginTop: "auto", paddingTop: 14 }}>
                <div className="linha entre" style={{ fontSize: 12, marginBottom: 6 }}><span>Do previsto</span><b className="num">{Math.round((dados.recebido / Math.max(1, dados.previsto)) * 100)}%</b></div>
                <span className="trilho"><span style={{ width: `${Math.min(100, (dados.recebido / Math.max(1, dados.previsto)) * 100)}%`, background: "var(--texto)" }} /></span>
              </div>
            </CardFx>
            <Entra i={1} como="section" className="escuro" rotulo="Vence esta semana" estilo={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="rotulo">Vence esta semana</span>
              <b style={{ fontSize: 34, fontWeight: 300, letterSpacing: "-.03em" }}><Rola valor={reais(dados.semana.valor)} /></b>
              <small>{plural(dados.semana.qtd, "cobrança", "cobranças")} nos próximos 7 dias</small>
              <div style={{ marginTop: "auto" }}><Botao cheio aoClicar={() => setFiltro("abertas")}>Ver a lista<Icone nome="seta" tam={16} /></Botao></div>
            </Entra>
            <Entra i={2} como="section" className="vidro atraso" rotulo="Em atraso" estilo={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="rotulo" style={{ color: "var(--critico)" }}>Em atraso</span>
              <b style={{ fontSize: 34, fontWeight: 300, letterSpacing: "-.03em" }}><Rola valor={reais(dados.atraso.valor)} /></b>
              <small className="sec">{plural(dados.atraso.qtd, "aluno", "alunos")}{dados.atraso.qtd ? ` · o mais antigo há ${dados.atraso.maisAntigo} dias` : ""}</small>
              <div style={{ marginTop: "auto" }}>
                <Botao tipo="principal" cheio aoClicar={cobrarAtrasados} desativado={cobrando || !dados.atraso.qtd}><Icone nome="zap" tam={17} />{dados.atraso.qtd ? `Cobrar os ${dados.atraso.qtd} em atraso` : "Ninguém em atraso"}</Botao>
              </div>
            </Entra>
            <Entra i={3} como="section" className="vidro" rotulo="Adimplência" estilo={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Anel pct={dados.adimplencia} tam={118} largura={8} cor="var(--acento)" centro={<b className="num" style={{ fontSize: 26, fontWeight: 400 }}>{dados.adimplencia}%</b>} legenda="em dia" />
              <small className="sec" style={{ textAlign: "center" }}>alunos com o plano pago</small>
            </Entra>
          </div>

          <div className="g planos-l2">
            <Entra i={4} como="section" className="vidro" rotulo="Cobranças" estilo={{ padding: 0, overflow: "hidden" }}>
              <div className="linha quebra entre" style={{ padding: "16px 16px 8px", gap: 12 }}>
                <h2 className="h">Cobranças</h2>
                <Segmentado rotulo="Filtrar cobranças" valor={filtro} aoMudar={setFiltro} opcoes={[{ valor: "abertas", rotulo: "A receber" }, { valor: "pagas", rotulo: "Pagas nos últimos dias" }]} />
              </div>
              {lista.length === 0 ? <p className="sec" style={{ padding: "24px 18px", fontSize: 13 }}>Nada por aqui.</p> : (
                <table className="tabela">
                  <thead><tr><th style={{ paddingLeft: 18 }}>Aluno</th><th className="so-pc">Vencimento</th><th>Valor</th><th className="so-pc">Situação</th><th aria-label="Ação" /></tr></thead>
                  <tbody>
                    {lista.map((l, i) => (
                      <tr key={l.id} className="linha-clicavel" style={{ cursor: "default", animationDelay: `${Math.min(i, 12) * 28}ms` }}>
                        <td style={{ paddingLeft: 18 }}><span className="linha" style={{ gap: 10 }}><Avatar nome={l.nome} tam={32} /><span><b style={{ fontWeight: 600 }}>{l.nome}</b><small className="fraco" style={{ display: "block" }}>{NOME_PLANO[l.plano]}</small></span></span></td>
                        <td className="so-pc num">{diaMes(l.vencimento)}<small className="fraco" style={{ display: "block" }}>{l.estado === "pago" ? `pago no ${l.forma}` : l.dias < 0 ? `há ${-l.dias} dias` : l.dias === 0 ? "hoje" : `em ${l.dias} dias`}</small></td>
                        <td className="num">{reais(l.valor)}</td>
                        <td className="so-pc"><Chip tipo={ESTADO[l.estado].t}>{ESTADO[l.estado].r}</Chip></td>
                        <td style={{ textAlign: "right", paddingRight: 16 }}>{l.estado !== "pago" ? <Botao tipo={l.estado === "atraso" ? "escuro" : "claro"} aoClicar={() => setPagar(l)}>Marcar pago</Botao> : <Icone nome="check" tam={18} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Entra>
            <div className="col">
              {dados.planos.map((p, i) => (
                <Entra key={p.chave} i={5 + i} como="section" className={i === 1 ? "escuro plano" : "vidro plano"} rotulo={`Plano ${p.nome}`}>
                  <div className="linha entre"><b style={{ fontSize: 15, fontWeight: 600 }}>{p.nome}</b>{i === 1 && <Chip tipo="cheio">Mais escolhido</Chip>}</div>
                  <div className="linha" style={{ alignItems: "baseline", gap: 6, marginTop: 10 }}><b style={{ fontSize: 30, fontWeight: 300, letterSpacing: "-.03em" }}>{reais(p.valor)}</b><small className={i === 1 ? "" : "sec"}>{p.meses === 1 ? "por mês" : `a cada ${p.meses} meses`}</small></div>
                  <small className={i === 1 ? "" : "sec"}>{p.meses > 1 ? `${reais(Math.round(p.valor / p.meses))} por mês · ` : ""}{plural(p.alunos, "aluno", "alunos")}</small>
                </Entra>
              ))}
            </div>
          </div>
        </>
      )}
      <Folha aberta={!!pagar} aoFechar={() => setPagar(null)} rotulo="Registrar pagamento" largura={460}>
        {pagar && <Pagar linha={pagar} aoFechar={() => setPagar(null)} />}
      </Folha>
    </>
  );
}

function Pagar({ linha, aoFechar }: { linha: Linha; aoFechar: () => void }) {
  const [forma, setForma] = useState<"pix" | "cartão" | "dinheiro">("pix");
  const [ocupado, setOcupado] = useState(false);
  const confirmar = async () => {
    setOcupado(true);
    try { await api(`/cobrancas/${linha.id}/pagar`, { corpo: { forma } }); pulsar(); avisar(`Pagamento de ${primeiroNome(linha.nome)} registrado · próxima cobrança criada`); dadosMudaram(); aoFechar(); }
    catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="linha" style={{ gap: 12 }}><Avatar nome={linha.nome} tam={48} /><div><h2 style={{ fontSize: 24, fontWeight: 400, letterSpacing: "-.03em" }}>{linha.nome}</h2><small className="sec">Plano {NOME_PLANO[linha.plano]?.toLowerCase()} · vencimento {diaMes(linha.vencimento)}</small></div></div>
      <div className="vidro solido" style={{ textAlign: "center" }}><small className="sec">Valor</small><div style={{ fontSize: 40, fontWeight: 300, letterSpacing: "-.03em" }}>{reais(linha.valor)}</div></div>
      <div><span className="campo" style={{ marginBottom: 8 }}>Como pagou</span>
        <Segmentado rotulo="Forma de pagamento" valor={forma} aoMudar={setForma} opcoes={[{ valor: "pix", rotulo: "Pix" }, { valor: "cartão", rotulo: "Cartão" }, { valor: "dinheiro", rotulo: "Dinheiro" }]} />
      </div>
      <p className="sec" style={{ fontSize: 12.5 }}>Registro da demonstração: nenhum valor é cobrado de verdade.</p>
      <div className="linha" style={{ gap: 8 }}><Botao tipo="principal" grande aoClicar={confirmar} desativado={ocupado}><Icone nome="check" tam={18} />{ocupado ? "Registrando…" : "Confirmar pagamento"}</Botao><Botao tipo="fantasma" aoClicar={aoFechar}>Cancelar</Botao></div>
    </div>
  );
}
