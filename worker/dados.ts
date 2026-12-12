// Dados fixos da demonstração: equipe, planos, grade de aulas, biblioteca de exercícios e alunos de exemplo.
// Pessoas e valores são fictícios.

export const EQUIPE = {
  bruno: { nome: "Bruno Reis", funcao: "Personal e avaliações" },
  camila: { nome: "Camila Alves", funcao: "Spinning" },
  paula: { nome: "Paula Teixeira", funcao: "Pilates" },
  diego: { nome: "Diego Martins", funcao: "Muay thai e musculação" },
} as const;

export const PLANOS: Record<string, { nome: string; valor: number; meses: number }> = {
  mensal: { nome: "Mensal", valor: 12900, meses: 1 },
  trimestral: { nome: "Trimestral", valor: 34900, meses: 3 },
  anual: { nome: "Anual", valor: 118800, meses: 12 },
};

export const CAPACIDADE_SALAO = 40;

// dia: 0 domingo ... 6 sábado
type Aula = { nome: string; professor: string; sala: string; dias: number[]; hora: string; duracao: number; vagas: number };
export const GRADE: Aula[] = [
  { nome: "Funcional", professor: "Bruno Reis", sala: "Estúdio 1", dias: [1, 2, 3, 4, 5], hora: "07:00", duracao: 60, vagas: 24 },
  { nome: "Spinning", professor: "Camila Alves", sala: "Bike", dias: [2, 4], hora: "12:00", duracao: 45, vagas: 20 },
  { nome: "Funcional", professor: "Bruno Reis", sala: "Estúdio 1", dias: [1, 2, 3, 4, 5], hora: "18:00", duracao: 60, vagas: 24 },
  { nome: "Spinning", professor: "Camila Alves", sala: "Bike", dias: [1, 2, 3, 4, 5], hora: "19:00", duracao: 50, vagas: 20 },
  { nome: "Pilates", professor: "Paula Teixeira", sala: "Estúdio 2", dias: [1, 2, 3, 4, 5], hora: "20:00", duracao: 60, vagas: 12 },
  { nome: "Muay thai", professor: "Diego Martins", sala: "Sala de lutas", dias: [1, 3, 5], hora: "21:00", duracao: 60, vagas: 18 },
  { nome: "Funcional", professor: "Bruno Reis", sala: "Estúdio 1", dias: [6, 0], hora: "09:00", duracao: 60, vagas: 24 },
  { nome: "Spinning", professor: "Camila Alves", sala: "Bike", dias: [6, 0], hora: "10:00", duracao: 50, vagas: 20 },
];

export type ExercicioBase = { nome: string; imagem: string | null; grupo: string; dicas: string[] };
export const BIBLIOTECA: ExercicioBase[] = [
  { nome: "Supino reto com barra", imagem: "supino-reto", grupo: "Peito", dicas: ["Escápulas juntas e apoiadas no banco.", "Desça a barra até a linha do peito.", "Pés firmes no chão o tempo todo.", "Expire ao empurrar."] },
  { nome: "Desenvolvimento com halteres", imagem: "desenvolvimento-halteres", grupo: "Ombro", dicas: ["Costas apoiadas no banco.", "Halteres na altura das orelhas no início.", "Suba sem travar os cotovelos.", "Desça devagar, em 2 segundos."] },
  { nome: "Remada alta com barra", imagem: "remada-alta", grupo: "Ombro e trapézio", dicas: ["Pegada na largura dos ombros, barra perto do corpo.", "Cotovelos sobem primeiro e ficam acima das mãos.", "Desça devagar, em 2 segundos.", "Expire ao subir, inspire ao descer."] },
  { nome: "Elevação lateral", imagem: "elevacao-lateral", grupo: "Ombro", dicas: ["Braços levemente dobrados.", "Suba até a altura dos ombros.", "Sem balançar o tronco.", "Controle a descida."] },
  { nome: "Tríceps na polia", imagem: "triceps-polia", grupo: "Tríceps", dicas: ["Cotovelos colados ao corpo.", "Estenda os braços por completo.", "Só o antebraço se move.", "Volte devagar até 90 graus."] },
  { nome: "Prancha", imagem: "prancha", grupo: "Abdômen", dicas: ["Antebraços abaixo dos ombros.", "Corpo reto da cabeça aos calcanhares.", "Abdômen e glúteos contraídos.", "Respire sem prender o ar."] },
  { nome: "Agachamento livre", imagem: null, grupo: "Pernas", dicas: ["Pés na largura dos ombros.", "Joelhos na direção dos pés.", "Desça até a coxa ficar paralela ao chão.", "Suba empurrando o chão."] },
  { nome: "Leg press", imagem: null, grupo: "Pernas", dicas: ["Lombar apoiada no encosto.", "Não trave os joelhos no alto.", "Desça até 90 graus.", "Empurre com o calcanhar."] },
  { nome: "Puxada frente", imagem: null, grupo: "Costas", dicas: ["Pegada um pouco mais larga que os ombros.", "Puxe a barra até o alto do peito.", "Peito aberto, sem jogar o tronco.", "Suba devagar."] },
  { nome: "Rosca direta", imagem: null, grupo: "Bíceps", dicas: ["Cotovelos parados ao lado do corpo.", "Suba sem balançar.", "Aperte no alto.", "Desça por completo."] },
];

