// Treinos: o treino do aluno em cards com foto. Carga e observação se editam no próprio card (salvam ao sair do campo);
// exercício novo vem da biblioteca; a restrição do aluno fica num aviso no topo.
import { useEffect, useState } from "react";
import { api, dadosMudaram, useApi } from "../base/api";
import { maiuscula, plural } from "../base/formato";
import { ir } from "../base/rota";
import { Avatar, Botao, Cabeca, Carregando, Chip, Entra, Falha, Icone, Link, avisar } from "../base/ui";

type Ex = { id: number; ordem: number; nome: string; imagem: string | null; grupo: string; series: number; reps: string; carga: string; carga_padrao: string | null; descanso: string; obs: string | null };
type Dados = { aluno: { id: number; nome: string; modalidade: string; restricao: string | null; personal: string | null; objetivo: string | null }; exercicios: Ex[]; alunos: { id: number; nome: string; modalidade: string }[]; biblioteca: { nome: string; imagem: string | null; grupo: string }[] };

export function TelaTreinos({ aluno }: { aluno: number }) {
  const { dados, erro, recarregar } = useApi<Dados>(`/treinos/${aluno}`);
  const [novo, setNovo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const faltam = dados ? dados.biblioteca.filter((b) => !dados.exercicios.some((e) => e.nome === b.nome)) : [];
  const adicionar = async () => {
    if (!novo) return;
    setOcupado(true);
    try { await api(`/treinos/${aluno}/exercicios`, { corpo: { nome: novo } }); avisar(`${novo} entrou no treino`); setNovo(""); dadosMudaram(); }
    catch (e) { avisar((e as Error).message); } finally { setOcupado(false); }
  };
  const a = dados?.aluno;
  return (
    <>
      <Cabeca titulo={"Treino\nde hoje"} sub={a ? `${a.nome} · ${maiuscula(a.modalidade)} · ${plural(dados!.exercicios.length, "exercício", "exercícios")}${a.personal ? ` · com ${a.personal}` : ""}` : " "}
        direita={dados && (
          <label className="busca" style={{ flex: "0 1 300px", paddingRight: 8 }}>
            <Avatar nome={dados.aluno.nome} tam={34} />
            <select aria-label="Escolher aluno" value={aluno} onChange={(e) => ir(`/treinos/${e.target.value}`)} style={{ border: 0, background: "transparent", flex: 1, minWidth: 0, fontWeight: 600, outline: "none" }}>
              {dados.alunos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </label>
        )} />
      {erro && <Falha texto={erro} tentar={recarregar} />}
      {!dados ? <Carregando altura={520} /> : (
        <>
          {a!.restricao && (
            <Entra i={0} className="vidro restricao-aviso" rotulo="Restrição do aluno">
              <span className="icone-escuro" style={{ background: "var(--critico)" }}><Icone nome="atencao" tam={18} /></span>
              <div style={{ flex: 1 }}><b style={{ fontWeight: 600 }}>{a!.restricao}</b><br /><small className="sec">As cargas marcadas como ajustadas já levam isso em conta.</small></div>
              <Link para={`/alunos/${a!.id}`} className="alvo" estilo={{ fontSize: 12.5, fontWeight: 600 }}>Ver ficha</Link>
            </Entra>
          )}
          <div className="treinos-grade">
            {dados.exercicios.map((e, i) => <CardExercicio key={e.id} e={e} i={i + 1} />)}
            <Entra i={dados.exercicios.length + 1} como="section" className="vidro adicionar" rotulo="Adicionar exercício">
              <span className="icone-escuro" style={{ width: 48, height: 48 }}><Icone nome="mais" tam={22} /></span>
              <b style={{ fontWeight: 600 }}>Adicionar exercício</b>
              <select className="entrada" aria-label="Exercício da biblioteca" value={novo} onChange={(e) => setNovo(e.target.value)}>
                <option value="">Escolha da biblioteca</option>
                {faltam.map((b) => <option key={b.nome} value={b.nome}>{b.nome} · {b.grupo}</option>)}
              </select>
              <Botao tipo="escuro" cheio aoClicar={adicionar} desativado={!novo || ocupado}>Adicionar ao treino</Botao>
            </Entra>
          </div>
        </>
      )}
    </>
  );
}

function CardExercicio({ e, i }: { e: Ex; i: number }) {
  const [carga, setCarga] = useState(e.carga);
  const [obs, setObs] = useState(e.obs ?? "");
  useEffect(() => { setCarga(e.carga); setObs(e.obs ?? ""); }, [e.carga, e.obs]);
  const salvar = async (campo: "carga" | "obs", valor: string) => {
    if ((campo === "carga" ? e.carga : e.obs ?? "") === valor) return;
    try { await api(`/exercicios/${e.id}`, { metodo: "PATCH", corpo: { [campo]: valor } }); avisar(campo === "carga" ? `Carga de ${e.nome.toLowerCase()} salva` : "Observação salva"); dadosMudaram(); }
    catch (err) { avisar((err as Error).message); }
  };
  const remover = async () => {
    try { await api(`/exercicios/${e.id}`, { metodo: "DELETE" }); avisar(`${e.nome} saiu do treino`); dadosMudaram(); } catch (err) { avisar((err as Error).message); }
  };
  return (
    <Entra i={i} como="section" className="vidro exercicio" rotulo={e.nome}>
      <div className="exercicio-foto">
        {e.imagem ? <img src={`/imagens/${e.imagem}.jpg`} alt="" loading="lazy" /> : <span className="sem-foto"><Icone nome="treinos" tam={34} /></span>}
        <span className="exercicio-ordem num">{e.ordem}</span>
        <button type="button" className="exercicio-remover" aria-label={`Remover ${e.nome}`} onClick={remover}><Icone nome="mais" tam={16} /></button>
      </div>
      <div style={{ padding: "14px 16px 16px", display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        <div><b style={{ fontSize: 15, fontWeight: 600 }}>{e.nome}</b><br /><small className="fraco">{e.grupo}</small></div>
        <div className="linha quebra" style={{ gap: 6 }}>
          <Chip>{e.series} × {e.reps}</Chip><Chip>descanso {e.descanso}</Chip>
          {e.carga_padrao && <Chip tipo="acento">ajustada · padrão {e.carga_padrao}</Chip>}
        </div>
        <label className="campo">Carga<input value={carga} onChange={(x) => setCarga(x.target.value)} onBlur={() => salvar("carga", carga)} onKeyDown={(x) => { if (x.key === "Enter") (x.target as HTMLInputElement).blur(); }} /></label>
        <label className="campo">Observação para o aluno<textarea value={obs} onChange={(x) => setObs(x.target.value)} onBlur={() => salvar("obs", obs)} placeholder="Aparece no app do aluno" style={{ minHeight: 64 }} /></label>
      </div>
    </Entra>
  );
}
