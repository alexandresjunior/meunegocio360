package br.com.meunegocio360.core.venda.api;

import br.com.meunegocio360.core.venda.domain.StatusVenda;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record VendaResponse(
    UUID id,
    Integer numero,
    StatusVenda status,
    ClienteVendaResponse cliente,
    LocalDate dataVenda,
    String observacao,
    List<ItemVendaResponse> itens,
    String total,
    Instant confirmadaEm,
    UsuarioVendaResponse confirmadaPor,
    Instant canceladaEm,
    UsuarioVendaResponse canceladaPor,
    String motivoCancelamento,
    List<ContaReceberResponse> contasReceber,
    List<HistoricoVendaResponse> historico,
    Instant criadoEm,
    Instant atualizadoEm,
    long versao) {

  public record ClienteVendaResponse(UUID id, String nome, String documento) {}

  public record UsuarioVendaResponse(UUID id, String nome) {}

  public record ContaReceberResponse(
      UUID id, int parcela, int totalParcelas, String valor, LocalDate vencimento) {}

  public record HistoricoVendaResponse(
      String acao, String usuario, Instant ocorridoEm, String detalhe) {}
}
