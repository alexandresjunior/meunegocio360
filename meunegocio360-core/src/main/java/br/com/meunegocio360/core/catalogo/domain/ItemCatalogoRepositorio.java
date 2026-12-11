package br.com.meunegocio360.core.catalogo.domain;

import java.util.Optional;
import java.util.UUID;

public interface ItemCatalogoRepositorio {

  PaginaItensCatalogo listar(
      UUID empresaId,
      Boolean ativo,
      TipoItemCatalogo tipo,
      UUID categoriaId,
      String buscaNome,
      String buscaCodigo,
      int page,
      int size,
      String sort);

  Optional<ItemCatalogo> buscarPorIdEEmpresa(UUID id, UUID empresaId);

  Optional<ItemCatalogo> buscarPorCodigoEEmpresa(String codigo, UUID empresaId);

  Optional<ItemCatalogo> buscarPorCodigoEEmpresaExcetoId(String codigo, UUID empresaId, UUID id);

  long contarPorCategoria(UUID empresaId, UUID categoriaId);

  ItemCatalogo salvar(ItemCatalogo item);

  void excluir(ItemCatalogo item);
}
