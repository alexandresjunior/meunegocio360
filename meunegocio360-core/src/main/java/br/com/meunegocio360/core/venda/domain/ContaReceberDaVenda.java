package br.com.meunegocio360.core.venda.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface ContaReceberDaVenda {

  List<ResumoContaReceber> gerar(UUID empresaId, UUID vendaId, List<ParcelaDaVenda> parcelas);

  List<ResumoContaReceber> resumir(UUID empresaId, UUID vendaId);

  void cancelarAbertas(UUID empresaId, UUID vendaId, UUID usuarioId);

  record ResumoContaReceber(
      UUID id, int parcela, int totalParcelas, BigDecimal valor, LocalDate vencimento) {}
}
