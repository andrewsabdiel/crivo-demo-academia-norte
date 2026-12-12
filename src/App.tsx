// Rotas da demonstração. A casca do painel fica montada entre as telas: só o conteúdo troca,
// o vidro não "condensa" de novo e a pílula do menu desliza até o item novo.
import { Component, useEffect } from "react";
import { casar, useCaminho } from "./base/rota";
import { Avisos } from "./base/ui";
import { CascaApp, CascaPainel, Fundo } from "./casca";
import { TelaHoje } from "./telas/Hoje";
import { TelaAlunos } from "./telas/Alunos";
import { TelaAulas } from "./telas/Aulas";
import { TelaLembretes } from "./telas/Lembretes";
import { TelaPlanos } from "./telas/Planos";
import { TelaAvaliacoes } from "./telas/Avaliacoes";
import { TelaTreinos } from "./telas/Treinos";
import { TelaMomento } from "./telas/Momento";
import { AppInicio } from "./telas/app/Inicio";
import { AppAulas } from "./telas/app/Aulas";
import { AppTreino } from "./telas/app/Treino";
import { AppExercicio } from "./telas/app/Exercicio";

type Rota = { padrao: string; casca: "painel" | "app" | "livre"; ativo: string; titulo: string; tela: (p: Record<string, string>) => React.ReactNode; migalha?: (p: Record<string, string>) => { rotulo: string; para?: string }[] };

const ROTAS: Rota[] = [
  { padrao: "/", casca: "painel", ativo: "hoje", titulo: "Hoje", tela: () => <TelaHoje />, migalha: () => [{ rotulo: "Hoje" }, { rotulo: "Visão do dia" }] },
  { padrao: "/alunos", casca: "painel", ativo: "alunos", titulo: "Alunos", tela: () => <TelaAlunos />, migalha: () => [{ rotulo: "Alunos", para: "/alunos" }, { rotulo: "Todos" }] },
  { padrao: "/alunos/:id", casca: "painel", ativo: "alunos", titulo: "Ficha do aluno", tela: (p) => <TelaAlunos ficha={Number(p.id)} />, migalha: () => [{ rotulo: "Alunos", para: "/alunos" }, { rotulo: "Ficha" }] },
  { padrao: "/aulas", casca: "painel", ativo: "aulas", titulo: "Aulas da semana", tela: () => <TelaAulas />, migalha: () => [{ rotulo: "Aulas", para: "/aulas" }, { rotulo: "Semana" }] },
  { padrao: "/lembretes", casca: "painel", ativo: "lembretes", titulo: "Lembretes", tela: () => <TelaLembretes />, migalha: () => [{ rotulo: "Lembretes", para: "/lembretes" }, { rotulo: "Hoje" }] },
  { padrao: "/planos", casca: "painel", ativo: "planos", titulo: "Planos e cobrança", tela: () => <TelaPlanos />, migalha: () => [{ rotulo: "Planos e cobrança", para: "/planos" }, { rotulo: "Este mês" }] },
  { padrao: "/avaliacoes", casca: "painel", ativo: "avaliacoes", titulo: "Avaliações físicas", tela: () => <TelaAvaliacoes />, migalha: () => [{ rotulo: "Avaliações", para: "/avaliacoes" }, { rotulo: "Esta semana" }] },
  { padrao: "/treinos", casca: "painel", ativo: "treinos", titulo: "Treinos", tela: () => <TelaTreinos aluno={1} />, migalha: () => [{ rotulo: "Treinos", para: "/treinos" }, { rotulo: "Lucas Ferreira" }] },
  { padrao: "/treinos/:id", casca: "painel", ativo: "treinos", titulo: "Treinos", tela: (p) => <TelaTreinos aluno={Number(p.id)} />, migalha: () => [{ rotulo: "Treinos", para: "/treinos" }, { rotulo: "Ficha de treino" }] },
  { padrao: "/momento", casca: "livre", ativo: "", titulo: "A aluna sumida volta", tela: () => <TelaMomento /> },
  { padrao: "/app", casca: "app", ativo: "inicio", titulo: "App do aluno", tela: () => <AppInicio /> },
  { padrao: "/app/aulas", casca: "app", ativo: "aulas", titulo: "Reservar aula", tela: () => <AppAulas /> },
  { padrao: "/app/treino", casca: "app", ativo: "treino", titulo: "Treino de hoje", tela: () => <AppTreino /> },
  { padrao: "/app/treino/:id", casca: "app", ativo: "treino", titulo: "Exercício", tela: (p) => <AppExercicio id={Number(p.id)} /> },
];

/** Se uma tela quebrar, mostra um aviso no lugar dela em vez de apagar a página inteira. */
class Protecao extends Component<{ children: React.ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="vidro" role="alert" style={{ marginTop: 24 }}>
        <p style={{ fontWeight: 600 }}>Esta tela não carregou.</p>
        <p className="sec" style={{ fontSize: 13, margin: "4px 0 12px" }}>Recarregue a página. Se continuar, use "Recomeçar com os dados de exemplo" no menu de três pontos.</p>
        <button type="button" className="botao" onClick={() => location.reload()}>Recarregar</button>
      </div>
    );
  }
}

export function App() {
  const caminho = useCaminho();
  let rota = ROTAS[0], params: Record<string, string> = {};
  for (const r of ROTAS) { const p = casar(r.padrao, caminho); if (p) { rota = r; params = p; break; } }

  useEffect(() => { document.title = `${rota.titulo} · Academia Norte`; }, [rota.titulo]);

  const tela = <Protecao key={caminho.split("?")[0]}>{rota.tela(params)}</Protecao>;
  return (
    <>
      <a href="#conteudo" className="so-leitor">Pular para o conteúdo</a>
      <Fundo />
      {rota.casca === "painel" && <CascaPainel ativo={rota.ativo} migalha={rota.migalha?.(params) ?? []}>{tela}</CascaPainel>}
      {rota.casca === "app" && <CascaApp ativo={rota.ativo}>{tela}</CascaApp>}
      {rota.casca === "livre" && tela}
      <Avisos />
    </>
  );
}
