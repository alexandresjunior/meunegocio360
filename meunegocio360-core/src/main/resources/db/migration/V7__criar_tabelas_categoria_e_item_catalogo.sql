CREATE TABLE categoria (
    id UUID NOT NULL,
    empresa_id UUID NOT NULL,
    nome VARCHAR(80) NOT NULL,
    nome_normalizado VARCHAR(80) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL,
    atualizado_em TIMESTAMPTZ NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_categoria PRIMARY KEY (id),
    CONSTRAINT fk_categoria_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT uk_categoria_empresa_nome_normalizado UNIQUE (empresa_id, nome_normalizado)
);

CREATE INDEX idx_categoria_empresa_ativo ON categoria (empresa_id, ativo);
CREATE INDEX idx_categoria_empresa_nome ON categoria (empresa_id, nome);

CREATE TABLE item_catalogo (
    id UUID NOT NULL,
    empresa_id UUID NOT NULL,
    categoria_id UUID NULL,
    tipo VARCHAR(10) NOT NULL,
    codigo VARCHAR(40) NULL,
    codigo_normalizado VARCHAR(40) NULL,
    nome VARCHAR(150) NOT NULL,
    nome_normalizado VARCHAR(150) NOT NULL,
    descricao VARCHAR(500) NULL,
    unidade VARCHAR(6) NOT NULL,
    preco DECIMAL(12, 2) NOT NULL,
    estoque_minimo DECIMAL(15, 3) NOT NULL DEFAULT 0,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL,
    atualizado_em TIMESTAMPTZ NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_item_catalogo PRIMARY KEY (id),
    CONSTRAINT fk_item_catalogo_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT fk_item_catalogo_categoria FOREIGN KEY (categoria_id) REFERENCES categoria (id),
    CONSTRAINT uk_item_catalogo_empresa_codigo UNIQUE (empresa_id, codigo),
    CONSTRAINT ck_item_catalogo_tipo CHECK (tipo IN ('PRODUTO', 'SERVICO')),
    CONSTRAINT ck_item_catalogo_preco CHECK (preco >= 0),
    CONSTRAINT ck_item_catalogo_estoque_minimo CHECK (estoque_minimo >= 0)
);

CREATE INDEX idx_item_catalogo_empresa_tipo_ativo ON item_catalogo (empresa_id, tipo, ativo);
CREATE INDEX idx_item_catalogo_empresa_nome ON item_catalogo (empresa_id, nome);
CREATE INDEX idx_item_catalogo_empresa_nome_normalizado
    ON item_catalogo (empresa_id, nome_normalizado);
CREATE INDEX idx_item_catalogo_empresa_codigo_normalizado
    ON item_catalogo (empresa_id, codigo_normalizado);
CREATE INDEX idx_item_catalogo_categoria ON item_catalogo (categoria_id);
