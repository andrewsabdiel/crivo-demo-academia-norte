// Horário de Brasília (UTC-3, sem horário de verão). Tudo no servidor é calculado nesse fuso.
export const FUSO_MS = -3 * 3600_000;
export const DIA_MS = 86_400_000;

/** Data local (AAAA-MM-DD) de um instante. */
export function dataLocal(ms: number): string {
  return new Date(ms + FUSO_MS).toISOString().slice(0, 10);
}

/** Instante (ms) da meia-noite local do dia de `ms`. */
export function inicioDoDia(ms: number): number {
  const d = new Date(ms + FUSO_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - FUSO_MS;
}

/** Instante (ms) de uma data local AAAA-MM-DD às HH:MM. */
export function instante(data: string, hora = "00:00"): number {
  const [a, m, d] = data.split("-").map(Number);
  const [h, mi] = hora.split(":").map(Number);
  return Date.UTC(a, m - 1, d, h, mi) - FUSO_MS;
}

export function somaDias(data: string, n: number): string {
  return dataLocal(instante(data, "12:00") + n * DIA_MS);
}

/** 0 = domingo ... 6 = sábado. */
export function diaDaSemana(data: string): number {
  return new Date(instante(data, "12:00") + FUSO_MS).getUTCDay();
}

/** Hora local decimal (ex.: 18.75 = 18h45). */
export function horaLocal(ms: number): number {
  const d = new Date(ms + FUSO_MS);
  return d.getUTCHours() + d.getUTCMinutes() / 60;
}

export function mmdd(data: string): string {
  return data.slice(5);
}
