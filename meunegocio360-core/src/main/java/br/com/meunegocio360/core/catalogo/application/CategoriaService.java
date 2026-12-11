package br.com.meunegocio360.core.catalogo.application;

import br.com.meunegocio360.core.catalogo.api.AlterarSituacaoCategoriaRequest;
import br.com.meunegocio360.core.catalogo.api.AtualizarCategoriaRequest;
import br.com.meunegocio360.core.catalogo.api.CategoriaRequest;
import br.com.meunegocio360.core.catalogo.api.CategoriaResponse;
import br.com.meunegocio360.core.catalogo.api.PaginaCategoriasResponse;
import br.com.meunegocio360.core.catalogo.domain.Categoria;
import br.com.meunegocio360.core.catalogo.domain.CategoriaRepositorio;
import br.com.meunegocio360.core.catalogo.domain.ConflitoCategoria;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogoRepositorio;
import br.com.meunegocio360.core.catalogo.domain.PaginaCategorias;
import br.com.meunegocio360.core.catalogo.domain.SituacaoCatalogo;
import br.com.meunegocio360.core.empresa.application.EmpresaAtiva;
import br.com.meunegocio360.core.shared.error.ErroDeNegocio;
import java.text.Normalizer;
import java.time.Clock;
import java.util.Locale;
import java.util.UUID;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoriaService {

  private final CategoriaRepositorio categoriaRepositorio;
  private final ItemCatalogoRepositorio itemRepositorio;
  private final EmpresaAtiva empresaAtiva;
  private final Clock clock;

  public CategoriaService(
      CategoriaRepositorio categoriaRepositorio,
      ItemCatalogoRepositorio itemRepositorio,
      EmpresaAtiva empresaAtiva,
      Clock clock) {
    this.categoriaRepositorio = categoriaRepositorio;
    this.itemRepositorio = itemRepositorio;
    this.empresaAtiva = empresaAtiva;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public PaginaCategoriasResponse listar(
      String q, SituacaoCatalogo situacao, int page, int size, String sort) {
    validarPaginacao(page, size, sort);
    String busca = normalizarNome(q == null ? "" : q.trim());
    PaginaCategorias resultado =
        categoriaRepositorio.listar(
            empresaAtiva.obterId(), ativoPara(situacao), busca, page, size, sort);
    return new PaginaCategoriasResponse(
        resultado.content().stream().map(CategoriaService::resposta).toList(),
        resultado.page(),
        resultado.size(),
        resultado.totalElements(),
        resultado.totalPages());
  }

  @Transactional
  public CategoriaResponse cadastrar(CategoriaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    String nomeNormalizado = normalizarNome(request.nome());
    if (categoriaRepositorio
        .buscarPorNomeNormalizadoEEmpresa(nomeNormalizado, empresaId)
        .isPresent()) {
      throw categoriaDuplicada();
    }

    Categoria categoria =
        new Categoria(empresaId, request.nome(), nomeNormalizado, clock.instant());
    return salvar(categoria);
  }

  @Transactional
  public CategoriaResponse atualizar(UUID id, AtualizarCategoriaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    Categoria categoria = bloquearPorIdEEmpresa(id, empresaId);
    validarVersao(categoria, request.versao());
    String nomeNormalizado = normalizarNome(request.nome());
    if (categoriaRepositorio
        .buscarPorNomeNormalizadoEEmpresaExcetoId(nomeNormalizado, empresaId, id)
        .isPresent()) {
      throw categoriaDuplicada();
    }

    categoria.renomear(request.nome(), nomeNormalizado, clock.instant());
    return salvar(categoria);
  }

  @Transactional
  public CategoriaResponse alterarSituacao(UUID id, AlterarSituacaoCategoriaRequest request) {
    Categoria categoria = bloquearPorIdEEmpresa(id, empresaAtiva.obterId());
    validarVersao(categoria, request.versao());
    categoria.alterarSituacao(request.ativo(), clock.instant());
    return salvar(categoria);
  }

  @Transactional
  public void excluir(UUID id) {
    UUID empresaId = empresaAtiva.obterId();
    Categoria categoria = bloquearPorIdEEmpresa(id, empresaId);
    long quantidade = itemRepositorio.contarPorCategoria(empresaId, id);
    if (quantidade > 0) {
      throw new ErroDeNegocio(
          422,
          "CATEGORY_IN_USE",
          "Categoria em uso",
          "A categoria possui "
              + quantidade
              + " item(ns) vinculado(s) e não pode ser excluída. Inative a categoria.");
    }
    categoriaRepositorio.excluir(categoria);
  }

  private CategoriaResponse salvar(Categoria categoria) {
    try {
      return resposta(categoriaRepositorio.salvar(categoria));
    } catch (ConflitoCategoria conflito) {
      throw categoriaDuplicada();
    } catch (ObjectOptimisticLockingFailureException conflito) {
      throw versaoDesatualizada();
    }
  }

  private Categoria bloquearPorIdEEmpresa(UUID id, UUID empresaId) {
    return categoriaRepositorio
        .bloquearPorIdEEmpresa(id, empresaId)
        .orElseThrow(CategoriaService::categoriaNaoEncontrada);
  }

  private static void validarVersao(Categoria categoria, long versaoRecebida) {
    if (categoria.getVersao() != versaoRecebida) {
      throw versaoDesatualizada();
    }
  }

  private static void validarPaginacao(int page, int size, String sort) {
    if (page < 0 || size < 1 || size > 100) {
      throw new ErroDeNegocio(
          400,
          "VALIDATION_ERROR",
          "Dados inválidos",
          "page deve ser maior ou igual a 0 e size deve estar entre 1 e 100.");
    }
    if (!"nome".equals(sort)) {
      throw new ErroDeNegocio(400, "VALIDATION_ERROR", "Dados inválidos", "sort permitido: nome.");
    }
  }

  private static Boolean ativoPara(SituacaoCatalogo situacao) {
    return switch (situacao) {
      case ATIVO -> true;
      case INATIVO -> false;
      case TODOS -> null;
    };
  }

  private static String normalizarNome(String value) {
    return Normalizer.normalize(value, Normalizer.Form.NFD)
        .replaceAll("\\p{M}", "")
        .toLowerCase(Locale.ROOT);
  }

  private static ErroDeNegocio categoriaNaoEncontrada() {
    return new ErroDeNegocio(
        404,
        "CATEGORY_NOT_FOUND",
        "Categoria não encontrada",
        "A categoria não existe na empresa ativa.");
  }

  private static ErroDeNegocio categoriaDuplicada() {
    return new ErroDeNegocio(
        409,
        "CATEGORY_NAME_DUPLICATE",
        "Nome de categoria já cadastrado",
        "Já existe uma categoria com este nome nesta empresa.");
  }

  private static ErroDeNegocio versaoDesatualizada() {
    return new ErroDeNegocio(
        409,
        "VERSION_CONFLICT",
        "Conflito de versão",
        "A categoria foi alterada por outra operação. Consulte os dados atuais e tente novamente.");
  }

  private static CategoriaResponse resposta(Categoria categoria) {
    return new CategoriaResponse(
        categoria.getId(),
        categoria.getNome(),
        categoria.isAtivo(),
        categoria.getCriadoEm(),
        categoria.getAtualizadoEm(),
        categoria.getVersao());
  }
}
