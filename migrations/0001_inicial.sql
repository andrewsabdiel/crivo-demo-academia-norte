-- Academia Norte (demonstração). Cada visitante tem a sua "caixa de areia" (sb):
-- todas as tabelas levam a coluna sb e os ids são contados dentro de cada caixa.

-- relogio: horário da academia no momento em que a caixa nasceu (sempre 18h40 de hoje, academia cheia).
-- O relógio da demonstração anda junto com o tempo real a partir daí.
CREATE TABLE caixas (
  id TEXT PRIMARY KEY,
  criada INTEGER NOT NULL,
  relogio INTEGER NOT NULL,
  vista INTEGER NOT NULL
);
CREATE INDEX caixas_criada ON caixas (criada);

CREATE TABLE alunos (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT,
  nascimento TEXT,          -- MM-DD
  modalidade TEXT NOT NULL, -- musculação, funcional, pilates...
  plano TEXT NOT NULL,      -- mensal, trimestral, anual
  desde INTEGER NOT NULL,   -- ms
  situacao TEXT NOT NULL DEFAULT 'ativo', -- ativo, pausado
  restricao TEXT,
  objetivo TEXT,
  personal TEXT,
  PRIMARY KEY (sb, id)
);

CREATE TABLE checkins (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  aluno_id INTEGER NOT NULL,
  em INTEGER NOT NULL,
  origem TEXT NOT NULL DEFAULT 'recepcao', -- recepcao, app
  PRIMARY KEY (sb, id)
);
CREATE INDEX checkins_em ON checkins (sb, em);
CREATE INDEX checkins_aluno ON checkins (sb, aluno_id, em);

CREATE TABLE aulas (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  nome TEXT NOT NULL,
  professor TEXT NOT NULL,
  sala TEXT NOT NULL,
  dia INTEGER NOT NULL,     -- 0 domingo ... 6 sábado
  hora TEXT NOT NULL,       -- HH:MM
  duracao INTEGER NOT NULL, -- minutos
  vagas INTEGER NOT NULL,
  PRIMARY KEY (sb, id)
);

CREATE TABLE reservas (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  aula_id INTEGER NOT NULL,
  aluno_id INTEGER NOT NULL,
  data TEXT NOT NULL,       -- AAAA-MM-DD
  criada INTEGER NOT NULL,
  PRIMARY KEY (sb, id),
  UNIQUE (sb, aula_id, aluno_id, data)
);
CREATE INDEX reservas_data ON reservas (sb, data);

CREATE TABLE cobrancas (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  aluno_id INTEGER NOT NULL,
  valor INTEGER NOT NULL,   -- centavos
  vencimento TEXT NOT NULL, -- AAAA-MM-DD
  pago_em INTEGER,
  forma TEXT,               -- pix, cartão, dinheiro
  PRIMARY KEY (sb, id)
);

CREATE TABLE lembretes (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  aluno_id INTEGER NOT NULL,
  motivo TEXT NOT NULL,     -- sumido, vencimento, aniversario
  texto TEXT NOT NULL,
  enviado INTEGER NOT NULL,
  PRIMARY KEY (sb, id)
);

CREATE TABLE avaliacoes (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  aluno_id INTEGER NOT NULL,
  data TEXT NOT NULL,
  hora TEXT NOT NULL,
  avaliador TEXT NOT NULL,
  feita INTEGER NOT NULL DEFAULT 0,
  peso REAL,
  gordura REAL,
  cintura REAL,
  obs TEXT,
  PRIMARY KEY (sb, id)
);

CREATE TABLE exercicios (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  aluno_id INTEGER NOT NULL,
  ordem INTEGER NOT NULL,
  nome TEXT NOT NULL,
  imagem TEXT,
  grupo TEXT NOT NULL,
  series INTEGER NOT NULL,
  reps TEXT NOT NULL,
  carga TEXT NOT NULL,
  carga_padrao TEXT,        -- preenchida quando o personal reduziu a carga
  descanso TEXT NOT NULL,
  obs TEXT,
  PRIMARY KEY (sb, id)
);

CREATE TABLE series_feitas (
  sb TEXT NOT NULL,
  id INTEGER NOT NULL,
  exercicio_id INTEGER NOT NULL,
  data TEXT NOT NULL,
  n INTEGER NOT NULL,
  em INTEGER NOT NULL,
  PRIMARY KEY (sb, id)
);
