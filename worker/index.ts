// API da demonstração Academia Norte (Cloudflare Worker + Hono + D1).
// Cada visitante recebe uma "caixa de areia" (cookie sb) com uma cópia própria dos dados de exemplo.
// A caixa dura 24 h; "recomeçar" volta os dados ao estado inicial. O relógio da academia começa às 18h40.
import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { BIBLIOTECA, CAPACIDADE_SALAO, EQUIPE, PLANOS, dicasDe } from "./dados";
import { TABELAS, sqlSemente } from "./seed";
import { ESQUEMA } from "./esquema";
import { DIA_MS, dataLocal, diaDaSemana, horaLocal, inicioDoDia, instante, mmdd, somaDias } from "./tempo";

type Env = { Bindings: { DB: D1Database }; Variables: { sb: string; agora: number; expira: number } };
type C = Context<Env>;

const VIDA_MS = DIA_MS;
const ALUNO_APP = 1; // Lucas Ferreira, o aluno do app
const DIAS_SUMIDO = 10;
const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const app = new Hono<Env>().basePath("/api");

// ---------------------------------------------------------------- caixa de areia
async function apagarCaixa(db: D1Database, sb: string) {
  await db.batch(TABELAS.map((t) => db.prepare(`DELETE FROM ${t} WHERE sb = ?`).bind(sb)));
}

async function semear(db: D1Database, sb: string, criada: number) {
  // Sempre num dia útil às 18h40 (sábado e domingo voltam para a sexta), com a grade da noite cheia.
  let dia = dataLocal(criada);
  while (diaDaSemana(dia) === 0 || diaDaSemana(dia) === 6) dia = somaDias(dia, -1);
  const relogio = instante(dia, "18:40");
  const sql = sqlSemente(sb, relogio);
  await db.batch([
    db.prepare("INSERT OR REPLACE INTO caixas (id, criada, relogio, vista) VALUES (?, ?, ?, ?)").bind(sb, criada, relogio, criada),
    ...sql.map((s) => db.prepare(s)),
  ]);
  return relogio;
}

async function limparVelhas(db: D1Database, agoraReal: number) {
  const velhas = await db.prepare("SELECT id FROM caixas WHERE criada < ? LIMIT 5").bind(agoraReal - VIDA_MS - 3600_000).all<{ id: string }>();
  for (const { id } of velhas.results) {
    await apagarCaixa(db, id);
    await db.prepare("DELETE FROM caixas WHERE id = ?").bind(id).run();
  }
}

// crypto.randomUUID só existe em contexto seguro (HTTPS ou localhost); pelo IP da rede local, no celular, ele falta.
// getRandomValues existe em qualquer contexto, então monta o UUID v4 com ele quando preciso.
function novoId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

let esquemaPronto: Promise<unknown> | null = null;

app.use("*", async (c, next) => {
  const db = c.env.DB;
  esquemaPronto ??= db.batch(ESQUEMA.map((s) => db.prepare(s))).catch((e) => { esquemaPronto = null; throw e; });
  await esquemaPronto;
  const real = Date.now();
  let sb = getCookie(c, "sb");
  let caixa = sb ? await db.prepare("SELECT criada, relogio, vista FROM caixas WHERE id = ?").bind(sb).first<{ criada: number; relogio: number; vista: number }>() : null;
  if (!sb || !caixa || real - caixa.criada > VIDA_MS) {
    if (sb && caixa) await apagarCaixa(db, sb);
    sb = novoId();
    const relogio = await semear(db, sb, real);
    caixa = { criada: real, relogio, vista: real };
    setCookie(c, "sb", sb, { path: "/", httpOnly: true, sameSite: "Lax", maxAge: VIDA_MS / 1000, secure: new URL(c.req.url).protocol === "https:" });
    c.executionCtx.waitUntil(limparVelhas(db, real).catch(() => {}));
  } else if (real - caixa.vista > 10 * 60_000) {
    c.executionCtx.waitUntil(db.prepare("UPDATE caixas SET vista = ? WHERE id = ?").bind(real, sb).run().then(() => {}));
  }
  c.set("sb", sb);
  c.set("agora", caixa.relogio + (real - caixa.criada));
  c.set("expira", caixa.criada + VIDA_MS);
  c.header("Cache-Control", "no-store");
  await next();
});

app.onError((erro, c) => {
  console.error(erro);
  return c.json({ erro: "Algo deu errado aqui. Tente de novo." }, 500);
});

// ---------------------------------------------------------------- leitura
type Aluno = { id: number; nome: string; telefone: string | null; nascimento: string | null; modalidade: string; plano: string; desde: number; situacao: string; restricao: string | null; objetivo: string | null; personal: string | null };
type Checkin = { id: number; aluno_id: number; em: number; origem: string };
type Cobranca = { id: number; aluno_id: number; valor: number; vencimento: string; pago_em: number | null; forma: string | null };
type Aula = { id: number; nome: string; professor: string; sala: string; dia: number; hora: string; duracao: number; vagas: number };
type Exercicio = { id: number; aluno_id: number; ordem: number; nome: string; imagem: string | null; grupo: string; series: number; reps: string; carga: string; carga_padrao: string | null; descanso: string; obs: string | null };

// Atenção: os auxiliares abaixo ligam o sb como PRIMEIRO parâmetro; toda consulta começa por "sb = ?".
const todos = async <T,>(c: C, sql: string, ...args: unknown[]) =>
  (await c.env.DB.prepare(sql).bind(c.get("sb"), ...args).all<T>()).results;
const um = async <T,>(c: C, sql: string, ...args: unknown[]) => c.env.DB.prepare(sql).bind(c.get("sb"), ...args).first<T>();
const rodar = (c: C, sql: string, ...args: unknown[]) => c.env.DB.prepare(sql).bind(c.get("sb"), ...args).run();
const proximoId = async (c: C, tabela: string) => ((await um<{ n: number }>(c, `SELECT COALESCE(MAX(id), 0) + 1 AS n FROM ${tabela} WHERE sb = ?`))?.n ?? 1);

async function corpo<T>(c: C): Promise<Partial<T>> {
  try { return (await c.req.json()) as Partial<T>; } catch { return {}; }
}

const primeiro = (nome: string) => nome.split(" ")[0];
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const hhmm = (ms: number) => { const h = horaLocal(ms); return `${String(Math.floor(h)).padStart(2, "0")}h${String(Math.round((h % 1) * 60)).padStart(2, "0")}`; };
const diasEntre = (a: string, b: string) => Math.round((instante(b, "12:00") - instante(a, "12:00")) / DIA_MS);

