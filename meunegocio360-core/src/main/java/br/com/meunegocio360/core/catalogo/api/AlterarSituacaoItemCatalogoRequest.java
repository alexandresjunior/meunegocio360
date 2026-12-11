package br.com.meunegocio360.core.catalogo.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record AlterarSituacaoItemCatalogoRequest(
    @NotNull(message = "é obrigatório") Boolean ativo,
    @NotNull(message = "é obrigatório") @PositiveOrZero Long versao) {}