export const dicasDe = (nome: string) => BIBLIOTECA.find((b) => b.nome === nome)?.dicas ?? [];

// Treino A (peito, ombro e tríceps). [nome, séries, reps, carga, padrão (se reduzida), descanso, observação]
type Linha = [string, number, string, string, string | null, string, string | null];
export const TREINO_A_LUCAS: Linha[] = [
  ["Supino reto com barra", 4, "10", "40 kg", null, "1:30", null],
  ["Desenvolvimento com halteres", 3, "12", "6 kg", "10 kg", "1:30", "40% menos carga por causa da tendinite no ombro direito."],
  ["Remada alta com barra", 4, "12", "12 kg", "20 kg", "1:30", "Suba a barra só até a linha do ombro e use carga reduzida. Se doer, pare e me chame."],
  ["Elevação lateral", 3, "15", "4 kg", "6 kg", "1:00", "40% menos carga. Pare na altura do ombro."],
  ["Tríceps na polia", 4, "12", "25 kg", null, "1:00", null],
  ["Prancha", 3, "40 s", "corpo", null, "0:45", null],
];
export const TREINO_A_PADRAO: Linha[] = TREINO_A_LUCAS.map(([n, s, r, c, p, d]) => [n, s, r, p ?? c, null, d, null]);

// Alunos em destaque (ids fixos) e o resto gerado.
// [nome, modalidade, plano, dias sem vir (null = frequente), restrição, objetivo]
type Destaque = [string, string, string, number | null, string | null, string | null];
export const DESTAQUES: Destaque[] = [
  ["Lucas Ferreira", "musculação", "trimestral", null, "Tendinite no ombro direito", "Ganhar massa sem forçar o ombro"],
  ["Carla Mendes", "musculação", "mensal", 14, null, "Voltar à rotina de treino"],
  ["João Pereira", "funcional", "trimestral", 12, null, null],
  ["Bia Souza", "pilates", "mensal", 11, "Dor lombar crônica", null],
  ["Marcos Rocha", "musculação", "anual", 11, null, null],
  ["Rita Campos", "spinning", "mensal", 16, null, null],
  ["Paulo Andrade", "musculação", "mensal", 19, null, null],
  ["Sofia Ramos", "funcional", "trimestral", 23, null, null],
  ["Ana Nunes", "funcional", "trimestral", null, null, "Condicionamento"],
  ["Tiago Silva", "musculação", "anual", null, null, "Hipertrofia"],
  ["Paula Lima", "funcional", "mensal", null, null, null],
  ["Rafael Gomes", "musculação", "trimestral", null, "Pós-operatório do joelho esquerdo (liberado)", null],
];

const PRIMEIROS = ["Beatriz", "Gabriel", "Larissa", "Felipe", "Mariana", "Gustavo", "Camila", "Rodrigo", "Juliana", "Eduardo", "Fernanda", "Vinícius", "Letícia", "André", "Patrícia", "Bruno", "Isabela", "Diego", "Renata", "Leonardo", "Natália", "Henrique", "Carolina", "Mateus", "Aline", "Thiago", "Daniela", "Ricardo", "Vanessa", "Pedro", "Amanda", "Igor", "Lorena", "Caio", "Priscila", "Otávio", "Helena", "Murilo", "Bianca", "Samuel"];
const SOBRENOMES = ["Almeida", "Barbosa", "Cardoso", "Dias", "Esteves", "Freitas", "Garcia", "Henriques", "Lopes", "Machado", "Nogueira", "Oliveira", "Pacheco", "Queiroz", "Ribeiro", "Santana", "Teixeira", "Vasconcelos", "Moreira", "Correia"];
const MODALIDADES = ["musculação", "musculação", "musculação", "funcional", "spinning", "pilates", "muay thai"];
const PLANOS_SORTE = ["mensal", "mensal", "trimestral", "trimestral", "anual"];

/** Gerador pseudoaleatório com semente fixa: todo visitante recebe os mesmos dados. */
export function sorte(semente = 20261212) {
  let a = semente;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function geraOutros(qtd: number, r: () => number) {
  const out: { nome: string; modalidade: string; plano: string }[] = [];
  for (let i = 0; i < qtd; i++) {
    out.push({
      nome: `${PRIMEIROS[i % PRIMEIROS.length]} ${SOBRENOMES[(i * 7 + 3) % SOBRENOMES.length]}`,
      modalidade: MODALIDADES[Math.floor(r() * MODALIDADES.length)],
      plano: PLANOS_SORTE[Math.floor(r() * PLANOS_SORTE.length)],
    });
  }
  return out;
}
