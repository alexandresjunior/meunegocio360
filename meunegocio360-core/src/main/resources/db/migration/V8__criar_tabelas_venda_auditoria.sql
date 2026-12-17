CREATE TABLE venda (
    id UUID NOT NULL,
    empresa_id UUID NOT NULL,
    cliente_id UUID NOT NULL,
    numero INTEGER NULL,
    status VARCHAR(10) NOT NULL,
    data_venda DATE NOT NULL,
    observacao VARCHAR(500) NULL,
    total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    confirmada_em TIMESTAMPTZ NULL,
    confirmada_por UUID NULL,
    cancelada_em TIMESTAMPTZ NULL,
    cancelada_por UUID NULL,
    motivo_cancelamento VARCHAR(300) NULL,
    criado_em TIMESTAMPTZ NOT NULL,
    atualizado_em TIMESTAMPTZ NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_venda PRIMARY KEY (id),
    CONSTRAINT fk_venda_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT fk_venda_cliente FOREIGN KEY (cliente_id) REFERENCES cliente (id),
    CONSTRAINT fk_venda_confirmada_por FOREIGN KEY (confirmada_por) REFERENCES usuario (id),
    CONSTRAINT fk_venda_cancelada_por FOREIGN KEY (cancelada_por) REFERENCES usuario (id),
    CONSTRAINT uk_venda_empresa_numero UNIQUE (empresa_id, numero),
    CONSTRAINT ck_venda_status CHECK (status IN ('RASCUNHO', 'CONFIRMADA', 'CANCELADA')),
    CONSTRAINT ck_venda_total CHECK (total >= 0),
    CONSTRAINT ck_venda_estado CHECK (
        (status = 'RASCUNHO' AND numero IS NULL AND confirmada_em IS NULL
            AND confirmada_por IS NULL AND cancelada_em IS NULL AND cancelada_por IS NULL
            AND motivo_cancelamento IS NULL)
        OR
        (status = 'CONFIRMADA' AND numero IS NOT NULL AND confirmada_em IS NOT NULL
            AND confirmada_por IS NOT NULL AND cancelada_em IS NULL AND cancelada_por IS NULL
            AND motivo_cancelamento IS NULL)
        OR
        (status = 'CANCELADA' AND numero IS NOT NULL AND confirmada_em IS NOT NULL
            AND confirmada_por IS NOT NULL AND cancelada_em IS NOT NULL
            AND cancelada_por IS NOT NULL AND motivo_cancelamento IS NOT NULL)
    )
);

CREATE INDEX idx_venda_empresa_status_data ON venda (empresa_id, status, data_venda);
CREATE INDEX idx_venda_empresa_cliente ON venda (empresa_id, cliente_id);
CREATE INDEX idx_venda_empresa_data ON venda (empresa_id, data_venda);

CREATE TABLE item_venda (
    id UUID NOT NULL,
    empresa_id UUID NOT NULL,
    venda_id UUID NOT NULL,
    item_catalogo_id UUID NOT NULL,
    ordem SMALLINT NOT NULL,
    codigo VARCHAR(40) NULL,
    nome VARCHAR(150) NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    unidade VARCHAR(6) NOT NULL,
    quantidade NUMERIC(9, 3) NOT NULL,
    preco_unitario NUMERIC(12, 2) NOT NULL,
    total NUMERIC(12, 2) NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL,
    atualizado_em TIMESTAMPTZ NOT NULL,
    versao BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_item_venda PRIMARY KEY (id),
    CONSTRAINT fk_item_venda_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT fk_item_venda_venda FOREIGN KEY (venda_id) REFERENCES venda (id) ON DELETE CASCADE,
    CONSTRAINT fk_item_venda_catalogo FOREIGN KEY (item_catalogo_id) REFERENCES item_catalogo (id),
    CONSTRAINT ck_item_venda_tipo CHECK (tipo IN ('PRODUTO', 'SERVICO')),
    CONSTRAINT ck_item_venda_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_item_venda_preco CHECK (preco_unitario >= 0),
    CONSTRAINT ck_item_venda_total CHECK (total >= 0)
);

CREATE INDEX idx_item_venda_empresa_catalogo ON item_venda (empresa_id, item_catalogo_id);
CREATE INDEX idx_item_venda_venda_ordem ON item_venda (venda_id, ordem);

CREATE TABLE contador_numeracao (
    empresa_id UUID NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    ultimo_numero INTEGER NOT NULL,
    CONSTRAINT pk_contador_numeracao PRIMARY KEY (empresa_id, tipo),
    CONSTRAINT fk_contador_numeracao_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT ck_contador_numeracao_positivo CHECK (ultimo_numero > 0)
);

CREATE TABLE registro_auditoria (
    id UUID NOT NULL,
    empresa_id UUID NOT NULL,
    entidade VARCHAR(30) NOT NULL,
    entidade_id UUID NOT NULL,
    acao VARCHAR(40) NOT NULL,
    usuario_id UUID NOT NULL,
    ocorrido_em TIMESTAMPTZ NOT NULL,
    detalhe VARCHAR(300) NULL,
    CONSTRAINT pk_registro_auditoria PRIMARY KEY (id),
    CONSTRAINT fk_registro_auditoria_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id),
    CONSTRAINT fk_registro_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);

CREATE INDEX idx_registro_auditoria_entidade
    ON registro_auditoria (empresa_id, entidade, entidade_id, ocorrido_em);

CREATE FUNCTION impedir_alteracao_registro_auditoria() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'registro_auditoria é append-only'
        USING ERRCODE = '55000';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_registro_auditoria_append_only
    BEFORE UPDATE OR DELETE ON registro_auditoria
    FOR EACH ROW EXECUTE FUNCTION impedir_alteracao_registro_auditoria();
