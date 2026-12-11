package br.com.meunegocio360.core.catalogo.infra.persistence;

import br.com.meunegocio360.core.catalogo.domain.Categoria;
import br.com.meunegocio360.core.catalogo.domain.CategoriaRepositorio;
import br.com.meunegocio360.core.catalogo.domain.ConflitoCategoria;
import br.com.meunegocio360.core.catalogo.domain.PaginaCategorias;
import java.util.Optional;
import java.util.UUID;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

@Repository
public class CategoriaRepositorioJpa implements CategoriaRepositorio {

  private static final String NAME_CONSTRAINT = "uk_categoria_empresa_nome_normalizado";

  private final SpringDataCategoriaRepository repository;

  public CategoriaRepositorioJpa(SpringDataCategoriaRepository repository) {
    this.repository = repository;
  }

  @Override
  public PaginaCategorias listar(
      UUID empresaId, Boolean ativo, String busca, int page, int size, String sort) {
    Page<Categoria> resultado =
        repository.listar(
            empresaId,
            ativo,
            busca == null ? "" : busca,
            PageRequest.of(page, size, Sort.by(sort)));
    return new PaginaCategorias(
        resultado.getContent(),
        resultado.getNumber(),
        resultado.getSize(),
        resultado.getTotalElements(),
        resultado.getTotalPages());
  }

  @Override
  public Optional<Categoria> buscarPorIdEEmpresa(UUID id, UUID empresaId) {
    return repository.findByIdAndEmpresaId(id, empresaId);
  }

  @Override
  public Optional<Categoria> bloquearPorIdEEmpresa(UUID id, UUID empresaId) {
    return repository.bloquearPorIdEEmpresa(id, empresaId);
  }

  @Override
  public Optional<Categoria> buscarPorNomeNormalizadoEEmpresa(
      String nomeNormalizado, UUID empresaId) {
    return repository.findByNomeNormalizadoAndEmpresaId(nomeNormalizado, empresaId);
  }

  @Override
  public Optional<Categoria> buscarPorNomeNormalizadoEEmpresaExcetoId(
      String nomeNormalizado, UUID empresaId, UUID id) {
    return repository.findByNomeNormalizadoAndEmpresaIdAndIdNot(nomeNormalizado, empresaId, id);
  }

  @Override
  public Categoria salvar(Categoria categoria) {
    try {
      return repository.saveAndFlush(categoria);
    } catch (DataIntegrityViolationException exception) {
      if (violouUnicidadeDeNome(exception)) {
        throw new ConflitoCategoria();
      }
      throw exception;
    }
  }

  @Override
  public void excluir(Categoria categoria) {
    repository.delete(categoria);
    repository.flush();
  }

  private static boolean violouUnicidadeDeNome(Throwable exception) {
    Throwable atual = exception;
    while (atual != null) {
      if (atual instanceof ConstraintViolationException violation
          && NAME_CONSTRAINT.equalsIgnoreCase(violation.getConstraintName())) {
        return true;
      }
      String mensagem = atual.getMessage();
      if (mensagem != null && mensagem.contains(NAME_CONSTRAINT)) {
        return true;
      }
      atual = atual.getCause();
    }
    return false;
  }
}
