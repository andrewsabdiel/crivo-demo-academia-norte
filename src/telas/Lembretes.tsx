// Lembretes: quem precisa de uma mensagem hoje, em grupos (sumidos, plano vencendo, aniversário, avaliação).
// A mensagem pronta aparece num card escuro, editável. Na demonstração nada sai do sistema: "Abrir no WhatsApp"
// só marca a pessoa como avisada e explica isso.
import { useEffect, useMemo, useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { CardFx } from "../base/CardFx";
import { plural, primeiroNome } from "../base/formato";
import { Anel, Avatar, Botao, Cabeca, Carregando, Chip, Entra, Falha, Icone, Link, Rola, Trilho, avisar } from "../base/ui";

type Item = { aluno_id: number; nome: string; telefone: string | null; motivo: string; detalhe: string; texto: string; avisado: boolean };
type Grupo = { chave: string; titulo: string; regra: string; itens: Item[] };
type Dados = { grupos: Grupo[]; total: number; avisados: number };

export function TelaLembretes() {
  const { dados, erro, recarregar } = useApi<Dados>("/lembretes");
  const [sel, setSel] = useState<{ id: number; motivo: string } | null>(null);
  const todos = useMemo(() => dados?.grupos.flatMap((g) => g.itens) ?? [], [dados]);
  useEffect(() => {
    if (!dados || (sel && todos.some((i) => i.aluno_id === sel.id && i.motivo === sel.motivo))) return;
    const primeiro = todos.find((i) => !i.avisado) ?? todos[0];
    if (primeiro) setSel({ id: primeiro.aluno_id, motivo: primeiro.motivo });
  }, [dados, todos, sel]);
  const atual = todos.find((i) => sel && i.aluno_id === sel.id && i.motivo === sel.motivo) ?? null;
  const proximo = () => { const i = todos.findIndex((x) => x === atual); const n = todos.slice(i + 1).find((x) => !x.avisado) ?? todos.find((x) => !x.avisado && x !== atual); if (n) setSel({ id: n.aluno_id, motivo: n.motivo }); };
  const pct = dados && dados.total ? Math.round((dados.avisados / dados.total) * 100) : 0;
  const prepararGrupo = async (g: Grupo) => {
    const ids = g.itens.filter((i) => !i.avisado).map((i) => i.aluno_id);
    if (!ids.length) return;
    try { await api("/lembretes", { corpo: { motivo: g.chave, alunos: ids } }); avisar(`${plural(ids.length, "pessoa marcada", "pessoas marcadas")} como avisada em ${g.titulo.toLowerCase()}`); dadosMudaram(); }
    catch (e) { avisar((e as Error).message); }
  };

  return (
    <>
      <Cabeca titulo={"Lembretes\nde hoje"} sub={dados ? `${plural(dados.total, "pessoa precisa", "pessoas precisam")} de uma mensagem · ${dados.avisados} já avisadas` : " "} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={520} /> : (
        <div className="g lembretes-g">
          <div className="col">
            <CardFx efeito="vidro" opac={0.4} rotulo="Andamento">
              <div className="linha quebra" style={{ gap: 20 }}>
                <Anel pct={pct} tam={80} centro={<b className="num">{pct}%</b>} legenda="avisados" />
                <div style={{ flex: "1 1 220px" }}>
                  <div className="linha entre" style={{ fontSize: 13 }}><span><b className="num"><Rola valor={dados.avisados} /></b> de {dados.total} avisados</span><span className="sec">nesta semana</span></div>
                  <div style={{ marginTop: 10 }}><Trilho pct={pct} /></div>
                  <p className="sec" style={{ fontSize: 12, marginTop: 10 }}>Cada mensagem já vem escrita. Você revisa, abre a conversa e marca como avisado.</p>
                </div>
              </div>
            </CardFx>
            {dados.grupos.map((g, gi) => (
              <Entra key={g.chave} i={gi + 1} como="section" className="vidro" rotulo={g.titulo}>
                <div className="cab-card">
                  <div><h2 className="h">{g.titulo} <span className="num fraco">{g.itens.length}</span></h2><small className="fraco">{g.regra}</small></div>
                  {g.itens.some((i) => !i.avisado) && g.itens.length > 1 && <Botao tipo="fantasma" aoClicar={() => prepararGrupo(g)}>Marcar todos</Botao>}
                </div>
                {g.itens.length === 0 && <p className="sec" style={{ fontSize: 13 }}>Ninguém hoje.</p>}
                {g.itens.map((i) => {
                  const ativo = atual === i;
                  return (
                    <button key={`${i.motivo}${i.aluno_id}`} type="button" className={`lembrete ${ativo ? "ativo" : ""}`} aria-pressed={ativo} onClick={() => { setSel({ id: i.aluno_id, motivo: i.motivo }); if (innerWidth <= 1100) document.querySelector(".lembrete-lado")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
                      <Avatar nome={i.nome} tam={34} />
                      <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}><b style={{ display: "block", fontSize: 13.5, fontWeight: 600 }}>{i.nome}</b><small className="fraco">{i.detalhe}</small></span>
                      {i.avisado ? <Chip><Icone nome="check" tam={13} />Avisado</Chip> : <Icone nome="seta" tam={15} cor="var(--ter)" />}
                    </button>
                  );
                })}
              </Entra>
            ))}
          </div>
          <div className="lembrete-lado">
            {atual ? <Mensagem key={`${atual.motivo}${atual.aluno_id}`} item={atual} aoProximo={proximo} /> : (
              <div className="escuro"><p>Nenhum lembrete para hoje.</p></div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Mensagem({ item, aoProximo }: { item: Item; aoProximo: () => void }) {
  const [texto, setTexto] = useState(item.texto);
  const [ocupado, setOcupado] = useState(false);
  const [explicou, setExplicou] = useState(false);
  const marcar = async () => {
    setOcupado(true);
    try {
      await api("/lembretes", { corpo: { motivo: item.motivo, aluno_id: item.aluno_id, texto } });
      setExplicou(true);
      avisar(`${primeiroNome(item.nome)} marcado como avisado`);
      dadosMudaram();
    } catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); avisar("Texto copiado"); } catch { avisar("Não deu para copiar neste navegador"); } };
  return (
    <Entra i={2} como="section" className="escuro mensagem" rotulo={`Mensagem para ${item.nome}`}>
      <div className="linha" style={{ gap: 12 }}>
        <Avatar nome={item.nome} tam={44} />
        <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 15, fontWeight: 600 }}>{item.nome}</b><br /><small>{item.detalhe}</small></div>
        {item.avisado && <Chip tipo="escuro-ch"><Icone nome="check" tam={13} />Avisado</Chip>}
      </div>
      <label className="rotulo" htmlFor="texto-lembrete" style={{ marginTop: 18, display: "block" }}>Mensagem pronta</label>
      <div className="balao">
        <textarea id="texto-lembrete" value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} />
      </div>
      <div className="col" style={{ gap: 8, marginTop: 14 }}>
        <Botao tipo="principal" grande cheio aoClicar={marcar} desativado={ocupado}><Icone nome="zap" tam={18} />{item.avisado ? "Abrir de novo" : "Abrir no WhatsApp"}</Botao>
        <div className="linha" style={{ gap: 8 }}>
          <Botao cheio aoClicar={copiar}>Copiar texto</Botao>
          <Botao cheio aoClicar={aoProximo}>Próximo<Icone nome="seta" tam={16} /></Botao>
        </div>
      </div>
      {explicou && (
        <p className="aviso-demo" role="status">Nesta demonstração nenhuma mensagem sai do sistema. No sistema de verdade, o WhatsApp abre com o texto pronto para {primeiroNome(item.nome)}.</p>
      )}
      <p style={{ fontSize: 11.5, marginTop: 14 }} className="fraco">Telefone fictício: {item.telefone ?? "sem telefone"} · <Link para={`/alunos/${item.aluno_id}`} className="alvo" estilo={{ color: "inherit" }}>ver ficha</Link></p>
    </Entra>
  );
}
