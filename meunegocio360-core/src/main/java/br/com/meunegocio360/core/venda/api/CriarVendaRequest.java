package br.com.meunegocio360.core.venda.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record CriarVendaRequest(
    @NotNull(message = "é obrigatório") UUID clienteId,
    LocalDate dataVenda,
    @Size(max = 500, message = "deve conter no máximo 500 caracteres") String observacao,
    @Size(max = 100, message = "deve conter no máximo 100 itens")
        List<@Valid ItemVendaRequest> itens) {

  public CriarVendaRequest {
    observacao = limpar(observacao);
    itens = itens == null ? List.of() : List.copyOf(itens);
  }

  static String limpar(String valor) {
    if (valor == null) {
      return null;
    }
    String limpo = valor.trim();
    return limpo.isEmpty() ? null : limpo;
  }
}
