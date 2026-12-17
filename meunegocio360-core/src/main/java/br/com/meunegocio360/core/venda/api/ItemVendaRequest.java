package br.com.meunegocio360.core.venda.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.UUID;

public record ItemVendaRequest(
    @NotNull(message = "é obrigatório") UUID itemCatalogoId,
    @NotBlank(message = "é obrigatório")
        @Pattern(
            regexp = "\\d{1,6}(\\.\\d{1,3})?",
            message = "deve ser positivo, ter até 3 casas decimais e no máximo 999999.999")
        String quantidade,
    @Pattern(
            regexp = "\\d{1,10}(\\.\\d{1,2})?",
            message = "deve ser não negativo, ter até 2 casas decimais e no máximo 9999999999.99")
        String precoUnitario) {}