type Situacao = "sumido" | "atrasado" | "vencendo" | "novo" | "ativo";
type Info = { ultimo: number | null; dias: number | null; aberta: Cobranca | null; diasVence: number | null; situacao: Situacao; treinos30: number };

/** Junta alunos, check-ins e cobranças e calcula a situação de cada um. */
async function panorama(c: C) {
  const agora = c.get("agora");
  const hoje = dataLocal(agora);
  const iniHoje = inicioDoDia(agora);
  const [alunos, checkins, cobrancas] = await Promise.all([
    todos<Aluno>(c, "SELECT * FROM alunos WHERE sb = ? ORDER BY id"),
    todos<Checkin>(c, "SELECT id, aluno_id, em, origem FROM checkins WHERE sb = ? AND em <= ? ORDER BY em", agora),
    todos<Cobranca>(c, "SELECT * FROM cobrancas WHERE sb = ? ORDER BY vencimento"),
  ]);
  const info = new Map<number, Info>();
  for (const a of alunos) {
    const meus = checkins.filter((k) => k.aluno_id === a.id);
    const ultimo = meus.length ? meus[meus.length - 1].em : null;
    const dias = ultimo === null ? null : Math.round((iniHoje - inicioDoDia(ultimo)) / DIA_MS);
    const aberta = cobrancas.find((x) => x.aluno_id === a.id && x.pago_em === null) ?? null;
    const diasVence = aberta ? diasEntre(hoje, aberta.vencimento) : null;
    let situacao: Situacao = "ativo";
    if (dias !== null && dias >= DIAS_SUMIDO) situacao = "sumido";
    else if (diasVence !== null && diasVence < 0) situacao = "atrasado";
    else if (diasVence !== null && diasVence <= 7) situacao = "vencendo";
    else if (agora - a.desde < 30 * DIA_MS) situacao = "novo";
    info.set(a.id, { ultimo, dias, aberta, diasVence, situacao, treinos30: meus.filter((k) => k.em > agora - 30 * DIA_MS).length });
  }
  return { agora, hoje, iniHoje, alunos, checkins, cobrancas, info };
}

function porHora(checkins: Checkin[], ini: number, ate: number) {
  const out = Array.from({ length: 18 }, () => 0); // 6h às 23h
  for (const k of checkins) if (k.em >= ini && k.em <= ate) { const h = Math.floor(horaLocal(k.em)) - 6; if (h >= 0 && h < 18) out[h]++; }
  return out;
}

const pessoa = (a: Aluno, i?: Info) => ({ id: a.id, nome: a.nome, modalidade: a.modalidade, plano: a.plano, dias: i?.dias ?? null, ultimo: i?.ultimo ?? null, situacao: i?.situacao ?? "ativo" });

// ---------------------------------------------------------------- sessão
app.get("/sessao", (c) => {
  const agora = c.get("agora");
  return c.json({ agora, hoje: dataLocal(agora), expira: c.get("expira"), academia: "Academia Norte", aluno: { id: ALUNO_APP, nome: "Lucas Ferreira" } });
});

app.post("/recomecar", async (c) => {
  const sb = c.get("sb");
  await apagarCaixa(c.env.DB, sb);
  await semear(c.env.DB, sb, Date.now());
  return c.json({ ok: true });
});

// ---------------------------------------------------------------- hoje
app.get("/hoje", async (c) => {
  const p = await panorama(c);
  const { agora, hoje, iniHoje, alunos, checkins, cobrancas, info } = p;
  const hora = horaLocal(agora);
  const aberta = hora >= 6 && hora < 23;
  const deHoje = checkins.filter((k) => k.em >= iniHoje);
  const noSalaoLista = deHoje.filter((k) => k.em > agora - 80 * 60_000);
  const nome = new Map(alunos.map((a) => [a.id, a]));

  const sumidos = alunos.filter((a) => info.get(a.id)!.situacao === "sumido").sort((x, y) => (info.get(y.id)!.dias ?? 0) - (info.get(x.id)!.dias ?? 0));
  const vencendo = alunos.filter((a) => { const d = info.get(a.id)!.diasVence; return d !== null && d >= 0 && d <= 7; });
  const atrasados = alunos.filter((a) => info.get(a.id)!.situacao === "atrasado" || ((info.get(a.id)!.diasVence ?? 0) < 0));

  const ds = diaDaSemana(hoje);
  const [aulas, reservas, avaliacoes] = await Promise.all([
    todos<Aula>(c, "SELECT * FROM aulas WHERE sb = ? AND dia = ? ORDER BY hora", ds),
    todos<{ aula_id: number; n: number }>(c, "SELECT aula_id, COUNT(*) AS n FROM reservas WHERE sb = ? AND data = ? GROUP BY aula_id", hoje),
    todos<{ id: number; aluno_id: number; hora: string }>(c, "SELECT id, aluno_id, hora FROM avaliacoes WHERE sb = ? AND data = ? AND feita = 0 ORDER BY hora", hoje),
  ]);
  const nRes = new Map(reservas.map((r) => [r.aula_id, r.n]));

  const porModalidade = new Map<string, number>();
  for (const k of noSalaoLista) { const m = nome.get(k.aluno_id)?.modalidade ?? "musculação"; porModalidade.set(m, (porModalidade.get(m) ?? 0) + 1); }
  const doDia = new Map<string, number>();
  for (const k of deHoje) { const m = nome.get(k.aluno_id)?.modalidade ?? "musculação"; doDia.set(m, (doDia.get(m) ?? 0) + 1); }
  const topo = [...doDia.entries()].sort((a, b) => b[1] - a[1])[0];

  const mes = hoje.slice(0, 7);
  const recebidoMes = cobrancas.filter((x) => x.pago_em !== null && dataLocal(x.pago_em).startsWith(mes)).reduce((s, x) => s + x.valor, 0);
  const passada = porHora(checkins, iniHoje - 7 * DIA_MS, iniHoje - 6 * DIA_MS - 1);
  const pico = passada.indexOf(Math.max(...passada)) + 6;

  return c.json({
    agora, hoje, hora: hhmm(agora), aberta,
    ocupacao: { noSalao: noSalaoLista.length, capacidade: CAPACIDADE_SALAO, pct: Math.min(100, Math.round((noSalaoLista.length / CAPACIDADE_SALAO) * 100)), porHora: porHora(checkins, iniHoje, agora), passada, pico },
    checkins: { hoje: deHoje.length, ontem: checkins.filter((k) => k.em >= iniHoje - DIA_MS && k.em <= agora - DIA_MS).length, ultimos: deHoje.slice(-5).reverse().map((k) => ({ aluno_id: k.aluno_id, nome: nome.get(k.aluno_id)?.nome ?? "", em: k.em })) },
    ativos: alunos.filter((a) => a.situacao === "ativo").length,
    sumidos: { total: sumidos.length, ids: sumidos.map((a) => a.id), lista: sumidos.slice(0, 5).map((a) => pessoa(a, info.get(a.id))) },
    renovacoes: { semana: vencendo.length, atrasados: atrasados.length, valorAtraso: atrasados.reduce((s, a) => s + (info.get(a.id)!.aberta?.valor ?? 0), 0) },
    aulas: aulas.map((a) => {
      const ini = instante(hoje, a.hora), fim = ini + a.duracao * 60_000;
      return { ...a, reservas: nRes.get(a.id) ?? 0, estado: agora > fim ? "passou" : agora >= ini ? "agora" : "proxima" };
    }),
    avaliacoes: avaliacoes.map((v) => ({ ...v, nome: nome.get(v.aluno_id)?.nome ?? "" })),
    recebidoMes,
    destaque: topo ? { modalidade: topo[0], pct: Math.round((topo[1] / Math.max(1, deHoje.length)) * 100), n: topo[1] } : null,
    areas: [
      { nome: "Musculação", agora: porModalidade.get("musculação") ?? 0, equipe: EQUIPE.diego.nome },
      { nome: "Funcional e spinning", agora: (porModalidade.get("funcional") ?? 0) + (porModalidade.get("spinning") ?? 0), equipe: `${EQUIPE.bruno.nome} e ${EQUIPE.camila.nome}` },
      { nome: "Pilates e lutas", agora: (porModalidade.get("pilates") ?? 0) + (porModalidade.get("muay thai") ?? 0), equipe: `${EQUIPE.paula.nome}` },
    ],
  });
});

