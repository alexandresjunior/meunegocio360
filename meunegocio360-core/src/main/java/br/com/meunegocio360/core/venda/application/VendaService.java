package br.com.meunegocio360.core.venda.application;

import br.com.meunegocio360.core.auth.application.AuthService;
import br.com.meunegocio360.core.catalogo.api.ItemCatalogoResponse;
import br.com.meunegocio360.core.catalogo.application.ItemCatalogoService;
import br.com.meunegocio360.core.cliente.api.ClienteResponse;
import br.com.meunegocio360.core.cliente.application.ClienteService;
import br.com.meunegocio360.core.cliente.domain.SituacaoCliente;
import br.com.meunegocio360.core.empresa.api.EmpresaResponse;
import br.com.meunegocio360.core.empresa.application.EmpresaAtiva;
import br.com.meunegocio360.core.empresa.application.EmpresaService;
import br.com.meunegocio360.core.shared.error.ErroDeNegocio;
import br.com.meunegocio360.core.shared.error.ProblemResponse;
import br.com.meunegocio360.core.venda.api.AtualizarVendaRequest;
import br.com.meunegocio360.core.venda.api.CancelarVendaRequest;
import br.com.meunegocio360.core.venda.api.ConfirmarVendaRequest;
import br.com.meunegocio360.core.venda.api.CriarVendaRequest;
import br.com.meunegocio360.core.venda.api.FiltroStatusVenda;
import br.com.meunegocio360.core.venda.api.ItemVendaRequest;
import br.com.meunegocio360.core.venda.api.ItemVendaResponse;
import br.com.meunegocio360.core.venda.api.PaginaVendasResponse;
import br.com.meunegocio360.core.venda.api.VendaResponse;
import br.com.meunegocio360.core.venda.domain.ContaReceberDaVenda;
import br.com.meunegocio360.core.venda.domain.ItemVenda;
import br.com.meunegocio360.core.venda.domain.PaginaVendas;
import br.com.meunegocio360.core.venda.domain.ParcelaDaVenda;
import br.com.meunegocio360.core.venda.domain.RegistroAuditoria;
import br.com.meunegocio360.core.venda.domain.RegistroAuditoriaRepositorio;
import br.com.meunegocio360.core.venda.domain.StatusVenda;
import br.com.meunegocio360.core.venda.domain.Venda;
import br.com.meunegocio360.core.venda.domain.VendaRepositorio;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VendaService {

  private static final BigDecimal TOTAL_MAXIMO = new BigDecimal("9999999999.99");
  private static final UUID ID_NULO = new UUID(0, 0);

  private final VendaRepositorio vendaRepositorio;
  private final RegistroAuditoriaRepositorio auditoriaRepositorio;
  private final EmpresaAtiva empresaAtiva;
  private final EmpresaService empresaService;
  private final ClienteService clienteService;
  private final ItemCatalogoService itemCatalogoService;
  private final AuthService authService;
  private final List<ContaReceberDaVenda> contasReceber;
  private final Clock clock;

  public VendaService(
      VendaRepositorio vendaRepositorio,
      RegistroAuditoriaRepositorio auditoriaRepositorio,
      EmpresaAtiva empresaAtiva,
      EmpresaService empresaService,
      ClienteService clienteService,
      ItemCatalogoService itemCatalogoService,
      AuthService authService,
      List<ContaReceberDaVenda> contasReceber,
      Clock clock) {
    this.vendaRepositorio = vendaRepositorio;
    this.auditoriaRepositorio = auditoriaRepositorio;
    this.empresaAtiva = empresaAtiva;
    this.empresaService = empresaService;
    this.clienteService = clienteService;
    this.itemCatalogoService = itemCatalogoService;
    this.authService = authService;
    this.contasReceber = contasReceber;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public PaginaVendasResponse listar(
      String q,
      FiltroStatusVenda status,
      UUID clienteId,
      LocalDate de,
      LocalDate ate,
      int page,
      int size,
      String sort) {
    validarPaginacao(page, size);
    if (de != null && ate != null && de.isAfter(ate)) {
      throw validacao("de deve ser anterior ou igual a ate.");
    }
    Ordenacao ordenacao = ordenar(sort);
    String busca = q == null || q.isBlank() ? null : q.trim();
    Integer numero = numeroBusca(busca);
    Collection<UUID> clienteIds = busca == null ? List.of(ID_NULO) : buscarClientes(busca);

    PaginaVendas resultado =
        vendaRepositorio.listar(
            empresaAtiva.obterId(),
            status == FiltroStatusVenda.TODAS ? null : StatusVenda.valueOf(status.name()),
            clienteId,
            clienteIds,
            busca != null,
            numero,
            de,
            ate,
            page,
            size,
            ordenacao.campo(),
            ordenacao.descendente());
    List<VendaResponse> content =
        resultado.content().stream().map(venda -> resposta(venda, venda.getEmpresaId())).toList();
    return new PaginaVendasResponse(
        content,
        resultado.page(),
        resultado.size(),
        resultado.totalElements(),
        resultado.totalPages());
  }

  @Transactional
  public VendaResponse criar(CriarVendaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    EmpresaResponse empresa = empresaService.consultarAtiva();
    ClienteResponse cliente = clienteAtivo(request.clienteId());
    LocalDate dataVenda =
        request.dataVenda() == null
            ? LocalDate.now(clock.withZone(ZoneId.of(empresa.fusoHorario())))
            : request.dataVenda();
    Venda venda =
        new Venda(empresaId, cliente.id(), dataVenda, request.observacao(), clock.instant());
    List<ItemVenda> itens = construirItens(empresaId, request.itens(), clock.instant());
    venda.atualizar(cliente.id(), dataVenda, request.observacao(), itens, clock.instant());
    return resposta(vendaRepositorio.salvar(venda), empresaId);
  }

  @Transactional(readOnly = true)
  public VendaResponse consultar(UUID id) {
    UUID empresaId = empresaAtiva.obterId();
    return resposta(buscar(id, empresaId), empresaId);
  }

  @Transactional
  public VendaResponse atualizar(UUID id, AtualizarVendaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    Venda venda = buscar(id, empresaId);
    exigirStatus(venda, StatusVenda.RASCUNHO);
    validarVersao(venda, request.versao());
    ClienteResponse cliente = clienteAtivo(request.clienteId());
    List<ItemVenda> itens = construirItens(empresaId, request.itens(), clock.instant());
    LocalDate dataVenda =
        request.dataVenda() == null
            ? LocalDate.now(
                clock.withZone(ZoneId.of(empresaService.consultarAtiva().fusoHorario())))
            : request.dataVenda();
    venda.atualizar(cliente.id(), dataVenda, request.observacao(), itens, clock.instant());
    return salvar(venda, empresaId);
  }

  @Transactional
  public void excluir(UUID id) {
    UUID empresaId = empresaAtiva.obterId();
    Venda venda = buscar(id, empresaId);
    exigirStatus(venda, StatusVenda.RASCUNHO);
    vendaRepositorio.excluir(venda);
  }

  @Transactional
  public VendaResponse confirmar(UUID id, ConfirmarVendaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    Venda venda = buscar(id, empresaId);
    exigirStatus(venda, StatusVenda.RASCUNHO);
    validarVersao(venda, request.versao());
    if (venda.getItens().isEmpty()) {
      throw new ErroDeNegocio(
          422,
          "SALE_WITHOUT_ITEMS",
          "Venda sem itens",
          "Inclua ao menos um item antes de confirmar.");
    }
    if (venda.getTotal().signum() <= 0) {
      throw new ErroDeNegocio(
          422, "SALE_TOTAL_ZERO", "Total da venda zerado", "O total deve ser maior que zero.");
    }
    clienteAtivo(venda.getClienteId());
    validarItensAtivos(venda.getItens());

    int parcelas = request.parcelas() == null ? 1 : request.parcelas();
    LocalDate primeiroVencimento =
        request.primeiroVencimento() == null ? venda.getDataVenda() : request.primeiroVencimento();
    if (primeiroVencimento.isBefore(venda.getDataVenda())) {
      throw validacao("primeiroVencimento não pode ser anterior à dataVenda.");
    }

    AuthService.UsuarioResumo usuario = usuarioAtual();
    int numero = vendaRepositorio.incrementarNumero(empresaId);
    venda.confirmar(numero, usuario.id(), clock.instant());
    persistir(venda);
    auditoriaRepositorio.salvar(
        new RegistroAuditoria(
            empresaId, venda.getId(), "VENDA_CONFIRMADA", usuario.id(), clock.instant(), null));

    if (!contasReceber.isEmpty()) {
      List<ParcelaDaVenda> parcelasDaVenda =
          calcularParcelas(venda.getTotal(), parcelas, primeiroVencimento);
      List<ContaReceberDaVenda.ResumoContaReceber> geradas = new ArrayList<>();
      for (ContaReceberDaVenda porta : contasReceber) {
        geradas.addAll(porta.gerar(empresaId, venda.getId(), parcelasDaVenda));
      }
      if (geradas.isEmpty()) {
        throw new ErroDeNegocio(
            422,
            "RECEIVABLE_GENERATION_FAILED",
            "Contas a receber não geradas",
            "A confirmação foi desfeita porque nenhuma conta a receber foi criada.");
      }
    }
    return resposta(venda, empresaId);
  }

  @Transactional
  public VendaResponse cancelar(UUID id, CancelarVendaRequest request) {
    UUID empresaId = empresaAtiva.obterId();
    Venda venda = buscar(id, empresaId);
    exigirStatus(venda, StatusVenda.CONFIRMADA);
    validarVersao(venda, request.versao());

    AuthService.UsuarioResumo usuario = usuarioAtual();
    venda.cancelar(usuario.id(), request.motivo(), clock.instant());
    persistir(venda);
    auditoriaRepositorio.salvar(
        new RegistroAuditoria(
            empresaId,
            venda.getId(),
            "VENDA_CANCELADA",
            usuario.id(),
            clock.instant(),
            request.motivo()));
    contasReceber.forEach(porta -> porta.cancelarAbertas(empresaId, venda.getId(), usuario.id()));
    return resposta(venda, empresaId);
  }

  private VendaResponse salvar(Venda venda, UUID empresaId) {
    return resposta(persistir(venda), empresaId);
  }

  private Venda persistir(Venda venda) {
    try {
      return vendaRepositorio.salvar(venda);
    } catch (ObjectOptimisticLockingFailureException conflito) {
      throw versaoDesatualizada();
    }
  }

  private Venda buscar(UUID id, UUID empresaId) {
    return vendaRepositorio
        .buscarPorIdEEmpresa(id, empresaId)
        .orElseThrow(
            () ->
                new ErroDeNegocio(
                    404,
                    "SALE_NOT_FOUND",
                    "Venda não encontrada",
                    "A venda não existe na empresa ativa."));
  }

  private ClienteResponse clienteAtivo(UUID clienteId) {
    ClienteResponse cliente;
    try {
      cliente = clienteService.consultar(clienteId);
    } catch (ErroDeNegocio erro) {
      if (!"CUSTOMER_NOT_FOUND".equals(erro.getCode())) {
        throw erro;
      }
      throw clienteInvalido();
    }
    if (!cliente.ativo()) {
      throw clienteInvalido();
    }
    return cliente;
  }

  private List<ItemVenda> construirItens(
      UUID empresaId, List<ItemVendaRequest> requests, java.time.Instant agora) {
    List<ItemVenda> itens = new ArrayList<>();
    for (int indice = 0; indice < requests.size(); indice++) {
      ItemVendaRequest request = requests.get(indice);
      ItemCatalogoResponse catalogo = itemAtivo(request.itemCatalogoId(), indice);
      BigDecimal quantidade =
          new BigDecimal(request.quantidade()).setScale(3, RoundingMode.UNNECESSARY);
      if (quantidade.signum() <= 0) {
        throw new ErroDeNegocio(
            400,
            "VALIDATION_ERROR",
            "Dados inválidos",
            "A quantidade deve ser maior que zero.",
            List.of(
                new ProblemResponse.FieldValidationError(
                    "itens[" + indice + "].quantidade", "deve ser maior que zero")));
      }
      BigDecimal preco =
          request.precoUnitario() == null
              ? new BigDecimal(catalogo.preco())
              : new BigDecimal(request.precoUnitario());
      preco = preco.setScale(2, RoundingMode.UNNECESSARY);
      BigDecimal totalItem = quantidade.multiply(preco).setScale(2, RoundingMode.HALF_UP);
      if (totalItem.compareTo(TOTAL_MAXIMO) > 0) {
        throw totalExcedido();
      }
      itens.add(
          new ItemVenda(
              empresaId,
              catalogo.id(),
              (short) indice,
              catalogo.codigo(),
              catalogo.nome(),
              catalogo.tipo().name(),
              catalogo.unidade(),
              quantidade,
              preco,
              totalItem,
              agora));
    }
    BigDecimal total =
        itens.stream()
            .map(ItemVenda::getTotal)
            .reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
    if (total.compareTo(TOTAL_MAXIMO) > 0) {
      throw totalExcedido();
    }
    return itens;
  }

  private ItemCatalogoResponse itemAtivo(UUID itemId, int indice) {
    ItemCatalogoResponse item;
    try {
      item = itemCatalogoService.consultar(itemId);
    } catch (ErroDeNegocio erro) {
      if (!"ITEM_NOT_FOUND".equals(erro.getCode())) {
        throw erro;
      }
      throw itemInvalido(indice);
    }
    if (!item.ativo()) {
      throw itemInvalido(indice);
    }
    return item;
  }

  private void validarItensAtivos(List<ItemVenda> itens) {
    for (int indice = 0; indice < itens.size(); indice++) {
      itemAtivo(itens.get(indice).getItemCatalogoId(), indice);
    }
  }

  private VendaResponse resposta(Venda venda, UUID empresaId) {
    ClienteResponse cliente = clienteService.consultar(venda.getClienteId());
    List<ItemVendaResponse> itens =
        venda.getItens().stream()
            .map(
                item ->
                    new ItemVendaResponse(
                        item.getId(),
                        item.getItemCatalogoId(),
                        item.getCodigo(),
                        item.getNome(),
                        item.getTipo(),
                        item.getUnidade(),
                        item.getQuantidade().setScale(3, RoundingMode.UNNECESSARY).toPlainString(),
                        item.getPrecoUnitario()
                            .setScale(2, RoundingMode.UNNECESSARY)
                            .toPlainString(),
                        item.getTotal().setScale(2, RoundingMode.UNNECESSARY).toPlainString()))
            .toList();
    VendaResponse.UsuarioVendaResponse confirmadaPor = resumirUsuario(venda.getConfirmadaPor());
    VendaResponse.UsuarioVendaResponse canceladaPor = resumirUsuario(venda.getCanceladaPor());
    List<VendaResponse.HistoricoVendaResponse> historico =
        auditoriaRepositorio.listarPorVenda(empresaId, venda.getId()).stream()
            .map(
                registro ->
                    new VendaResponse.HistoricoVendaResponse(
                        registro.getAcao(),
                        authService.buscarUsuario(registro.getUsuarioId()).nome(),
                        registro.getOcorridoEm(),
                        registro.getDetalhe()))
            .toList();
    List<VendaResponse.ContaReceberResponse> resumoContas =
        contasReceber.stream()
            .flatMap(porta -> porta.resumir(empresaId, venda.getId()).stream())
            .map(
                conta ->
                    new VendaResponse.ContaReceberResponse(
                        conta.id(),
                        conta.parcela(),
                        conta.totalParcelas(),
                        conta.valor().setScale(2, RoundingMode.UNNECESSARY).toPlainString(),
                        conta.vencimento()))
            .toList();
    return new VendaResponse(
        venda.getId(),
        venda.getNumero(),
        venda.getStatus(),
        new VendaResponse.ClienteVendaResponse(cliente.id(), cliente.nome(), cliente.documento()),
        venda.getDataVenda(),
        venda.getObservacao(),
        itens,
        venda.getTotal().setScale(2, RoundingMode.UNNECESSARY).toPlainString(),
        venda.getConfirmadaEm(),
        confirmadaPor,
        venda.getCanceladaEm(),
        canceladaPor,
        venda.getMotivoCancelamento(),
        resumoContas,
        historico,
        venda.getCriadoEm(),
        venda.getAtualizadoEm(),
        venda.getVersao());
  }

  private VendaResponse.UsuarioVendaResponse resumirUsuario(UUID usuarioId) {
    if (usuarioId == null) {
      return null;
    }
    AuthService.UsuarioResumo usuario = authService.buscarUsuario(usuarioId);
    return new VendaResponse.UsuarioVendaResponse(usuario.id(), usuario.nome());
  }

  private AuthService.UsuarioResumo usuarioAtual() {
    Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
    return authService.buscarUsuario(UUID.fromString(autenticacao.getName()));
  }

  private Collection<UUID> buscarClientes(String busca) {
    List<UUID> ids = new ArrayList<>();
    int pagina = 0;
    br.com.meunegocio360.core.cliente.api.PaginaResponse<ClienteResponse> resultado;
    do {
      resultado = clienteService.listar(busca, SituacaoCliente.TODOS, pagina, 100, "nome");
      resultado.content().stream().map(ClienteResponse::id).forEach(ids::add);
      pagina++;
    } while (pagina < resultado.totalPages());
    return ids.isEmpty() ? List.of(ID_NULO) : ids;
  }

  private static Integer numeroBusca(String busca) {
    if (busca == null || !busca.matches("\\d+")) {
      return null;
    }
    try {
      return Integer.valueOf(busca);
    } catch (NumberFormatException excecao) {
      return null;
    }
  }

  private static List<ParcelaDaVenda> calcularParcelas(
      BigDecimal total, int quantidade, LocalDate primeiroVencimento) {
    BigDecimal valorBase = total.divide(BigDecimal.valueOf(quantidade), 2, RoundingMode.DOWN);
    List<ParcelaDaVenda> parcelas = new ArrayList<>();
    LocalDate vencimento = primeiroVencimento;
    for (int indice = 0; indice < quantidade; indice++) {
      BigDecimal valor =
          indice == quantidade - 1
              ? total.subtract(valorBase.multiply(BigDecimal.valueOf(quantidade - 1L)))
              : valorBase;
      parcelas.add(new ParcelaDaVenda(indice + 1, quantidade, valor, vencimento));
      vencimento = vencimento.plusMonths(1);
    }
    return List.copyOf(parcelas);
  }

  private static Ordenacao ordenar(String sort) {
    String valor = sort == null || sort.isBlank() ? "dataVenda,desc" : sort.trim();
    String[] partes = valor.split(",", -1);
    List<String> campos = List.of("dataVenda", "numero", "total", "criadoEm");
    if (partes.length > 2 || !campos.contains(partes[0])) {
      throw validacao("sort deve usar dataVenda, numero, total ou criadoEm.");
    }
    String direcao = partes.length == 1 ? "asc" : partes[1].toLowerCase(Locale.ROOT);
    if (!"asc".equals(direcao) && !"desc".equals(direcao)) {
      throw validacao("sort deve terminar em asc ou desc.");
    }
    return new Ordenacao(partes[0], "desc".equals(direcao));
  }

  private static void validarPaginacao(int page, int size) {
    if (page < 0 || size < 1 || size > 100) {
      throw validacao("page deve ser maior ou igual a 0 e size deve estar entre 1 e 100.");
    }
  }

  private static void validarVersao(Venda venda, long versaoRecebida) {
    if (venda.getVersao() != versaoRecebida) {
      throw versaoDesatualizada();
    }
  }

  private static void exigirStatus(Venda venda, StatusVenda status) {
    if (venda.getStatus() != status) {
      throw new ErroDeNegocio(
          422,
          "SALE_INVALID_STATUS",
          "Status de venda inválido",
          "A operação não é permitida para o status atual da venda.");
    }
  }

  private static ErroDeNegocio itemInvalido(int indice) {
    return new ErroDeNegocio(
        422,
        "ITEM_INVALID",
        "Item inválido",
        "O item de catálogo da linha " + indice + " não existe ou está inativo na empresa.",
        List.of(
            new ProblemResponse.FieldValidationError(
                "itens[" + indice + "].itemCatalogoId", "deve ser um item ativo da empresa")));
  }

  private static ErroDeNegocio clienteInvalido() {
    return new ErroDeNegocio(
        422,
        "CUSTOMER_INVALID",
        "Cliente inválido",
        "O cliente não existe ou está inativo na empresa.");
  }

  private static ErroDeNegocio totalExcedido() {
    return new ErroDeNegocio(
        422,
        "SALE_TOTAL_LIMIT_EXCEEDED",
        "Total acima do limite",
        "O total da venda e de cada item deve ser no máximo 9999999999.99.");
  }

  private static ErroDeNegocio versaoDesatualizada() {
    return new ErroDeNegocio(
        409,
        "VERSION_CONFLICT",
        "Conflito de versão",
        "A venda foi alterada por outra operação. Consulte os dados atuais e tente novamente.");
  }

  private static ErroDeNegocio validacao(String detalhe) {
    return new ErroDeNegocio(400, "VALIDATION_ERROR", "Dados inválidos", detalhe);
  }

  private record Ordenacao(String campo, boolean descendente) {}
}
