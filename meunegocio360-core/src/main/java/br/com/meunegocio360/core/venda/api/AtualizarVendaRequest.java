package br.com.meunegocio360.core.venda.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record AtualizarVendaRequest(
    @NotNull(message = "é obrigatório") @PositiveOrZero(message = "deve ser maior ou igual a zero")
        Long versao,
    @NotNull(message = "é obrigatório") UUID clienteId,
    LocalDate dataVenda,
    @Size(max = 500, message = "deve conter no máximo 500 caracteres") String observacao,
    @Size(max = 100, message = "deve conter no máximo 100 itens")
        List<@Valid ItemVendaRequest> itens) {

  public AtualizarVendaRequest {
    observacao = CriarVendaRequest.limpar(observacao);
    itens = itens == null ? List.of() : List.copyOf(itens);
  }
}