// ---------------------------------------------------------------- alunos
app.get("/alunos", async (c) => {
  const { agora, iniHoje, alunos, checkins, info } = await panorama(c);
  const filtro = c.req.query("filtro") ?? "todos";
  const busca = semAcento(c.req.query("busca") ?? "").trim();
  const conta = { todos: alunos.length, sumidos: 0, vencendo: 0, novos: 0 };
  for (const a of alunos) {
    const s = info.get(a.id)!.situacao;
    if (s === "sumido") conta.sumidos++;
    if (s === "vencendo" || s === "atrasado") conta.vencendo++;
    if (agora - a.desde < 30 * DIA_MS) conta.novos++;
  }
  const ordem: Record<Situacao, number> = { atrasado: 0, sumido: 1, vencendo: 2, novo: 3, ativo: 4 };
  const lista = alunos
    .filter((a) => {
      const s = info.get(a.id)!.situacao;
      if (filtro === "sumidos" && s !== "sumido") return false;
      if (filtro === "vencendo" && s !== "vencendo" && s !== "atrasado") return false;
      if (filtro === "novos" && agora - a.desde >= 30 * DIA_MS) return false;
      return !busca || semAcento(a.nome).includes(busca);
    })
    .sort((x, y) => (x.id <= 12 ? 0 : 1) - (y.id <= 12 ? 0 : 1) || ordem[info.get(x.id)!.situacao] - ordem[info.get(y.id)!.situacao] || x.nome.localeCompare(y.nome))
    .map((a) => {
      const i = info.get(a.id)!;
      return { ...pessoa(a, i), restricao: a.restricao, vence: i.aberta?.vencimento ?? null, diasVence: i.diasVence, desde: a.desde };
    });

  const semana = checkins.filter((k) => k.em > agora - 7 * DIA_MS);
  const vieram = new Set(semana.map((k) => k.aluno_id)).size;
  const hist = porHora(checkins, iniHoje - 14 * DIA_MS, iniHoje);
  const max = Math.max(...hist);
  const pico = hist.indexOf(max) + 6;
  const novos = alunos.filter((a) => agora - a.desde < 30 * DIA_MS).sort((a, b) => b.desde - a.desde);
  return c.json({
    contagem: conta, alunos: lista,
    semana: { vieramPct: Math.round((vieram / alunos.length) * 100), sumidos: conta.sumidos, vencendo: conta.vencendo, total: alunos.length },
    pico: { de: pico, ate: pico + 2, barras: hist.map((n) => Math.round((n / Math.max(1, max)) * 100)) },
    novos: { total: novos.length, nomes: novos.slice(0, 4).map((a) => a.nome) },
  });
});

app.post("/alunos", async (c) => {
  const b = await corpo<{ nome: string; telefone: string; modalidade: string; plano: string }>(c);
  const nome = (b.nome ?? "").trim().replace(/\s+/g, " ");
  if (nome.length < 3) return c.json({ erro: "Escreva o nome do aluno." }, 400);
  const plano = b.plano && PLANOS[b.plano] ? b.plano : "mensal";
  const modalidade = (b.modalidade ?? "musculação").toLowerCase();
  const agora = c.get("agora");
  const id = await proximoId(c, "alunos");
  const cob = await proximoId(c, "cobrancas");
  const hoje = dataLocal(agora);
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO alunos (sb, id, nome, telefone, nascimento, modalidade, plano, desde, situacao) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 'ativo')")
      .bind(c.get("sb"), id, nome.slice(0, 60), (b.telefone ?? "").slice(0, 20) || null, modalidade, plano, agora),
    c.env.DB.prepare("INSERT INTO cobrancas (sb, id, aluno_id, valor, vencimento, pago_em, forma) VALUES (?, ?, ?, ?, ?, ?, 'pix'), (?, ?, ?, ?, ?, NULL, NULL)")
      .bind(c.get("sb"), cob, id, PLANOS[plano].valor, hoje, agora, c.get("sb"), cob + 1, id, PLANOS[plano].valor, somaDias(hoje, 30 * PLANOS[plano].meses)),
  ]);
  return c.json({ id }, 201);
});

