package br.com.meunegocio360.core.venda.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.time.LocalDate;

public record ConfirmarVendaRequest(
    @NotNull(message = "é obrigatório") @PositiveOrZero(message = "deve ser maior ou igual a zero")
        Long versao,
    @Min(value = 1, message = "deve estar entre 1 e 12")
        @Max(value = 12, message = "deve estar entre 1 e 12")
        Integer parcelas,
    LocalDate primeiroVencimento) {}
