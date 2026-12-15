ALTER TABLE fornecedor ADD COLUMN nome_normalizado VARCHAR(150);

UPDATE fornecedor
SET nome_normalizado =
    translate(
        lower(nome),
        'áàãâäéèêëíìîïóòõôöúùûüç',
        'aaaaaeeeeiiiiooooouuuuc');

ALTER TABLE fornecedor ALTER COLUMN nome_normalizado SET NOT NULL;

CREATE INDEX idx_fornecedor_empresa_nome_normalizado
    ON fornecedor (empresa_id, nome_normalizado);