app.get("/alunos/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const { agora, hoje, iniHoje, alunos, checkins, cobrancas, info } = await panorama(c);
  const a = alunos.find((x) => x.id === id);
  if (!a) return c.json({ erro: "Aluno não encontrado." }, 404);
  const i = info.get(id)!;
  const meus = checkins.filter((k) => k.aluno_id === id);
  // 12 semanas, de segunda a domingo, terminando nesta semana
  const segunda = somaDias(hoje, -((diaDaSemana(hoje) + 6) % 7));
  const dias = new Set(meus.map((k) => dataLocal(k.em)));
  const semanas = Array.from({ length: 12 }, (_, s) => Array.from({ length: 7 }, (_, d) => {
    const data = somaDias(segunda, (s - 11) * 7 + d);
    return data > hoje ? null : dias.has(data);
  }));
  let sequencia = 0;
  for (let s = 10; s >= 0; s--) { if (semanas[s].filter(Boolean).length >= 3) sequencia++; else break; }
  if (semanas[11].filter(Boolean).length >= 3) sequencia++;
  const ultimos84 = meus.filter((k) => k.em > iniHoje - 84 * DIA_MS);
  const [avaliacoes, exercicios, reservas] = await Promise.all([
    todos(c, "SELECT * FROM avaliacoes WHERE sb = ? AND aluno_id = ? ORDER BY data, hora", id),
    todos<Exercicio>(c, "SELECT * FROM exercicios WHERE sb = ? AND aluno_id = ? ORDER BY ordem", id),
    todos(c, "SELECT r.id, r.data, a.nome, a.hora, a.professor FROM reservas r JOIN aulas a ON a.sb = r.sb AND a.id = r.aula_id WHERE r.sb = ? AND r.aluno_id = ? AND r.data >= ? ORDER BY r.data, a.hora LIMIT 3", id, hoje),
  ]);
  const horas = ultimos84.map((k) => horaLocal(k.em));
  const media = horas.length ? horas.reduce((s, h) => s + h, 0) / horas.length : null;
  return c.json({
    aluno: a, ...pessoa(a, i), aberta: i.aberta, diasVence: i.diasVence, agora,
    frequencia: { semanas, porSemana: Math.round((ultimos84.length / 12) * 10) / 10, treinos12: ultimos84.length, sequencia, horario: media === null ? null : `${Math.floor(media)}h` },
    avaliacoes, exercicios, reservas,
    cobrancas: cobrancas.filter((x) => x.aluno_id === id).reverse(),
  });
});

app.patch("/alunos/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const b = await corpo<Pick<Aluno, "restricao" | "objetivo" | "telefone" | "personal" | "plano">>(c);
  const campos = (["restricao", "objetivo", "telefone", "personal", "plano"] as const).filter((k) => k in b);
  if (!campos.length) return c.json({ ok: true });
  if (b.plano && !PLANOS[b.plano]) return c.json({ erro: "Plano inválido." }, 400);
  const sets = campos.map((k) => `${k} = ?`).join(", ");
  const vals = campos.map((k) => { const v = b[k]; return typeof v === "string" ? v.trim().slice(0, 240) || null : null; });
  await c.env.DB.prepare(`UPDATE alunos SET ${sets} WHERE sb = ? AND id = ?`).bind(...vals, c.get("sb"), id).run();
  return c.json({ ok: true });
});

async function fazerCheckin(c: C, alunoId: number, origem: string) {
  const agora = c.get("agora");
  const existe = await um<{ id: number }>(c, "SELECT id FROM alunos WHERE sb = ? AND id = ?", alunoId);
  if (!existe) return c.json({ erro: "Aluno não encontrado." }, 404);
  const recente = await um<{ em: number }>(c, "SELECT em FROM checkins WHERE sb = ? AND aluno_id = ? AND em > ? AND em <= ? ORDER BY em DESC LIMIT 1", alunoId, agora - 3 * 3600_000, agora);
  if (!recente) await rodar(c, "INSERT INTO checkins (sb, id, aluno_id, em, origem) VALUES (?, ?, ?, ?, ?)", await proximoId(c, "checkins"), alunoId, agora, origem);
  const ini = inicioDoDia(agora);
  const n = await um<{ n: number }>(c, "SELECT COUNT(*) AS n FROM checkins WHERE sb = ? AND em >= ? AND em <= ?", ini, agora);
  return c.json({ ok: true, repetido: !!recente, em: recente?.em ?? agora, hora: hhmm(recente?.em ?? agora), checkinsHoje: n?.n ?? 0 });
}

app.post("/alunos/:id/checkin", async (c) => fazerCheckin(c, Number(c.req.param("id")), "recepcao"));

// ---------------------------------------------------------------- aulas e reservas
app.get("/aulas", async (c) => {
  const agora = c.get("agora");
  const hoje = dataLocal(agora);
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(c.req.query("inicio") ?? "") ? c.req.query("inicio")! : hoje;
  const datas = Array.from({ length: 7 }, (_, i) => somaDias(inicio, i));
  const [aulas, reservas] = await Promise.all([
    todos<Aula>(c, "SELECT * FROM aulas WHERE sb = ? ORDER BY hora, nome"),
    todos<{ aula_id: number; data: string; n: number }>(c, "SELECT aula_id, data, COUNT(*) AS n FROM reservas WHERE sb = ? AND data >= ? AND data <= ? GROUP BY aula_id, data", datas[0], datas[6]),
  ]);
  const n = new Map(reservas.map((r) => [`${r.aula_id}|${r.data}`, r.n]));
  return c.json({
    hoje, agora,
    dias: datas.map((data) => ({
      data, rotulo: SEMANA[diaDaSemana(data)], dia: Number(data.slice(8)), hoje: data === hoje,
      aulas: aulas.filter((a) => a.dia === diaDaSemana(data)).map((a) => ({ ...a, reservas: n.get(`${a.id}|${data}`) ?? 0, passou: instante(data, a.hora) + a.duracao * 60_000 < agora })),
    })),
    professores: Object.values(EQUIPE).map((e) => e.nome),
  });
});

app.get("/aulas/:id/:data", async (c) => {
  const id = Number(c.req.param("id"));
  const data = c.req.param("data");
  const aula = await um<Aula>(c, "SELECT * FROM aulas WHERE sb = ? AND id = ?", id);
  if (!aula) return c.json({ erro: "Aula não encontrada." }, 404);
  const lista = await todos(c, "SELECT r.id AS reserva_id, r.aluno_id, r.criada, a.nome FROM reservas r JOIN alunos a ON a.sb = r.sb AND a.id = r.aluno_id WHERE r.sb = ? AND r.aula_id = ? AND r.data = ? ORDER BY r.criada, r.id", id, data);
  return c.json({ aula, data, rotulo: SEMANA[diaDaSemana(data)], reservados: lista });
});

