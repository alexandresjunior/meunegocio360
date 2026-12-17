package br.com.meunegocio360.core.venda.api;

import br.com.meunegocio360.core.shared.error.ProblemResponse;
import br.com.meunegocio360.core.venda.application.VendaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/v1/vendas")
@Tag(name = "Vendas", description = "Registro e consulta de vendas da empresa ativa.")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
public class VendaController {

  private final VendaService vendaService;

  public VendaController(VendaService vendaService) {
    this.vendaService = vendaService;
  }

  @GetMapping
  @Operation(summary = "Listar vendas paginadas, com filtros combináveis.")
  @ApiResponses({
    @ApiResponse(
        responseCode = "200",
        description = "Página de vendas.",
        content = @Content(schema = @Schema(implementation = PaginaVendasResponse.class))),
    @ApiResponse(
        responseCode = "400",
        description = "Filtro, intervalo ou paginação inválidos.",
        content =
            @Content(
                mediaType = "application/problem+json",
                schema = @Schema(implementation = ProblemResponse.class))),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "422", description = "Não há empresa ativa.")
  })
  public PaginaVendasResponse listar(
      @Parameter(description = "Número exato ou nome do cliente, sem distinção de caixa e acentos.")
          @RequestParam(required = false)
          String q,
      @RequestParam(defaultValue = "TODAS") FiltroStatusVenda status,
      @RequestParam(required = false) UUID clienteId,
      @RequestParam(required = false) LocalDate de,
      @RequestParam(required = false) LocalDate ate,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @Parameter(description = "Campo permitido e direção: dataVenda, numero, total ou criadoEm.")
          @RequestParam(defaultValue = "dataVenda,desc")
          String sort) {
    return vendaService.listar(q, status, clienteId, de, ate, page, size, sort);
  }

  @PostMapping
  @Operation(summary = "Criar um rascunho de venda.")
  @ApiResponses({
    @ApiResponse(
        responseCode = "201",
        description = "Rascunho criado.",
        headers = @Header(name = "Location", description = "URI da venda criada."),
        content =
            @Content(
                schema = @Schema(implementation = VendaResponse.class),
                examples =
                    @ExampleObject(
                        name = "Rascunho calculado",
                        value =
                            "{\"id\":\"0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30\",\"numero\":null,\"status\":\"RASCUNHO\",\"dataVenda\":\"2026-12-10\",\"itens\":[{\"itemCatalogoId\":\"9d3e7c10-5c2a-4a8e-8d1b-3a9f6e2b7c44\",\"quantidade\":\"2.500\",\"precoUnitario\":\"89.90\",\"total\":\"224.75\"}],\"total\":\"224.75\",\"contasReceber\":[],\"historico\":[],\"versao\":0}"))),
    @ApiResponse(
        responseCode = "400",
        description = "Dados inválidos.",
        content =
            @Content(
                mediaType = "application/problem+json",
                schema = @Schema(implementation = ProblemResponse.class))),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(
        responseCode = "422",
        description = "Empresa, cliente, item ou total inválido.",
        content =
            @Content(
                mediaType = "application/problem+json",
                schema = @Schema(implementation = ProblemResponse.class),
                examples = {
                  @ExampleObject(value = "{\"code\":\"CUSTOMER_INVALID\",\"status\":422}"),
                  @ExampleObject(value = "{\"code\":\"ITEM_INVALID\",\"status\":422}")
                }))
  })
  public ResponseEntity<VendaResponse> criar(@Valid @RequestBody CriarVendaRequest request) {
    VendaResponse venda = vendaService.criar(request);
    URI location =
        ServletUriComponentsBuilder.fromCurrentRequestUri()
            .path("/{id}")
            .buildAndExpand(venda.id())
            .toUri();
    return ResponseEntity.created(location).body(venda);
  }

  @GetMapping("/{id}")
  @Operation(summary = "Consultar venda, itens e histórico de auditoria.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Venda encontrada."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(
        responseCode = "404",
        description = "Venda inexistente.",
        content =
            @Content(
                mediaType = "application/problem+json",
                schema = @Schema(implementation = ProblemResponse.class),
                examples = @ExampleObject(value = "{\"code\":\"SALE_NOT_FOUND\",\"status\":404}")))
  })
  public VendaResponse consultar(@PathVariable UUID id) {
    return vendaService.consultar(id);
  }

  @PutMapping("/{id}")
  @Operation(summary = "Atualizar integralmente um rascunho com controle de versão.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Rascunho atualizado."),
    @ApiResponse(responseCode = "400", description = "Dados inválidos."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Venda inexistente."),
    @ApiResponse(responseCode = "409", description = "Versão desatualizada."),
    @ApiResponse(
        responseCode = "422",
        description = "Cliente ou item inválido, status incompatível.")
  })
  public VendaResponse atualizar(
      @PathVariable UUID id, @Valid @RequestBody AtualizarVendaRequest request) {
    return vendaService.atualizar(id, request);
  }

  @DeleteMapping("/{id}")
  @Operation(summary = "Excluir somente um rascunho de venda.")
  @ApiResponses({
    @ApiResponse(responseCode = "204", description = "Rascunho excluído."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Venda inexistente."),
    @ApiResponse(responseCode = "422", description = "Venda não está em rascunho.")
  })
  public ResponseEntity<Void> excluir(@PathVariable UUID id) {
    vendaService.excluir(id);
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/{id}/confirmacao")
  @Operation(summary = "Confirmar venda, atribuir número e solicitar geração de contas a receber.")
  @ApiResponses({
    @ApiResponse(
        responseCode = "200",
        description = "Venda confirmada.",
        content =
            @Content(
                schema = @Schema(implementation = VendaResponse.class),
                examples =
                    @ExampleObject(
                        name = "Confirmação",
                        value =
                            "{\"status\":\"CONFIRMADA\",\"numero\":128,\"confirmadaEm\":\"2026-12-10T14:30:00Z\",\"total\":\"224.75\",\"contasReceber\":[],\"historico\":[{\"acao\":\"VENDA_CONFIRMADA\",\"usuario\":\"Carlos Operador\",\"ocorridoEm\":\"2026-12-10T14:30:00Z\"}]}"))),
    @ApiResponse(responseCode = "400", description = "Parcelamento ou vencimento inválido."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Venda inexistente."),
    @ApiResponse(responseCode = "409", description = "Versão desatualizada."),
    @ApiResponse(
        responseCode = "422",
        description = "Venda não confirmável.",
        content =
            @Content(
                mediaType = "application/problem+json",
                schema = @Schema(implementation = ProblemResponse.class),
                examples = {
                  @ExampleObject(value = "{\"code\":\"SALE_WITHOUT_ITEMS\",\"status\":422}"),
                  @ExampleObject(value = "{\"code\":\"SALE_TOTAL_ZERO\",\"status\":422}")
                }))
  })
  public VendaResponse confirmar(
      @PathVariable UUID id, @Valid @RequestBody ConfirmarVendaRequest request) {
    return vendaService.confirmar(id, request);
  }

  @PostMapping("/{id}/cancelamento")
  @Operation(summary = "Cancelar venda confirmada sem apagar seu histórico.")
  @ApiResponses({
    @ApiResponse(
        responseCode = "200",
        description = "Venda cancelada.",
        content =
            @Content(
                schema = @Schema(implementation = VendaResponse.class),
                examples =
                    @ExampleObject(
                        name = "Cancelamento",
                        value =
                            "{\"status\":\"CANCELADA\",\"motivoCancelamento\":\"Cliente desistiu da compra\",\"historico\":[{\"acao\":\"VENDA_CONFIRMADA\",\"usuario\":\"Carlos Operador\",\"ocorridoEm\":\"2026-12-10T14:30:00Z\"},{\"acao\":\"VENDA_CANCELADA\",\"usuario\":\"Carlos Operador\",\"ocorridoEm\":\"2026-12-10T15:00:00Z\",\"detalhe\":\"Cliente desistiu da compra\"}]}"))),
    @ApiResponse(responseCode = "400", description = "Motivo ou versão inválidos."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Venda inexistente."),
    @ApiResponse(responseCode = "409", description = "Versão desatualizada."),
    @ApiResponse(
        responseCode = "422",
        description = "Status incompatível ou conta paga.",
        content =
            @Content(
                mediaType = "application/problem+json",
                schema = @Schema(implementation = ProblemResponse.class),
                examples =
                    @ExampleObject(
                        value = "{\"code\":\"SALE_HAS_PAID_RECEIVABLES\",\"status\":422}")))
  })
  public VendaResponse cancelar(
      @PathVariable UUID id, @Valid @RequestBody CancelarVendaRequest request) {
    return vendaService.cancelar(id, request);
  }
}
