// Formatação em português do Brasil. Horários no fuso de São Paulo (o mesmo do servidor).
const FUSO = "America/Sao_Paulo";

export const reais = (centavos: number, casas = false) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: casas ? 2 : 0, maximumFractionDigits: casas ? 2 : 0 });

export const milReais = (centavos: number) => (centavos / 100000).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const hora = (ms: number) => {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ms));
  return `${p.find((x) => x.type === "hour")!.value}h${p.find((x) => x.type === "minute")!.value}`;
};

export const horaCurta = (hhmm: string) => (hhmm.endsWith(":00") ? `${Number(hhmm.slice(0, 2))}h` : hhmm.replace(":", "h"));

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export function dataLonga(aaaammdd: string) {
  const [a, m, d] = aaaammdd.split("-").map(Number);
  const ds = new Date(Date.UTC(a, m - 1, d, 12)).getUTCDay();
  return `${SEMANA[ds][0].toUpperCase()}${SEMANA[ds].slice(1)}, ${d} de ${MESES[m - 1]}`;
}
export const diaMes = (aaaammdd: string) => `${aaaammdd.slice(8)}/${aaaammdd.slice(5, 7)}`;
export const nomeMes = (aaaamm: string) => MESES[Number(aaaamm.slice(5, 7)) - 1];

export function quandoFoi(ms: number | null, agora: number) {
  if (ms === null) return "nunca veio";
  const dias = Math.round((inicioDia(agora) - inicioDia(ms)) / 86_400_000);
  if (dias <= 0) return `hoje, ${hora(ms)}`;
  if (dias === 1) return `ontem, ${hora(ms)}`;
  return `há ${dias} dias`;
}
function inicioDia(ms: number) { const d = new Date(ms - 3 * 3600_000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }

export const iniciais = (nome: string) => { const p = nome.split(" ").filter(Boolean); return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
export const primeiroNome = (nome: string) => nome.split(" ")[0];
export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

export const SITUACAO: Record<string, { rotulo: string; tipo: string }> = {
  sumido: { rotulo: "Sumido", tipo: "critico" },
  atrasado: { rotulo: "Plano vencido", tipo: "critico" },
  vencendo: { rotulo: "Plano vencendo", tipo: "acento" },
  novo: { rotulo: "Novo", tipo: "aura" },
  ativo: { rotulo: "Ativo", tipo: "" },
};
