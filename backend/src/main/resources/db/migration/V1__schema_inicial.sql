-- NATYELLE NAIL DESIGNER - schema inicial (SQL padrao, compativel com PostgreSQL 16/17)

CREATE TABLE administrador (
    id          BIGSERIAL PRIMARY KEY,
    nome        VARCHAR(120) NOT NULL,
    email       VARCHAR(160) NOT NULL,
    senha_hash  VARCHAR(100) NOT NULL,
    criado_em   TIMESTAMP NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_administrador_email ON administrador (lower(email));

CREATE TABLE cliente (
    id         BIGSERIAL PRIMARY KEY,
    nome       VARCHAR(120) NOT NULL,
    criado_em  TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT ck_cliente_nome CHECK (length(btrim(nome)) > 0)
);
-- evita duplicar a mesma cliente (ignora maiusculas/minusculas e espacos nas pontas)
CREATE UNIQUE INDEX uq_cliente_nome ON cliente (lower(btrim(nome)));

CREATE TABLE servico (
    id               BIGSERIAL PRIMARY KEY,
    nome             VARCHAR(120) NOT NULL,
    descricao        TEXT,
    imagem_url       VARCHAR(500),
    preco            NUMERIC(10,2) NOT NULL,
    duracao_minutos  INTEGER NOT NULL,
    ativo            BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em        TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT ck_servico_preco   CHECK (preco >= 0),
    CONSTRAINT ck_servico_duracao CHECK (duracao_minutos > 0 AND duracao_minutos <= 720),
    CONSTRAINT ck_servico_nome    CHECK (length(btrim(nome)) > 0)
);

CREATE TABLE agendamento (
    id             BIGSERIAL PRIMARY KEY,
    cliente_id     BIGINT NOT NULL REFERENCES cliente(id),
    servico_id     BIGINT NOT NULL REFERENCES servico(id),
    data           DATE NOT NULL,
    hora_inicio    TIME NOT NULL,
    hora_fim       TIME NOT NULL,
    valor          NUMERIC(10,2) NOT NULL,
    observacoes    TEXT,
    status         VARCHAR(20) NOT NULL DEFAULT 'PENDENTE',
    criado_em      TIMESTAMP NOT NULL DEFAULT now(),
    atualizado_em  TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT ck_agendamento_status CHECK (status IN ('PENDENTE','CONFIRMADO','CONCLUIDO','CANCELADO')),
    CONSTRAINT ck_agendamento_horas  CHECK (hora_fim > hora_inicio),
    CONSTRAINT ck_agendamento_valor  CHECK (valor >= 0),
    -- Protecao final contra conflitos (inclusive requisicoes simultaneas):
    -- dois agendamentos ativos nao podem ocupar o mesmo periodo. CANCELADO libera o horario.
    CONSTRAINT ex_agendamento_sem_conflito EXCLUDE USING gist (
        tsrange(data + hora_inicio, data + hora_fim) WITH &&
    ) WHERE (status IN ('PENDENTE','CONFIRMADO','CONCLUIDO'))
);
CREATE INDEX ix_agendamento_data    ON agendamento (data);
CREATE INDEX ix_agendamento_status  ON agendamento (status);
CREATE INDEX ix_agendamento_cliente ON agendamento (cliente_id);

-- dia_semana: padrao ISO (1 = segunda ... 7 = domingo)
CREATE TABLE horario_funcionamento (
    id                BIGSERIAL PRIMARY KEY,
    dia_semana        SMALLINT NOT NULL UNIQUE,
    ativo             BOOLEAN NOT NULL DEFAULT FALSE,
    abertura          TIME,
    fechamento        TIME,
    intervalo_inicio  TIME,
    intervalo_fim     TIME,
    CONSTRAINT ck_hf_dia      CHECK (dia_semana BETWEEN 1 AND 7),
    CONSTRAINT ck_hf_ativo    CHECK (NOT ativo OR (abertura IS NOT NULL AND fechamento IS NOT NULL AND fechamento > abertura)),
    CONSTRAINT ck_hf_intervalo CHECK (
        (intervalo_inicio IS NULL AND intervalo_fim IS NULL)
        OR (intervalo_inicio IS NOT NULL AND intervalo_fim IS NOT NULL AND intervalo_fim > intervalo_inicio
            AND abertura IS NOT NULL AND intervalo_inicio >= abertura AND intervalo_fim <= fechamento))
);

-- Folgas, ferias e bloqueios. Sem horas = dia(s) inteiro(s).
CREATE TABLE bloqueio_agenda (
    id           BIGSERIAL PRIMARY KEY,
    tipo         VARCHAR(20) NOT NULL DEFAULT 'BLOQUEIO',
    data_inicio  DATE NOT NULL,
    data_fim     DATE NOT NULL,
    hora_inicio  TIME,
    hora_fim     TIME,
    motivo       VARCHAR(200),
    criado_em    TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT ck_bloqueio_tipo   CHECK (tipo IN ('FOLGA','FERIAS','BLOQUEIO')),
    CONSTRAINT ck_bloqueio_datas  CHECK (data_fim >= data_inicio),
    CONSTRAINT ck_bloqueio_horas  CHECK (
        (hora_inicio IS NULL AND hora_fim IS NULL)
        OR (hora_inicio IS NOT NULL AND hora_fim IS NOT NULL AND hora_fim > hora_inicio))
);
CREATE INDEX ix_bloqueio_datas ON bloqueio_agenda (data_inicio, data_fim);

CREATE TABLE portfolio (
    id          BIGSERIAL PRIMARY KEY,
    titulo      VARCHAR(120) NOT NULL,
    descricao   TEXT,
    categoria   VARCHAR(80) NOT NULL,
    imagem_url  VARCHAR(500),
    ordem       INTEGER NOT NULL DEFAULT 0,
    criado_em   TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT ck_portfolio_titulo CHECK (length(btrim(titulo)) > 0)
);
CREATE INDEX ix_portfolio_categoria ON portfolio (categoria);

-- Linha unica (id = 1) com dados editaveis do estabelecimento e da profissional.
CREATE TABLE estabelecimento (
    id                  SMALLINT PRIMARY KEY DEFAULT 1,
    nome                VARCHAR(120) NOT NULL DEFAULT 'NATYELLE NAIL DESIGNER',
    frase_apresentacao  VARCHAR(255),
    endereco            VARCHAR(200),
    bairro              VARCHAR(100),
    cidade              VARCHAR(100),
    estado              VARCHAR(2),
    cep                 VARCHAR(9),
    latitude            NUMERIC(9,6),
    longitude           NUMERIC(9,6),
    whatsapp            VARCHAR(20),
    instagram           VARCHAR(200),
    facebook            VARCHAR(200),
    sobre_texto         TEXT,
    sobre_especialidades TEXT,
    sobre_experiencia   TEXT,
    sobre_diferenciais  TEXT,
    foto_profissional_url VARCHAR(500),
    CONSTRAINT ck_estab_unico CHECK (id = 1),
    CONSTRAINT ck_estab_lat CHECK (latitude  IS NULL OR latitude  BETWEEN -90  AND 90),
    CONSTRAINT ck_estab_lng CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);