app.post("/aulas", async (c) => {
  const b = await corpo<Aula>(c);
  if (!b.nome || !b.hora || !/^\d{2}:\d{2}$/.test(b.hora) || b.dia === undefined) return c.json({ erro: "Preencha nome, dia e horário." }, 400);
  const id = await proximoId(c, "aulas");
  await rodar(c, "INSERT INTO aulas (sb, id, nome, professor, sala, dia, hora, duracao, vagas) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id, String(b.nome).slice(0, 40), String(b.professor ?? EQUIPE.bruno.nome).slice(0, 40), String(b.sala ?? "Estúdio 1").slice(0, 30), Number(b.dia) % 7, b.hora, Math.min(180, Number(b.duracao) || 60), Math.min(60, Math.max(1, Number(b.vagas) || 20)));
  return c.json({ id }, 201);
});

async function reservar(c: C, aulaId: number, alunoId: number, data: string) {
  const aula = await um<Aula>(c, "SELECT * FROM aulas WHERE sb = ? AND id = ?", aulaId);
  if (!aula || diaDaSemana(data) !== aula.dia) return c.json({ erro: "Essa aula não acontece nesse dia." }, 400);
  if (instante(data, aula.hora) < c.get("agora")) return c.json({ erro: "Essa aula já começou." }, 400);
  const ja = await um<{ id: number }>(c, "SELECT id FROM reservas WHERE sb = ? AND aula_id = ? AND aluno_id = ? AND data = ?", aulaId, alunoId, data);
  if (ja) return c.json({ id: ja.id, ok: true });
  const n = await um<{ n: number }>(c, "SELECT COUNT(*) AS n FROM reservas WHERE sb = ? AND aula_id = ? AND data = ?", aulaId, data);
  if ((n?.n ?? 0) >= aula.vagas) return c.json({ erro: "Aula lotada." }, 409);
  const id = await proximoId(c, "reservas");
  await rodar(c, "INSERT INTO reservas (sb, id, aula_id, aluno_id, data, criada) VALUES (?, ?, ?, ?, ?, ?)", id, aulaId, alunoId, data, c.get("agora"));
  return c.json({ id, ok: true }, 201);
}

app.post("/reservas", async (c) => {
  const b = await corpo<{ aula_id: number; aluno_id: number; data: string }>(c);
  if (!b.aula_id || !b.aluno_id || !b.data) return c.json({ erro: "Faltam dados da reserva." }, 400);
  return reservar(c, Number(b.aula_id), Number(b.aluno_id), String(b.data));
});

app.delete("/reservas/:id", async (c) => {
  await rodar(c, "DELETE FROM reservas WHERE sb = ? AND id = ?", Number(c.req.param("id")));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------- lembretes
function textoLembrete(motivo: string, a: Aluno, extra = "") {
  const n = primeiro(a.nome);
  if (motivo === "sumido") return `Oi, ${n}! Aqui é a Rafa, da Academia Norte. Sentimos sua falta nas últimas semanas. Seu horário continua livre e a equipe separou um treino mais leve para a volta. Te esperamos amanhã?`;
  if (motivo === "vencimento") return `Oi, ${n}! Seu plano ${PLANOS[a.plano]?.nome.toLowerCase() ?? ""} vence ${extra}. Quer que eu mande o Pix para renovar?`;
  if (motivo === "aniversario") return `Feliz aniversário, ${n}! A equipe da Academia Norte deseja um ótimo dia. Hoje o seu treino é por nossa conta na garrafa de água.`;
  return `Oi, ${n}! Lembrete da sua avaliação física ${extra} com o Bruno. Venha com roupa leve e sem comer nas 2 horas antes.`;
}

app.get("/lembretes", async (c) => {
  const { agora, hoje, alunos, info } = await panorama(c);
  const [enviados, avs] = await Promise.all([
    todos<{ aluno_id: number; motivo: string; enviado: number }>(c, "SELECT aluno_id, motivo, enviado FROM lembretes WHERE sb = ? AND enviado > ?", agora - 7 * DIA_MS),
    todos<{ aluno_id: number; data: string; hora: string }>(c, "SELECT aluno_id, data, hora FROM avaliacoes WHERE sb = ? AND feita = 0 AND data > ? AND data <= ?", hoje, somaDias(hoje, 1)),
  ]);
  const avisado = (id: number, m: string) => enviados.some((e) => e.aluno_id === id && e.motivo === m);
  const item = (a: Aluno, motivo: string, detalhe: string, extra = "") => ({ aluno_id: a.id, nome: a.nome, telefone: a.telefone, motivo, detalhe, texto: textoLembrete(motivo, a, extra), avisado: avisado(a.id, motivo) });
  const quando = (d: number) => (d < 0 ? `há ${-d} dia${d === -1 ? "" : "s"}` : d === 0 ? "hoje" : d === 1 ? "amanhã" : `em ${d} dias`);
  const sumidos = alunos.filter((a) => info.get(a.id)!.situacao === "sumido").sort((x, y) => (info.get(y.id)!.dias ?? 0) - (info.get(x.id)!.dias ?? 0));
  const venc = alunos.filter((a) => { const d = info.get(a.id)!.diasVence; return d !== null && d <= 5; }).sort((x, y) => info.get(x.id)!.diasVence! - info.get(y.id)!.diasVence!);
  const aniv = alunos.filter((a) => a.nascimento === mmdd(hoje));
  const nomeDe = new Map(alunos.map((a) => [a.id, a]));
  const grupos = [
    { chave: "sumido", titulo: "Sumidos", regra: `sem check-in há ${DIAS_SUMIDO} dias ou mais`, itens: sumidos.map((a) => item(a, "sumido", `${info.get(a.id)!.dias} dias sem vir`)) },
    { chave: "vencimento", titulo: "Plano vencendo", regra: "vence em até 5 dias ou está em atraso", itens: venc.map((a) => { const d = info.get(a.id)!.diasVence!; return item(a, "vencimento", d < 0 ? `venceu ${quando(d)}` : `vence ${quando(d)}`, d < 0 ? `desde ${quando(d)}` : quando(d)); }) },
    { chave: "aniversario", titulo: "Aniversário", regra: "no dia", itens: aniv.map((a) => item(a, "aniversario", "faz aniversário hoje")) },
    { chave: "avaliacao", titulo: "Avaliação marcada", regra: "na véspera", itens: avs.map((v) => { const a = nomeDe.get(v.aluno_id)!; return item(a, "avaliacao", `amanhã, ${v.hora.replace(":", "h")}`, `amanhã às ${v.hora.replace(":", "h")}`); }) },
  ];
  const total = grupos.reduce((s, g) => s + g.itens.length, 0);
  const feitos = grupos.reduce((s, g) => s + g.itens.filter((i) => i.avisado).length, 0);
  return c.json({ grupos, total, avisados: feitos });
});

app.post("/lembretes", async (c) => {
  const b = await corpo<{ aluno_id: number; motivo: string; texto: string; alunos: number[] }>(c);
  const motivos = ["sumido", "vencimento", "aniversario", "avaliacao"];
  const motivo = motivos.includes(String(b.motivo)) ? String(b.motivo) : "sumido";
  const ids = Array.isArray(b.alunos) ? b.alunos.map(Number).slice(0, 80) : [Number(b.aluno_id)];
  let id = await proximoId(c, "lembretes");
  const agora = c.get("agora");
  const alunos = await todos<Aluno>(c, `SELECT * FROM alunos WHERE sb = ? AND id IN (${ids.map(() => "?").join(",") || "NULL"})`, ...ids);
  if (!alunos.length) return c.json({ erro: "Aluno não encontrado." }, 404);
  await c.env.DB.batch(alunos.map((a) => c.env.DB.prepare("INSERT INTO lembretes (sb, id, aluno_id, motivo, texto, enviado) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(c.get("sb"), id++, a.id, motivo, (ids.length === 1 && b.texto ? String(b.texto) : textoLembrete(motivo, a, "em breve")).slice(0, 600), agora)));
  return c.json({ ok: true, n: alunos.length }, 201);
});

// ---------------------------------------------------------------- planos e cobrança
app.get("/cobrancas", async (c) => {
  const { agora, hoje, alunos, cobrancas, info } = await panorama(c);
  const mes = hoje.slice(0, 7);
  const mesPassado = dataLocal(instante(`${mes}-01`, "12:00") - 2 * DIA_MS).slice(0, 7);
  const pagoNo = (m: string) => cobrancas.filter((x) => x.pago_em !== null && dataLocal(x.pago_em).startsWith(m)).reduce((s, x) => s + x.valor, 0);
  const abertas = cobrancas.filter((x) => x.pago_em === null);
  const semana = abertas.filter((x) => { const d = diasEntre(hoje, x.vencimento); return d >= 0 && d <= 7; });
  const atraso = abertas.filter((x) => diasEntre(hoje, x.vencimento) < 0);
  const nome = new Map(alunos.map((a) => [a.id, a]));
  const linha = (x: Cobranca) => {
    const a = nome.get(x.aluno_id)!;
    const d = diasEntre(hoje, x.vencimento);
    return { ...x, nome: a.nome, plano: a.plano, dias: d, estado: x.pago_em !== null ? "pago" : d < 0 ? "atraso" : d <= 7 ? "semana" : "aberta" };
  };
  const lista = [
    ...abertas.filter((x) => diasEntre(hoje, x.vencimento) <= 10).map(linha),
    ...cobrancas.filter((x) => x.pago_em !== null && x.pago_em > agora - 5 * DIA_MS).map(linha),
  ].sort((x, y) => ({ atraso: 0, semana: 1, aberta: 2, pago: 3 }[x.estado]! - { atraso: 0, semana: 1, aberta: 2, pago: 3 }[y.estado]!) || x.vencimento.localeCompare(y.vencimento));
  const diaDoMes = Number(hoje.slice(8));
  const ateODia = (m: string) => cobrancas.filter((x) => x.pago_em !== null && dataLocal(x.pago_em).startsWith(m) && Number(dataLocal(x.pago_em).slice(8)) <= diaDoMes).reduce((s, x) => s + x.valor, 0);
  const recebido = pagoNo(mes), anterior = pagoNo(mesPassado), mesmoDia = ateODia(mesPassado);
  return c.json({
    mes, mesPassado, recebido, anterior, mesmoDia, variacao: mesmoDia ? Math.round(((recebido - mesmoDia) / mesmoDia) * 100) : null,
    previsto: Math.round(recebido + abertas.filter((x) => x.vencimento.startsWith(mes)).reduce((s, x) => s + x.valor, 0)),
    diaDoMes,
    semana: { valor: semana.reduce((s, x) => s + x.valor, 0), qtd: semana.length },
    atraso: { valor: atraso.reduce((s, x) => s + x.valor, 0), qtd: atraso.length, maisAntigo: atraso.length ? -Math.min(...atraso.map((x) => diasEntre(hoje, x.vencimento))) : 0, alunos: atraso.map((x) => x.aluno_id) },
    lista,
    planos: Object.entries(PLANOS).map(([k, p]) => ({ chave: k, nome: p.nome, valor: p.valor, meses: p.meses, alunos: alunos.filter((a) => a.plano === k).length })),
    adimplencia: Math.round(((alunos.length - [...info.values()].filter((i) => (i.diasVence ?? 0) < 0).length) / alunos.length) * 100),
  });
});

app.post("/cobrancas/:id/pagar", async (c) => {
  const id = Number(c.req.param("id"));
  const b = await corpo<{ forma: string }>(c);
  const x = await um<Cobranca>(c, "SELECT * FROM cobrancas WHERE sb = ? AND id = ?", id);
  if (!x) return c.json({ erro: "Cobrança não encontrada." }, 404);
  if (x.pago_em !== null) return c.json({ ok: true });
  const a = await um<Aluno>(c, "SELECT * FROM alunos WHERE sb = ? AND id = ?", x.aluno_id);
  const meses = PLANOS[a?.plano ?? "mensal"]?.meses ?? 1;
  const novo = await proximoId(c, "cobrancas");
  const forma = ["pix", "cartão", "dinheiro"].includes(String(b.forma)) ? String(b.forma) : "pix";
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE cobrancas SET pago_em = ?, forma = ? WHERE sb = ? AND id = ?").bind(c.get("agora"), forma, c.get("sb"), id),
    c.env.DB.prepare("INSERT INTO cobrancas (sb, id, aluno_id, valor, vencimento, pago_em, forma) VALUES (?, ?, ?, ?, ?, NULL, NULL)").bind(c.get("sb"), novo, x.aluno_id, x.valor, somaDias(x.vencimento, 30 * meses)),
  ]);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------- avaliações
app.get("/avaliacoes", async (c) => {
  const agora = c.get("agora");
  const hoje = dataLocal(agora);
  const todas = await todos<{ id: number; aluno_id: number; data: string; hora: string; avaliador: string; feita: number; peso: number | null; gordura: number | null; cintura: number | null; obs: string | null; nome: string }>(c,
    "SELECT v.*, a.nome FROM avaliacoes v JOIN alunos a ON a.sb = v.sb AND a.id = v.aluno_id WHERE v.sb = ? ORDER BY v.data, v.hora");
  const agenda = todas.filter((v) => !v.feita && v.data >= hoje).map((v) => ({ ...v, rotulo: v.data === hoje ? "Hoje" : `${SEMANA[diaDaSemana(v.data)]} ${Number(v.data.slice(8))}`, hoje: v.data === hoje }));
  const pedido = Number(c.req.query("aluno") ?? 0);
  const comDuas = [...new Set(todas.filter((v) => v.feita).map((v) => v.aluno_id))].filter((id) => todas.filter((v) => v.feita && v.aluno_id === id).length >= 2);
  const alvo = pedido && comDuas.includes(pedido) ? pedido : comDuas[0] ?? null;
  const feitas = alvo === null ? [] : todas.filter((v) => v.feita && v.aluno_id === alvo);
  return c.json({
    agenda,
    semana: agenda.filter((v) => v.data <= somaDias(hoje, 6)).length,
    hoje: agenda.filter((v) => v.hoje).length,
    comparacao: feitas.length >= 2 ? { aluno_id: alvo, nome: feitas[0].nome, antes: feitas[0], depois: feitas[feitas.length - 1], historico: feitas } : null,
    recentes: todas.filter((v) => v.feita).slice(-6).reverse(),
    comDuas: comDuas.map((id) => ({ id, nome: todas.find((v) => v.aluno_id === id)!.nome })),
  });
});

app.post("/avaliacoes", async (c) => {
  const b = await corpo<{ aluno_id: number; data: string; hora: string }>(c);
  if (!b.aluno_id || !b.data || !b.hora) return c.json({ erro: "Escolha o aluno, o dia e o horário." }, 400);
  const id = await proximoId(c, "avaliacoes");
  await rodar(c, "INSERT INTO avaliacoes (sb, id, aluno_id, data, hora, avaliador, feita) VALUES (?, ?, ?, ?, ?, 'Bruno Reis', 0)", id, Number(b.aluno_id), String(b.data), String(b.hora));
  return c.json({ id }, 201);
});

app.post("/avaliacoes/:id/registrar", async (c) => {
  const b = await corpo<{ peso: number; gordura: number; cintura: number; obs: string }>(c);
  const num = (v: unknown) => (v === undefined || v === null || v === "" || isNaN(Number(v)) ? null : Number(v));
  await c.env.DB.prepare("UPDATE avaliacoes SET feita = 1, peso = ?, gordura = ?, cintura = ?, obs = ? WHERE sb = ? AND id = ?")
    .bind(num(b.peso), num(b.gordura), num(b.cintura), b.obs ? String(b.obs).slice(0, 300) : null, c.get("sb"), Number(c.req.param("id"))).run();
  return c.json({ ok: true });
});

// ---------------------------------------------------------------- treinos
app.get("/treinos/:aluno", async (c) => {
  const id = Number(c.req.param("aluno"));
  const a = await um<Aluno>(c, "SELECT * FROM alunos WHERE sb = ? AND id = ?", id);
  if (!a) return c.json({ erro: "Aluno não encontrado." }, 404);
  const exercicios = await todos<Exercicio>(c, "SELECT * FROM exercicios WHERE sb = ? AND aluno_id = ? ORDER BY ordem", id);
  const comTreino = await todos<{ id: number; nome: string; modalidade: string }>(c, "SELECT DISTINCT a.id, a.nome, a.modalidade FROM alunos a JOIN exercicios e ON e.sb = a.sb AND e.aluno_id = a.id WHERE a.sb = ? ORDER BY a.id");
  return c.json({ aluno: a, exercicios, alunos: comTreino, biblioteca: BIBLIOTECA.map((b) => ({ nome: b.nome, imagem: b.imagem, grupo: b.grupo })) });
});

app.post("/treinos/:aluno/exercicios", async (c) => {
  const id = Number(c.req.param("aluno"));
  const b = await corpo<{ nome: string }>(c);
  const base = BIBLIOTECA.find((x) => x.nome === b.nome);
  if (!base) return c.json({ erro: "Exercício fora da biblioteca." }, 400);
  const ordem = (await um<{ n: number }>(c, "SELECT COALESCE(MAX(ordem), 0) + 1 AS n FROM exercicios WHERE sb = ? AND aluno_id = ?", id))?.n ?? 1;
  const novo = await proximoId(c, "exercicios");
  await rodar(c, "INSERT INTO exercicios (sb, id, aluno_id, ordem, nome, imagem, grupo, series, reps, carga, carga_padrao, descanso, obs) VALUES (?, ?, ?, ?, ?, ?, ?, 3, '12', '—', NULL, '1:00', NULL)",
    novo, id, ordem, base.nome, base.imagem, base.grupo);
  return c.json({ id: novo }, 201);
});

app.patch("/exercicios/:id", async (c) => {
  const b = await corpo<Pick<Exercicio, "carga" | "obs" | "series" | "reps" | "descanso">>(c);
  const campos = (["carga", "obs", "series", "reps", "descanso"] as const).filter((k) => k in b);
  if (!campos.length) return c.json({ ok: true });
  const vals = campos.map((k) => (k === "series" ? Math.min(10, Math.max(1, Number(b.series) || 3)) : (String(b[k] ?? "").trim().slice(0, 300) || null)));
  await c.env.DB.prepare(`UPDATE exercicios SET ${campos.map((k) => `${k} = ?`).join(", ")} WHERE sb = ? AND id = ?`).bind(...vals, c.get("sb"), Number(c.req.param("id"))).run();
  return c.json({ ok: true });
});

app.delete("/exercicios/:id", async (c) => {
  await rodar(c, "DELETE FROM exercicios WHERE sb = ? AND id = ?", Number(c.req.param("id")));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------- app do aluno (Lucas)
app.get("/app/inicio", async (c) => {
  const agora = c.get("agora");
  const hoje = dataLocal(agora);
  const ini = inicioDoDia(agora);
  const segunda = somaDias(hoje, -((diaDaSemana(hoje) + 6) % 7));
  const [cks, reservas, ex, ocup, aluno] = await Promise.all([
    todos<{ em: number }>(c, "SELECT em FROM checkins WHERE sb = ? AND aluno_id = ? AND em <= ? ORDER BY em", ALUNO_APP, agora),
    todos(c, "SELECT r.id, r.data, a.nome, a.hora, a.professor, a.sala FROM reservas r JOIN aulas a ON a.sb = r.sb AND a.id = r.aula_id WHERE r.sb = ? AND r.aluno_id = ? AND r.data >= ? ORDER BY r.data, a.hora LIMIT 4", ALUNO_APP, hoje),
    todos<Exercicio>(c, "SELECT * FROM exercicios WHERE sb = ? AND aluno_id = ? ORDER BY ordem", ALUNO_APP),
    um<{ n: number }>(c, "SELECT COUNT(*) AS n FROM checkins WHERE sb = ? AND em > ? AND em <= ?", agora - 80 * 60_000, agora),
    um<Aluno>(c, "SELECT * FROM alunos WHERE sb = ? AND id = ?", ALUNO_APP),
  ]);
  const dias = new Set(cks.map((k) => dataLocal(k.em)));
  const semana = Array.from({ length: 7 }, (_, i) => { const data = somaDias(segunda, i); return { data, rotulo: SEMANA[diaDaSemana(data)], veio: dias.has(data), hoje: data === hoje, futuro: data > hoje }; });
  let seq = 0;
  for (let s = 1; s <= 12; s++) {
    const ini = somaDias(segunda, -7 * s);
    const n = Array.from({ length: 7 }, (_, i) => somaDias(ini, i)).filter((d) => dias.has(d)).length;
    if (n >= 3) seq++; else break;
  }
  const cobr = await um<Cobranca>(c, "SELECT * FROM cobrancas WHERE sb = ? AND aluno_id = ? AND pago_em IS NULL ORDER BY vencimento LIMIT 1", ALUNO_APP);
  return c.json({
    aluno, agora, hoje,
    semana, treinosSemana: semana.filter((d) => d.veio).length, meta: 4, sequencia: seq,
    checkinHoje: cks.some((k) => k.em >= ini),
    reservas: reservas.map((r: any) => ({ ...r, rotulo: r.data === hoje ? "hoje" : `${SEMANA[diaDaSemana(r.data)].toLowerCase()}` })),
    treino: { nome: "Treino A · peito, ombro e tríceps", exercicios: ex.length, comObs: ex.filter((e) => e.obs).length, minutos: Math.round(ex.reduce((s, e) => s + e.series, 0) * 2.6) },
    ocupacao: Math.min(100, Math.round(((ocup?.n ?? 0) / CAPACIDADE_SALAO) * 100)),
    plano: { nome: PLANOS[aluno?.plano ?? "mensal"].nome, vence: cobr?.vencimento ?? null, valor: cobr?.valor ?? null },
  });
});

app.post("/app/checkin", async (c) => fazerCheckin(c, ALUNO_APP, "app"));

app.get("/app/aulas", async (c) => {
  const agora = c.get("agora");
  const hoje = dataLocal(agora);
  const pedida = c.req.query("data") ?? hoje;
  const data = /^\d{4}-\d{2}-\d{2}$/.test(pedida) && pedida >= hoje ? pedida : hoje;
  const [aulas, nres, minhas] = await Promise.all([
    todos<Aula>(c, "SELECT * FROM aulas WHERE sb = ? AND dia = ? ORDER BY hora", diaDaSemana(data)),
    todos<{ aula_id: number; n: number }>(c, "SELECT aula_id, COUNT(*) AS n FROM reservas WHERE sb = ? AND data = ? GROUP BY aula_id", data),
    todos<{ id: number; aula_id: number; data: string }>(c, "SELECT id, aula_id, data FROM reservas WHERE sb = ? AND aluno_id = ? AND data >= ?", ALUNO_APP, hoje),
  ]);
  const n = new Map(nres.map((r) => [r.aula_id, r.n]));
  return c.json({
    data, hoje,
    dias: Array.from({ length: 7 }, (_, i) => { const d = somaDias(hoje, i); return { data: d, rotulo: SEMANA[diaDaSemana(d)], dia: Number(d.slice(8)) }; }),
    aulas: aulas.map((a) => ({ ...a, reservas: n.get(a.id) ?? 0, passou: instante(data, a.hora) < agora, minha: minhas.find((m) => m.aula_id === a.id && m.data === data)?.id ?? null })),
    minhas: minhas.length,
  });
});

app.post("/app/reservas", async (c) => {
  const b = await corpo<{ aula_id: number; data: string }>(c);
  return reservar(c, Number(b.aula_id), ALUNO_APP, String(b.data));
});

async function treinoDoAluno(c: C) {
  const hoje = dataLocal(c.get("agora"));
  const [ex, feitas] = await Promise.all([
    todos<Exercicio>(c, "SELECT * FROM exercicios WHERE sb = ? AND aluno_id = ? ORDER BY ordem", ALUNO_APP),
    todos<{ exercicio_id: number; n: number }>(c, "SELECT exercicio_id, COUNT(*) AS n FROM series_feitas WHERE sb = ? AND data = ? GROUP BY exercicio_id", hoje),
  ]);
  const f = new Map(feitas.map((x) => [x.exercicio_id, x.n]));
  return ex.map((e) => ({ ...e, feitas: f.get(e.id) ?? 0 }));
}

app.get("/app/treino", async (c) => {
  const ex = await treinoDoAluno(c);
  return c.json({
    nome: "Treino A", grupos: "peito, ombro e tríceps", personal: EQUIPE.bruno.nome,
    exercicios: ex, feitos: ex.filter((e) => e.feitas >= e.series).length,
    minutos: Math.round(ex.reduce((s, e) => s + e.series, 0) * 2.6), ajustados: ex.filter((e) => e.carga_padrao).length,
  });
});

app.get("/app/exercicio/:id", async (c) => {
  const ex = await treinoDoAluno(c);
  const i = ex.findIndex((e) => e.id === Number(c.req.param("id")));
  if (i < 0) return c.json({ erro: "Exercício não encontrado." }, 404);
  return c.json({ exercicio: ex[i], posicao: i + 1, total: ex.length, dicas: dicasDe(ex[i].nome), anterior: ex[i - 1] ?? null, proximo: ex[i + 1] ?? null, personal: EQUIPE.bruno.nome });
});

app.post("/app/series", async (c) => {
  const b = await corpo<{ exercicio_id: number; desfazer: boolean }>(c);
  const id = Number(b.exercicio_id);
  const e = await um<Exercicio>(c, "SELECT * FROM exercicios WHERE sb = ? AND id = ? AND aluno_id = ?", id, ALUNO_APP);
  if (!e) return c.json({ erro: "Exercício não encontrado." }, 404);
  const hoje = dataLocal(c.get("agora"));
  const n = (await um<{ n: number }>(c, "SELECT COUNT(*) AS n FROM series_feitas WHERE sb = ? AND exercicio_id = ? AND data = ?", id, hoje))?.n ?? 0;
  if (b.desfazer) {
    if (n > 0) await rodar(c, "DELETE FROM series_feitas WHERE sb = ? AND exercicio_id = ? AND data = ? AND n = ?", id, hoje, n);
    return c.json({ feitas: Math.max(0, n - 1), series: e.series });
  }
  if (n >= e.series) return c.json({ feitas: n, series: e.series });
  await rodar(c, "INSERT INTO series_feitas (sb, id, exercicio_id, data, n, em) VALUES (?, ?, ?, ?, ?, ?)", await proximoId(c, "series_feitas"), id, hoje, n + 1, c.get("agora"));
  return c.json({ feitas: n + 1, series: e.series });
});

app.notFound((c) => c.json({ erro: "Endereço não encontrado." }, 404));

export default app;
