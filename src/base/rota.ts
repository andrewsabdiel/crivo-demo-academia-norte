// Rotas sem biblioteca: history + useSyncExternalStore. A troca de tela usa View Transitions quando o navegador tem:
// o fundo e o painel ficam parados, a pílula do menu desliza e o conteúdo novo entra em cascata.
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
// Voltar/avançar dentro da mesma área (ex.: fechar a ficha do aluno) não refaz a transição.
const area = (c: string) => c.split("/").filter(Boolean)[0] ?? "";
let ultimo = location.pathname;
window.addEventListener("popstate", () => {
  const mesma = area(ultimo) === area(location.pathname);
  ultimo = location.pathname;
  if (mesma) avisar(); else trocar(avisar);
});

function assinar(f: () => void) { ouvintes.add(f); return () => { ouvintes.delete(f); }; }
const caminhoAtual = () => location.pathname + location.search;

/** Caminho atual com a busca (?x=y). Para casar com as rotas, use caminhoSemBusca. */
export function useCaminho() { return useSyncExternalStore(assinar, caminhoAtual); }
export const caminhoSemBusca = (c: string) => c.split("?")[0];
/** Lê um parâmetro da busca da URL e re-renderiza quando ele muda. */
export function useParametro(nome: string) { useCaminho(); return new URLSearchParams(location.search).get(nome); }

const reduzido = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function trocar(mudar: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => unknown };
  if (doc.startViewTransition && !reduzido()) doc.startViewTransition(() => flushSync(mudar));
  else mudar();
}

export function ir(caminho: string, { substituir = false, rolar = true, transicao = true } = {}) {
  if (caminho === location.pathname + location.search) return;
  const mudar = () => {
    history[substituir ? "replaceState" : "pushState"](null, "", caminho);
    if (rolar) window.scrollTo({ top: 0 });
    ultimo = location.pathname;
    avisar();
  };
  if (transicao) trocar(mudar); else mudar();
}

/** Compara o caminho com um padrão tipo "/alunos/:id" e devolve os parâmetros. */
export function casar(padrao: string, caminho: string): Record<string, string> | null {
  const a = padrao.split("/").filter(Boolean), b = caminhoSemBusca(caminho).split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) out[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return out;
}

/** Clique em link interno sem recarregar a página. */
export function aoClicar(e: React.MouseEvent<HTMLAnchorElement>) {
  const a = e.currentTarget;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
  const url = new URL(a.href);
  if (url.origin !== location.origin) return;
  e.preventDefault();
  ir(url.pathname + url.search);
}
