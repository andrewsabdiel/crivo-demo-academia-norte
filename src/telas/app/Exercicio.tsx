// App do aluno: um exercício. Foto grande, a carga do dia, as séries em pontos que se acendem ao registrar,
// as dicas e a observação do professor num card escuro. Anterior e próximo no rodapé.
import { useState } from "react";
import { api, dadosMudaram, useApi } from "../../base/api";
import { pulsar } from "../../base/CardFx";
import { Botao, Carregando, Chip, Entra, Falha, Icone, Link, Titulo, avisar } from "../../base/ui";
import { SeriesPontos, type ExApp } from "./Treino";

type Dados = { exercicio: ExApp; posicao: number; total: number; dicas: string[]; anterior: ExApp | null; proximo: ExApp | null; personal: string };

export function AppExercicio({ id }: { id: number }) {
  const { dados, erro, recarregar } = useApi<Dados>(`/app/exercicio/${id}`);
  const [ocupado, setOcupado] = useState(false);
  if (erro) return <Falha texto={erro} tentar={recarregar} />;
  if (!dados) return <Carregando altura={520} />;
  const e = dados.exercicio;
  const feito = e.feitas >= e.series;
  const registrar = async (desfazer = false) => {
    setOcupado(true);
    try {
      const r = await api<{ feitas: number; series: number }>("/app/series", { corpo: { exercicio_id: e.id, desfazer } });
      if (!desfazer) { pulsar(); avisar(r.feitas >= r.series ? `${e.nome} concluído` : `Série ${r.feitas} de ${r.series} registrada`); }
      dadosMudaram();
    } catch (err) { avisar((err as Error).message); } finally { setOcupado(false); }
  };
  return (
    <>
      <div className="linha entre" style={{ marginBottom: 14, gap: 10 }}>
        <Link para="/app/treino" className="botao fantasma" rotulo="Voltar ao treino"><Icone nome="voltar" tam={16} />Treino A</Link>
        <Chip>Exercício {dados.posicao} de {dados.total}</Chip>
      </div>
      <div className="g app-ex-g">
        <Entra i={0} className="app-ex-hero">
          {e.imagem ? <img src={`/imagens/${e.imagem}.jpg`} alt={`Demonstração: ${e.nome}`} /> : <span className="sem-foto"><Icone nome="treinos" tam={48} /></span>}
          <div className="app-ex-vidro">
            <span className="rotulo">{e.grupo}</span>
            <Titulo texto={e.nome} nivel={1} className="titulo titulo-ex" />
            <div className="linha quebra" style={{ gap: 18, marginTop: 10 }}>
              {[["Carga", e.carga], ["Séries", `${e.series} × ${e.reps}`], ["Descanso", e.descanso]].map(([r, v]) => (
                <div key={r}><small className="sec">{r}</small><div style={{ fontSize: 22, letterSpacing: "-.02em" }} className="num">{v}</div></div>
              ))}
            </div>
            {e.carga_padrao && <p style={{ fontSize: 12.5, marginTop: 8 }}><Chip tipo="acento">ajustada</Chip> <span className="sec">o padrão seria {e.carga_padrao}</span></p>}
          </div>
        </Entra>
        <div className="col">
          <Entra i={1} como="section" className="vidro" rotulo="Séries de hoje">
            <div className="cab-card"><h2 className="h">Séries de hoje</h2><b className="num">{e.feitas}/{e.series}</b></div>
            <SeriesPontos feitas={e.feitas} series={e.series} grande />
            <div className="col" style={{ gap: 8, marginTop: 16 }}>
              {feito ? (
                dados.proximo ? <Botao tipo="principal" grande cheio para={`/app/treino/${dados.proximo.id}`}>Próximo: {dados.proximo.nome}<Icone nome="seta" tam={18} /></Botao>
                  : <Botao tipo="principal" grande cheio para="/app/treino"><Icone nome="check" tam={18} />Fechar o treino</Botao>
              ) : <Botao tipo="principal" grande cheio aoClicar={() => registrar()} desativado={ocupado}><Icone nome="check" tam={18} />Registrar série {e.feitas + 1}</Botao>}
              {e.feitas > 0 && <Botao tipo="fantasma" cheio aoClicar={() => registrar(true)} desativado={ocupado}>Desfazer a última</Botao>}
            </div>
          </Entra>
          {e.obs && (
            <Entra i={2} como="section" className="escuro" rotulo={`Observação de ${dados.personal}`}>
              <div className="linha" style={{ gap: 10, marginBottom: 10 }}><span className="icone-escuro" style={{ background: "var(--acento)", color: "var(--texto)" }}><Icone nome="atencao" tam={18} /></span><b style={{ fontWeight: 600 }}>{dados.personal} deixou uma observação</b></div>
              <p style={{ fontSize: 14, lineHeight: 1.5 }}>{e.obs}</p>
            </Entra>
          )}
          <Entra i={3} como="section" className="vidro" rotulo="Como fazer">
            <h2 className="h" style={{ marginBottom: 8 }}>Como fazer</h2>
            <ol className="dicas">{dados.dicas.map((d) => <li key={d}>{d}</li>)}</ol>
          </Entra>
        </div>
      </div>
      <nav className="linha entre ex-nav" aria-label="Outros exercícios do treino" style={{ marginTop: 16, gap: 10 }}>
        {dados.anterior ? <Link para={`/app/treino/${dados.anterior.id}`} className="botao" rotulo={`Anterior: ${dados.anterior.nome}`}><Icone nome="voltar" tam={16} /><span>{dados.anterior.nome}</span></Link> : <span />}
        {dados.proximo && <Link para={`/app/treino/${dados.proximo.id}`} className="botao" rotulo={`Próximo: ${dados.proximo.nome}`}><span>{dados.proximo.nome}</span><Icone nome="seta" tam={16} /></Link>}
      </nav>
    </>
  );
}
