package br.com.meunegocio360.core.catalogo.application;

import br.com.meunegocio360.core.catalogo.api.AlterarSituacaoItemCatalogoRequest;
import br.com.meunegocio360.core.catalogo.api.AtualizarItemCatalogoRequest;
import br.com.meunegocio360.core.catalogo.api.CategoriaResumoResponse;
import br.com.meunegocio360.core.catalogo.api.ItemCatalogoRequest;
import br.com.meunegocio360.core.catalogo.api.ItemCatalogoResponse;
import br.com.meunegocio360.core.catalogo.api.PaginaItensCatalogoResponse;
import br.com.meunegocio360.core.catalogo.domain.Categoria;
import br.com.meunegocio360.core.catalogo.domain.CategoriaInvalidaCatalogo;
import br.com.meunegocio360.core.catalogo.domain.CategoriaRepositorio;
import br.com.meunegocio360.core.catalogo.domain.ConflitoItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.ItemCatalogoRepositorio;
import br.com.meunegocio360.core.catalogo.domain.PaginaItensCatalogo;
import br.com.meunegocio360.core.catalogo.domain.SituacaoCatalogo;
import br.com.meunegocio360.core.catalogo.domain.TipoItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.VerificadorVinculoItem;
import br.com.meunegocio360.core.empresa.application.EmpresaAtiva;
import br.com.meunegocio360.core.shared.error.ErroDeNegocio;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.Clock;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ItemCatalogoService {

  private static final BigDecimal PRECO_MAXIMO = new BigDecimal("9999999999.99");

  private final ItemCatalogoRepositorio itemRepositorio;
  private final CategoriaRepositorio categoriaRepositorio;
  private final EmpresaAtiva empresaAtiva;
  private final List<VerificadorVinculoItem> verificadoresVinculo;
  private final Clock clock;

  public ItemCatalogoService(
      ItemCatalogoRepositorio itemRepositorio,
      CategoriaRepositorio categoriaRepositorio,
      EmpresaAtiva empresaAtiva,
      List<VerificadorVinculoItem> verificadoresVinculo,
      Clock clock) {
    this.itemRepositorio = itemRepositorio;
    this.categoriaRepositorio = categoriaRepositorio;
    this.empresaAtiva = empresaAtiva;
    this.verificadoresVinculo = verificadoresVinculo;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public PaginaItensCatalogoResponse listar(
      String q,
      TipoItemCatalogo tipo,
      UUID categoriaId,
      SituacaoCatalogo situacao,
      int page,
      int size,
      String sort) {
    validarPaginacao(page, size, sort);
    String busca = q == null ? "" : q.trim();
    PaginaItensCatalogo resultado =
        itemRepositorio.listar(
            empresaAtiva.obterId(),
            ativoPara(situacao),
            tipo,
            categoriaId,
            normalizarBusca(busca),
            normalizarBusca(busca),
            page,
            size,
            sort);
    return new PaginaItensCatalogoResponse(
        resultado.content().stream().map(ItemCatalogoService::resposta).toList(),
        resultado.page(),
        resultado.size(),
        resultado.totalElements(),
        resultado.totalPages());
  }

  @Transactional
  public ItemCatalogoResponse cadastrar(ItemCatalogoRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    String codigo = request.codigo();
    if (codigo != null && itemRepositorio.buscarPorCodigoEEmpresa(codigo, empresaId).isPresent()) {
      throw codigoDuplicado();
    }

    Categoria categoria = resolverCategoria(request.categoriaId(), empresaId, null);
    ItemCatalogo item =
        new ItemCatalogo(
            empresaId,
            categoria,
            request.tipo(),
            codigo,
            codigo == null ? null : normalizarBusca(codigo),
            request.nome(),
            normalizarBusca(request.nome()),
            request.descricao(),
            normalizarUnidade(request.unidade(), request.tipo()),
            parsePreco(request.preco()),
            clock.instant());
    return salvar(item);
  }

  @Transactional(readOnly = true)
  public ItemCatalogoResponse consultar(UUID id) {
    return resposta(buscarPorIdEEmpresa(id, empresaAtiva.obterId()));
  }

  @Transactional
  public ItemCatalogoResponse atualizar(UUID id, AtualizarItemCatalogoRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    ItemCatalogo item = buscarPorIdEEmpresa(id, empresaId);
    validarVersao(item, request.versao());
    if (item.getTipo() != request.tipo()) {
      throw new ErroDeNegocio(
          422,
          "ITEM_TYPE_IMMUTABLE",
          "Tipo de item imutável",
          "O tipo do item não pode ser alterado depois da criação.");
    }

    String codigo = request.codigo();
    if (codigo != null) {
      itemRepositorio
          .buscarPorCodigoEEmpresaExcetoId(codigo, empresaId, id)
          .ifPresent(ItemCatalogoService::lancarCodigoDuplicado);
    }

    Categoria categoria = resolverCategoria(request.categoriaId(), empresaId, item.getCategoria());
    item.atualizar(
        categoria,
        codigo,
        codigo == null ? null : normalizarBusca(codigo),
        request.nome(),
        normalizarBusca(request.nome()),
        request.descricao(),
        normalizarUnidade(request.unidade(), request.tipo()),
        parsePreco(request.preco()),
        clock.instant());
    return salvar(item);
  }

  @Transactional
  public ItemCatalogoResponse alterarSituacao(UUID id, AlterarSituacaoItemCatalogoRequest request) {
    ItemCatalogo item = buscarPorIdEEmpresa(id, empresaAtiva.obterId());
    validarVersao(item, request.versao());
    item.alterarSituacao(request.ativo(), clock.instant());
    return salvar(item);
  }

  @Transactional
  public void excluir(UUID id) {
    ItemCatalogo item = buscarPorIdEEmpresa(id, empresaAtiva.obterId());
    if (verificadoresVinculo.stream().anyMatch(verificador -> verificador.possuiVinculo(id))) {
      throw new ErroDeNegocio(
          422,
          "ITEM_HAS_HISTORY",
          "Item com histórico",
          "O item possui vendas ou compras vinculadas e não pode ser excluído. Inative o item.");
    }
    itemRepositorio.excluir(item);
  }

  private Categoria resolverCategoria(UUID categoriaId, UUID empresaId, Categoria atual) {
    if (categoriaId == null) {
      return null;
    }

    Categoria categoria =
        categoriaRepositorio
            .bloquearPorIdEEmpresa(categoriaId, empresaId)
            .orElseThrow(ItemCatalogoService::categoriaInvalida);
    if (!categoria.isAtivo() && (atual == null || !categoria.getId().equals(atual.getId()))) {
      throw categoriaInvalida();
    }
    return categoria;
  }

  private ItemCatalogoResponse salvar(ItemCatalogo item) {
    try {
      return resposta(itemRepositorio.salvar(item));
    } catch (ConflitoItemCatalogo conflito) {
      throw codigoDuplicado();
    } catch (CategoriaInvalidaCatalogo conflito) {
      throw categoriaInvalida();
    } catch (ObjectOptimisticLockingFailureException conflito) {
      throw versaoDesatualizada();
    }
  }

  private ItemCatalogo buscarPorIdEEmpresa(UUID id, UUID empresaId) {
    return itemRepositorio
        .buscarPorIdEEmpresa(id, empresaId)
        .orElseThrow(ItemCatalogoService::itemNaoEncontrado);
  }

  private static BigDecimal parsePreco(String preco) {
    BigDecimal valor = new BigDecimal(preco).setScale(2, RoundingMode.UNNECESSARY);
    if (valor.signum() < 0 || valor.compareTo(PRECO_MAXIMO) > 0) {
      throw new ErroDeNegocio(
          400,
          "VALIDATION_ERROR",
          "Dados inválidos",
          "O preço deve estar entre 0 e 9999999999.99.");
    }
    return valor;
  }

  private static String normalizarUnidade(String unidade, TipoItemCatalogo tipo) {
    if (unidade == null || unidade.isBlank()) {
      return tipo == TipoItemCatalogo.PRODUTO ? "UN" : "H";
    }
    return unidade.trim().toUpperCase(Locale.ROOT);
  }

  private static String normalizarBusca(String value) {
    if (value == null || value.isBlank()) {
      return "";
    }
    return Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
        .replaceAll("\\p{M}", "")
        .toLowerCase(Locale.ROOT);
  }

  private static void validarVersao(ItemCatalogo item, long versaoRecebida) {
    if (item.getVersao() != versaoRecebida) {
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
    if (!"nome".equals(sort) && !"preco".equals(sort) && !"criadoEm".equals(sort)) {
      throw new ErroDeNegocio(
          400, "VALIDATION_ERROR", "Dados inválidos", "sort permitido: nome, preco, criadoEm.");
    }
  }

  private static Boolean ativoPara(SituacaoCatalogo situacao) {
    return switch (situacao) {
      case ATIVO -> true;
      case INATIVO -> false;
      case TODOS -> null;
    };
  }

  private static void lancarCodigoDuplicado(ItemCatalogo item) {
    throw codigoDuplicado();
  }

  private static ErroDeNegocio codigoDuplicado() {
    return new ErroDeNegocio(
        409,
        "ITEM_CODE_DUPLICATE",
        "Código já cadastrado",
        "Já existe um item com este código nesta empresa.");
  }

  private static ErroDeNegocio categoriaInvalida() {
    return new ErroDeNegocio(
        422, "CATEGORY_INVALID", "Categoria inválida", "Selecione uma categoria ativa da empresa.");
  }

  private static ErroDeNegocio itemNaoEncontrado() {
    return new ErroDeNegocio(
        404, "ITEM_NOT_FOUND", "Item não encontrado", "O item não existe na empresa ativa.");
  }

  private static ErroDeNegocio versaoDesatualizada() {
    return new ErroDeNegocio(
        409,
        "VERSION_CONFLICT",
        "Conflito de versão",
        "O item foi alterado por outra operação. Consulte os dados atuais e tente novamente.");
  }

  private static ItemCatalogoResponse resposta(ItemCatalogo item) {
    CategoriaResumoResponse categoria =
        item.getCategoria() == null
            ? null
            : new CategoriaResumoResponse(
                item.getCategoria().getId(), item.getCategoria().getNome());
    return new ItemCatalogoResponse(
        item.getId(),
        item.getTipo(),
        item.getCodigo(),
        item.getNome(),
        item.getDescricao(),
        item.getUnidade(),
        item.getPreco().setScale(2, RoundingMode.UNNECESSARY).toPlainString(),
        categoria,
        item.isAtivo(),
        item.getCriadoEm(),
        item.getAtualizadoEm(),
        item.getVersao());
  }
}
