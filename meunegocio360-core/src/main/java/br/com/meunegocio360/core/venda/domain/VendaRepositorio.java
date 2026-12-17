package br.com.meunegocio360.core.venda.domain;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface VendaRepositorio {

  PaginaVendas listar(
      UUID empresaId,
      StatusVenda status,
      UUID clienteId,
      Collection<UUID> clienteIds,
      boolean buscaAtiva,
      Integer numero,
      java.time.LocalDate de,
      java.time.LocalDate ate,
      int page,
      int size,
      String sort,
      boolean descending);

  Optional<Venda> buscarPorIdEEmpresa(UUID id, UUID empresaId);

  Venda salvar(Venda venda);

  void excluir(Venda venda);

  boolean existeVinculoCliente(UUID clienteId);

  boolean existeVinculoItem(UUID itemCatalogoId);

  int incrementarNumero(UUID empresaId);
}
