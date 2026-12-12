// Gerado de migrations/0001_inicial.sql: o Worker cria as tabelas que faltarem na primeira requisição.
export const ESQUEMA: string[] = [
 "CREATE TABLE IF NOT EXISTS caixas ( id TEXT PRIMARY KEY, criada INTEGER NOT NULL, relogio INTEGER NOT NULL, vista INTEGER NOT NULL )",
 "CREATE INDEX IF NOT EXISTS caixas_criada ON caixas (criada)",
 "CREATE TABLE IF NOT EXISTS alunos ( sb TEXT NOT NULL, id INTEGER NOT NULL, nome TEXT NOT NULL, telefone TEXT, nascimento TEXT, modalidade TEXT NOT NULL, plano TEXT NOT NULL, desde INTEGER NOT NULL, situacao TEXT NOT NULL DEFAULT 'ativo', restricao TEXT, objetivo TEXT, personal TEXT, PRIMARY KEY (sb, id) )",
 "CREATE TABLE IF NOT EXISTS checkins ( sb TEXT NOT NULL, id INTEGER NOT NULL, aluno_id INTEGER NOT NULL, em INTEGER NOT NULL, origem TEXT NOT NULL DEFAULT 'recepcao', PRIMARY KEY (sb, id) )",
 "CREATE INDEX IF NOT EXISTS checkins_em ON checkins (sb, em)",
 "CREATE INDEX IF NOT EXISTS checkins_aluno ON checkins (sb, aluno_id, em)",
 "CREATE TABLE IF NOT EXISTS aulas ( sb TEXT NOT NULL, id INTEGER NOT NULL, nome TEXT NOT NULL, professor TEXT NOT NULL, sala TEXT NOT NULL, dia INTEGER NOT NULL, hora TEXT NOT NULL, duracao INTEGER NOT NULL, vagas INTEGER NOT NULL, PRIMARY KEY (sb, id) )",
 "CREATE TABLE IF NOT EXISTS reservas ( sb TEXT NOT NULL, id INTEGER NOT NULL, aula_id INTEGER NOT NULL, aluno_id INTEGER NOT NULL, data TEXT NOT NULL, criada INTEGER NOT NULL, PRIMARY KEY (sb, id), UNIQUE (sb, aula_id, aluno_id, data) )",
 "CREATE INDEX IF NOT EXISTS reservas_data ON reservas (sb, data)",
 "CREATE TABLE IF NOT EXISTS cobrancas ( sb TEXT NOT NULL, id INTEGER NOT NULL, aluno_id INTEGER NOT NULL, valor INTEGER NOT NULL, vencimento TEXT NOT NULL, pago_em INTEGER, forma TEXT, PRIMARY KEY (sb, id) )",
 "CREATE TABLE IF NOT EXISTS lembretes ( sb TEXT NOT NULL, id INTEGER NOT NULL, aluno_id INTEGER NOT NULL, motivo TEXT NOT NULL, texto TEXT NOT NULL, enviado INTEGER NOT NULL, PRIMARY KEY (sb, id) )",
 "CREATE TABLE IF NOT EXISTS avaliacoes ( sb TEXT NOT NULL, id INTEGER NOT NULL, aluno_id INTEGER NOT NULL, data TEXT NOT NULL, hora TEXT NOT NULL, avaliador TEXT NOT NULL, feita INTEGER NOT NULL DEFAULT 0, peso REAL, gordura REAL, cintura REAL, obs TEXT, PRIMARY KEY (sb, id) )",
 "CREATE TABLE IF NOT EXISTS exercicios ( sb TEXT NOT NULL, id INTEGER NOT NULL, aluno_id INTEGER NOT NULL, ordem INTEGER NOT NULL, nome TEXT NOT NULL, imagem TEXT, grupo TEXT NOT NULL, series INTEGER NOT NULL, reps TEXT NOT NULL, carga TEXT NOT NULL, carga_padrao TEXT, descanso TEXT NOT NULL, obs TEXT, PRIMARY KEY (sb, id) )",
 "CREATE TABLE IF NOT EXISTS series_feitas ( sb TEXT NOT NULL, id INTEGER NOT NULL, exercicio_id INTEGER NOT NULL, data TEXT NOT NULL, n INTEGER NOT NULL, em INTEGER NOT NULL, PRIMARY KEY (sb, id) )"
];
