// Monta os dados de exemplo de uma caixa de areia nova, relativos ao horário de agora.
import { BIBLIOTECA, DESTAQUES, GRADE, PLANOS, TREINO_A_LUCAS, TREINO_A_PADRAO, geraOutros, sorte } from "./dados";
import { DIA_MS, dataLocal, diaDaSemana, horaLocal, inicioDoDia, instante, mmdd, somaDias } from "./tempo";

type V = string | number | null;
const q = (v: V) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);

function inserts(tabela: string, colunas: string[], linhas: V[][], lote = 150): string[] {
  const out: string[] = [];
  for (let i = 0; i < linhas.length; i += lote) {
    const vals = linhas.slice(i, i + lote).map((l) => `(${l.map(q).join(",")})`).join(",");
    out.push(`INSERT INTO ${tabela} (${colunas.join(",")}) VALUES ${vals}`);
  }
  return out;
}

export const TABELAS = ["alunos", "checkins", "aulas", "reservas", "cobrancas", "lembretes", "avaliacoes", "exercicios", "series_feitas"];

export function sqlSemente(sb: string, agora = Date.now()): string[] {
  const r = sorte();
  const hoje = dataLocal(agora);
  const iniHoje = inicioDoDia(agora);
  const hora = horaLocal(agora);
  const aberta = hora >= 6 && hora < 23;

  // ---------- alunos ----------
  type A = { id: number; nome: string; modalidade: string; plano: string; sumido: number | null; restricao: string | null; objetivo: string | null };
  const alunos: A[] = DESTAQUES.map(([nome, modalidade, plano, sumido, restricao, objetivo], i) => ({ id: i + 1, nome, modalidade, plano, sumido, restricao, objetivo }));
  geraOutros(52, r).forEach((o, i) => alunos.push({ id: 13 + i, ...o, sumido: null, restricao: null, objetivo: null }));

  const linhasAlunos = alunos.map((a) => {
    const desde = a.id === 1 ? agora - 240 * DIA_MS : a.id > 52 ? agora - Math.floor(2 + r() * 26) * DIA_MS : agora - Math.floor(40 + r() * 560) * DIA_MS;
    const nasc = a.id >= 13 && a.id <= 15 ? mmdd(hoje) : `${String(1 + Math.floor(r() * 12)).padStart(2, "0")}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`;
    const tel = `(11) 9${String(Math.floor(1000 + r() * 8999))}-${String(Math.floor(1000 + r() * 8999))}`;
    const personal = a.restricao || a.id % 4 === 0 ? "Bruno Reis" : null;
    return [sb, a.id, a.nome, tel, nasc, a.modalidade, a.plano, desde, "ativo", a.restricao, a.objetivo, personal];
  });

  const desdeDe = new Map(linhasAlunos.map((l) => [l[1] as number, l[7] as number]));

  // ---------- check-ins ----------
  const checkins: V[][] = [];
  const addCk = (aluno: number, em: number, origem = "recepcao") => checkins.push([sb, checkins.length + 1, aluno, em, origem]);
  // horários com o movimento de uma academia: pico às 7h e entre 18h e 20h, vale no meio da tarde
  const PESOS = [3, 7, 6, 3, 2, 2, 4, 4, 2, 2, 2, 4, 8, 10, 9, 6, 3]; // 6h ... 22h
  const somaPesos = PESOS.reduce((s, x) => s + x, 0);
  const horaSorteada = () => { let x = r() * somaPesos; for (let h = 0; h < PESOS.length; h++) { x -= PESOS[h]; if (x <= 0) return 6 + h + r(); } return 21.5; };
  const horaAleatoria = (dia: number) => iniHoje + dia * DIA_MS + Math.floor(horaSorteada() * 3600_000);

  for (const a of alunos) {
    if (a.sumido !== null) {
      for (const extra of [9, 5, 2, 0]) addCk(a.id, iniHoje - (a.sumido + extra) * DIA_MS + Math.floor((17 + r() * 3) * 3600_000));
      continue;
    }
    const dias = a.id === 1 ? 56 : 14;
    const p = a.id === 1 ? 0.5 : 0.3 + r() * 0.3;
    for (let d = dias; d >= 1; d--) if (r() < p) addCk(a.id, horaAleatoria(-d), a.id === 1 ? "app" : "recepcao");
  }
  if (aberta) {
    const inicioAbertura = iniHoje + 6 * 3600_000;
    const recentes: [number, number][] = [[9, 4], [10, 7], [11, 9], [12, 13]];
    for (const [id, min] of recentes) addCk(id, agora - min * 60_000);
    let noSalao = 0;
    for (const a of alunos) {
      if (a.id <= 12 || r() > 0.55) continue;
      // parte das pessoas chegou na última hora e meia (estão no salão agora)
      const fim = agora - 2 * 60_000;
      const em = noSalao < 10 && fim - 90 * 60_000 > inicioAbertura
        ? fim - Math.floor(r() * 85 * 60_000)
        : (() => {
            for (let k = 0; k < 12; k++) { const t = iniHoje + Math.floor(horaSorteada() * 3600_000); if (t >= inicioAbertura && t < fim - 95 * 60_000) return t; }
            return inicioAbertura + Math.floor(r() * Math.max(0, fim - 95 * 60_000 - inicioAbertura));
          })();
      if (em >= fim - 90 * 60_000) noSalao++;
      addCk(a.id, em);
    }
  }

  // ---------- aulas e reservas ----------
  const aulas: V[][] = [];
  const aulaDe: { id: number; nome: string; dia: number; hora: string; vagas: number }[] = [];
  for (const g of GRADE) for (const dia of g.dias) {
    const id = aulas.length + 1;
    aulas.push([sb, id, g.nome, g.professor, g.sala, dia, g.hora, g.duracao, g.vagas]);
    aulaDe.push({ id, nome: g.nome, dia, hora: g.hora, vagas: g.vagas });
  }
  const frequentes = alunos.filter((a) => a.sumido === null && a.id !== 1).map((a) => a.id);
  const reservas: V[][] = [];
  const ocupacaoHoje: Record<string, number> = { "Funcional 18:00": 22, "Spinning 19:00": 20, "Pilates 20:00": 9, "Muay thai 21:00": 14 };
  for (let d = 0; d < 7; d++) {
    const data = somaDias(hoje, d);
    const ds = diaDaSemana(data);
    for (const a of aulaDe.filter((x) => x.dia === ds)) {
      const fixo = d === 0 ? ocupacaoHoje[`${a.nome} ${a.hora}`] : undefined;
      const n = Math.min(a.vagas, fixo ?? Math.round(a.vagas * (0.3 + 0.55 * r())));
      const pool = [...frequentes].sort(() => r() - 0.5).slice(0, n);
      for (const aluno of pool) reservas.push([sb, reservas.length + 1, a.id, aluno, data, agora - Math.floor(r() * 3) * DIA_MS]);
    }
  }
  // Lucas já reservou o próximo funcional das 18h que ainda não começou
  for (let d = 0; d < 7; d++) {
    const data = somaDias(hoje, d);
    const a = aulaDe.find((x) => x.dia === diaDaSemana(data) && x.nome === "Funcional" && x.hora === "18:00");
    if (a && instante(data, a.hora) > agora) {
      const cheia = reservas.filter((x) => x[2] === a.id && x[4] === data);
      if (cheia.length >= a.vagas) reservas.splice(reservas.indexOf(cheia[0]), 1);
      reservas.push([sb, 0, a.id, 1, data, agora - DIA_MS]);
      break;
    }
  }
  reservas.forEach((x, i) => (x[1] = i + 1));

  // ---------- cobranças ----------
  const cobrancas: V[][] = [];
  const vencendo: Record<number, number> = { 13: 0, 14: 1, 15: 1, 16: 2, 17: 3, 18: 3, 19: 4, 20: 5, 21: 6, 22: 6, 23: 7 };
  const atrasos: Record<number, number> = { 2: -6, 7: -9, 24: -3 };
  for (const a of alunos) {
    const pl = PLANOS[a.plano];
    const off = atrasos[a.id] ?? vencendo[a.id] ?? (a.id === 1 ? 12 : 8 + ((a.id * 37) % (30 * pl.meses - 8)));
    // quem entrou nos últimos 30 dias pagou a primeira parcela no dia da matrícula
    const venc = a.id > 52 ? somaDias(dataLocal(desdeDe.get(a.id)!), 30 * pl.meses) : somaDias(hoje, off);
    // histórico pago: os ciclos anteriores desde a matrícula (até uns 5 meses para trás), para o mês passado ter receita real
    const ciclos = pl.meses === 1 ? 5 : pl.meses === 3 ? 2 : 1;
    const pagas: V[][] = [];
    for (let k = 1; k <= ciclos; k++) {
      const anterior = somaDias(venc, -30 * pl.meses * k);
      if (k > 1 && instante(anterior, "10:00") < desdeDe.get(a.id)! - DIA_MS) break;
      // uns pagam adiantado, outros com um ou dois dias de atraso
      const pagoEm = instante(anterior, "10:00") + Math.floor(r() * 5 - 2) * DIA_MS + Math.floor(r() * 9) * 3600_000;
      const forma = ["pix", "pix", "cartão", "dinheiro"][Math.floor(r() * 4)];
      pagas.unshift([sb, 0, a.id, pl.valor, anterior, pagoEm, forma]);
    }
    for (const x of pagas) { x[1] = cobrancas.length + 1; cobrancas.push(x); }
    cobrancas.push([sb, cobrancas.length + 1, a.id, pl.valor, venc, null, null]);
  }

  // ---------- lembretes já enviados ----------
  const lembretes: V[][] = [
    [sb, 1, 31, "aniversario", "Feliz aniversário! A equipe da Academia Norte deseja um ótimo dia.", agora - DIA_MS],
    [sb, 2, 40, "vencimento", "Oi! Seu plano vence em 3 dias. Quer renovar pelo Pix?", agora - 2 * DIA_MS],
    [sb, 3, 45, "sumido", "Oi! Sentimos sua falta nas últimas semanas. Te esperamos!", agora - 3 * DIA_MS],
  ];

  // ---------- avaliações ----------
  const av: V[][] = [];
  const addAv = (aluno: number, data: string, hora: string, feita = 0, peso: number | null = null, gordura: number | null = null, cintura: number | null = null, obs: string | null = null) =>
    av.push([sb, av.length + 1, aluno, data, hora, "Bruno Reis", feita, peso, gordura, cintura, obs]);
  addAv(1, somaDias(hoje, -90), "08:00", 1, 84.0, 22.4, 92, "Início do acompanhamento. Tendinite no ombro direito.");
  addAv(1, somaDias(hoje, -30), "08:00", 1, 82.6, 20.9, 89, "Boa evolução. Manter carga reduzida no ombro.");
  addAv(9, somaDias(hoje, -40), "17:00", 1, 63.2, 26.1, 74, null);
  addAv(10, somaDias(hoje, -55), "19:00", 1, 78.5, 17.8, 84, null);
  addAv(9, hoje, "19:30");
  addAv(10, hoje, "20:30");
  addAv(12, somaDias(hoje, 1), "08:00");
  addAv(11, somaDias(hoje, 2), "18:30");
  addAv(15, somaDias(hoje, 3), "07:30");
  addAv(20, somaDias(hoje, 5), "10:00");

  // ---------- treinos ----------
  const ex: V[][] = [];
  const addTreino = (aluno: number, linhas: typeof TREINO_A_LUCAS) => linhas.forEach(([nome, series, reps, carga, padrao, desc, obs], i) => {
    const b = BIBLIOTECA.find((x) => x.nome === nome)!;
    ex.push([sb, ex.length + 1, aluno, i + 1, nome, b.imagem, b.grupo, series, reps, carga, padrao, desc, obs]);
  });
  addTreino(1, TREINO_A_LUCAS);
  for (const id of [2, 9, 10, 12]) addTreino(id, TREINO_A_PADRAO);

  return [
    ...inserts("alunos", ["sb", "id", "nome", "telefone", "nascimento", "modalidade", "plano", "desde", "situacao", "restricao", "objetivo", "personal"], linhasAlunos),
    ...inserts("checkins", ["sb", "id", "aluno_id", "em", "origem"], checkins),
    ...inserts("aulas", ["sb", "id", "nome", "professor", "sala", "dia", "hora", "duracao", "vagas"], aulas),
    ...inserts("reservas", ["sb", "id", "aula_id", "aluno_id", "data", "criada"], reservas),
    ...inserts("cobrancas", ["sb", "id", "aluno_id", "valor", "vencimento", "pago_em", "forma"], cobrancas),
    ...inserts("lembretes", ["sb", "id", "aluno_id", "motivo", "texto", "enviado"], lembretes),
    ...inserts("avaliacoes", ["sb", "id", "aluno_id", "data", "hora", "avaliador", "feita", "peso", "gordura", "cintura", "obs"], av),
    ...inserts("exercicios", ["sb", "id", "aluno_id", "ordem", "nome", "imagem", "grupo", "series", "reps", "carga", "carga_padrao", "descanso", "obs"], ex),
  ];
}
