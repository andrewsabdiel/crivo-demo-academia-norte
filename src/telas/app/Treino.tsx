// App do aluno: o treino de hoje em cards com foto; as séries feitas aparecem como pontos que se acendem.
import { useApi } from "../../base/api";
import { CardFx } from "../../base/CardFx";
import { plural } from "../../base/formato";
import { Anel, Cabeca, Carregando, Chip, Entra, Falha, Icone, Link } from "../../base/ui";

export type ExApp = { id: number; ordem: number; nome: string; imagem: string | null; grupo: string; series: number; reps: string; carga: string; carga_padrao: string | null; descanso: string; obs: string | null; feitas: number };
type Dados = { nome: string; grupos: string; personal: string; exercicios: ExApp[]; feitos: number; minutos: number; ajustados: number };

export function SeriesPontos({ feitas, series, grande }: { feitas: number; series: number; grande?: boolean }) {
  return (
    <span className={`series ${grande ? "grande" : ""}`} role="img" aria-label={`${feitas} de ${series} séries feitas`}>
      {Array.from({ length: series }, (_, i) => <span key={i} className={i < feitas ? "feita" : ""} />)}
    </span>
  );
}

export function AppTreino() {
  const { dados, erro, recarregar } = useApi<Dados>("/app/treino");
  const total = dados?.exercicios.length ?? 0;
  const pct = dados && total ? Math.round((dados.feitos / total) * 100) : 0;
  const proximo = dados?.exercicios.find((e) => e.feitas < e.series);
  return (
    <>
      <Cabeca titulo={"Treino A"} sub={dados ? `${dados.grupos} · cerca de ${dados.minutos} min · montado por ${dados.personal}` : " "} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={480} /> : (
        <>
          <CardFx efeito="vidro" opac={0.42} rotulo="Andamento do treino" className="app-andamento">
            <div className="linha quebra" style={{ gap: 20 }}>
              <Anel pct={pct} tam={84} cor="var(--acento)" centro={<b className="num">{dados.feitos}/{total}</b>} legenda="exercícios" />
              <div style={{ flex: "1 1 240px" }}>
                <b style={{ fontSize: 17, fontWeight: 600 }}>{dados.feitos === total ? "Treino concluído. Mandou bem!" : dados.feitos === 0 ? "Pronto para começar" : `${plural(total - dados.feitos, "exercício falta", "exercícios faltam")}`}</b>
                <p className="sec" style={{ fontSize: 13, marginTop: 4 }}>{dados.ajustados ? `${plural(dados.ajustados, "carga foi ajustada", "cargas foram ajustadas")} pelo Bruno por causa do ombro.` : "Registre cada série ao terminar."}</p>
              </div>
              {proximo && <Link para={`/app/treino/${proximo.id}`} className="botao principal-b grande"><Icone nome="play" tam={18} />{dados.feitos === 0 ? "Começar" : "Continuar"}</Link>}
            </div>
          </CardFx>
          <div className="app-exercicios">
            {dados.exercicios.map((e, i) => {
              const feito = e.feitas >= e.series;
              return (
                <Entra key={e.id} i={i + 1} className={`vidro app-ex ${feito ? "feito" : ""}`}>
                  <Link para={`/app/treino/${e.id}`} className="app-ex-link" rotulo={`${e.nome}, ${e.series} séries de ${e.reps}, ${e.carga}${feito ? ", feito" : ""}`}>
                    <span className="app-ex-foto">{e.imagem ? <img src={`/imagens/${e.imagem}.jpg`} alt="" loading="lazy" /> : <Icone nome="treinos" tam={28} />}{feito && <span className="app-ex-ok"><Icone nome="check" tam={18} /></span>}</span>
                    <span className="app-ex-texto">
                      <b>{e.nome}</b>
                      <small className="sec">{e.series} × {e.reps} · {e.carga} · descanso {e.descanso}</small>
                      <span className="linha quebra" style={{ gap: 8, marginTop: 8 }}>
                        <SeriesPontos feitas={e.feitas} series={e.series} />
                        {e.carga_padrao && <Chip tipo="acento">carga ajustada</Chip>}
                        {e.obs && <Chip>observação do Bruno</Chip>}
                      </span>
                    </span>
                    <Icone nome="seta" tam={18} cor="var(--ter)" />
                  </Link>
                </Entra>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
