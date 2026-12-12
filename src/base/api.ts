// Cliente da API. A primeira chamada (/api/sessao) cria a caixa de areia do visitante; as outras esperam por ela.
import { useCallback, useEffect, useRef, useState } from "react";

let sessao: Promise<unknown> | null = null;
export function garantirSessao() {
  sessao ??= fetch("/api/sessao", { credentials: "same-origin" }).then((r) => r.json());
  return sessao;
}

export class ErroApi extends Error {}

export async function api<T = any>(caminho: string, opcoes: { metodo?: string; corpo?: unknown } = {}): Promise<T> {
  await garantirSessao();
  const r = await fetch(`/api${caminho}`, {
    method: opcoes.metodo ?? (opcoes.corpo !== undefined ? "POST" : "GET"),
    credentials: "same-origin",
    headers: opcoes.corpo !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroApi((dados as { erro?: string }).erro ?? "Não foi possível concluir. Tente de novo.");
  return dados as T;
}

// Avisa as telas abertas que os dados mudaram (outra tela fez um check-in, um pagamento...).
const ouvintes = new Set<() => void>();
export function dadosMudaram() { ouvintes.forEach((f) => f()); }

/** Busca um endereço da API e refaz a busca quando os dados mudam. */
export function useApi<T = any>(caminho: string | null) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const atual = useRef(caminho);
  atual.current = caminho;
  const buscar = useCallback(() => {
    if (!caminho) return Promise.resolve();
    return api<T>(caminho).then(
      (d) => { if (atual.current === caminho) { setDados(d); setErro(null); } },
      (e: Error) => { if (atual.current === caminho) setErro(e.message); },
    );
  }, [caminho]);
  useEffect(() => { buscar(); }, [buscar]);
  useEffect(() => { ouvintes.add(buscar); return () => { ouvintes.delete(buscar); }; }, [buscar]);
  return { dados, erro, recarregar: buscar };
}
