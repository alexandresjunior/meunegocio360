package br.com.meunegocio360.core.catalogo.domain;

import java.util.Optional;
import java.util.UUID;

public interface CategoriaRepositorio {

  PaginaCategorias listar(
      UUID empresaId, Boolean ativo, String busca, int page, int size, String sort);

  Optional<Categoria> buscarPorIdEEmpresa(UUID id, UUID empresaId);

  Optional<Categoria> bloquearPorIdEEmpresa(UUID id, UUID empresaId);

  Optional<Categoria> buscarPorNomeNormalizadoEEmpresa(String nomeNormalizado, UUID empresaId);

  Optional<Categoria> buscarPorNomeNormalizadoEEmpresaExcetoId(
      String nomeNormalizado, UUID empresaId, UUID id);

  Categoria salvar(Categoria categoria);

  void excluir(Categoria categoria);
}
