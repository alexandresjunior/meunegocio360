package br.com.meunegocio360.core.catalogo.infra.persistence;

import br.com.meunegocio360.core.catalogo.domain.CategoriaInvalidaCatalogo;
import br.com.meunegocio360.core.catalogo.domain.ConflitoItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogoRepositorio;
import br.com.meunegocio360.core.catalogo.domain.PaginaItensCatalogo;
import br.com.meunegocio360.core.catalogo.domain.TipoItemCatalogo;
import java.util.Optional;
import java.util.UUID;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

@Repository
public class ItemCatalogoRepositorioJpa implements ItemCatalogoRepositorio {

  private static final String CODE_CONSTRAINT = "uk_item_catalogo_empresa_codigo";
  private static final String CATEGORY_CONSTRAINT = "fk_item_catalogo_categoria";

  private final SpringDataItemCatalogoRepository repository;

  public ItemCatalogoRepositorioJpa(SpringDataItemCatalogoRepository repository) {
    this.repository = repository;
  }

  @Override
  public PaginaItensCatalogo listar(
      UUID empresaId,
      Boolean ativo,
      TipoItemCatalogo tipo,
      UUID categoriaId,
      String buscaNome,
      String buscaCodigo,
      int page,
      int size,
      String sort) {
    Page<ItemCatalogo> resultado =
        repository.listar(
            empresaId,
            ativo,
            tipo,
            categoriaId,
            buscaNome == null ? "" : buscaNome,
            buscaCodigo == null ? "" : buscaCodigo,
            PageRequest.of(page, size, Sort.by(sort)));
    return new PaginaItensCatalogo(
        resultado.getContent(),
        resultado.getNumber(),
        resultado.getSize(),
        resultado.getTotalElements(),
        resultado.getTotalPages());
  }

  @Override
  public Optional<ItemCatalogo> buscarPorIdEEmpresa(UUID id, UUID empresaId) {
    return repository.findByIdAndEmpresaId(id, empresaId);
  }

  @Override
  public Optional<ItemCatalogo> buscarPorCodigoEEmpresa(String codigo, UUID empresaId) {
    return repository.findByCodigoAndEmpresaId(codigo, empresaId);
  }

  @Override
  public Optional<ItemCatalogo> buscarPorCodigoEEmpresaExcetoId(
      String codigo, UUID empresaId, UUID id) {
    return repository.findByCodigoAndEmpresaIdAndIdNot(codigo, empresaId, id);
  }

  @Override
  public long contarPorCategoria(UUID empresaId, UUID categoriaId) {
    return repository.contarPorCategoria(empresaId, categoriaId);
  }

  @Override
  public ItemCatalogo salvar(ItemCatalogo item) {
    try {
      return repository.saveAndFlush(item);
    } catch (DataIntegrityViolationException exception) {
      if (violouRestricao(exception, CODE_CONSTRAINT)) {
        throw new ConflitoItemCatalogo();
      }
      if (violouRestricao(exception, CATEGORY_CONSTRAINT)) {
        throw new CategoriaInvalidaCatalogo();
      }
      throw exception;
    }
  }

  @Override
  public void excluir(ItemCatalogo item) {
    repository.delete(item);
  }

  private static boolean violouRestricao(Throwable exception, String constraint) {
    Throwable atual = exception;
    while (atual != null) {
      if (atual instanceof ConstraintViolationException violation
          && constraint.equalsIgnoreCase(violation.getConstraintName())) {
        return true;
      }
      String mensagem = atual.getMessage();
      if (mensagem != null && mensagem.contains(constraint)) {
        return true;
      }
      atual = atual.getCause();
    }
    return false;
  }
}
