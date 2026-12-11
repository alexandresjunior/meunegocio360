package br.com.meunegocio360.core.catalogo.api;

import br.com.meunegocio360.core.catalogo.application.ItemCatalogoService;
import br.com.meunegocio360.core.catalogo.domain.SituacaoCatalogo;
import br.com.meunegocio360.core.catalogo.domain.TipoItemCatalogo;
import br.com.meunegocio360.core.shared.error.ProblemResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/v1/itens-catalogo")
@Tag(name = "Catálogo", description = "Cadastro de produtos e serviços da empresa ativa.")
@SecurityRequirement(name = "bearerAuth")
public class ItemCatalogoController {

  private final ItemCatalogoService itemCatalogoService;

  public ItemCatalogoController(ItemCatalogoService itemCatalogoService) {
    this.itemCatalogoService = itemCatalogoService;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Listar itens paginados, com busca e filtros combináveis.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Página de itens do catálogo."),
    @ApiResponse(
        responseCode = "400",
        description = "Filtro ou paginação inválidos.",
        content =
            @io.swagger.v3.oas.annotations.media.Content(
                schema =
                    @io.swagger.v3.oas.annotations.media.Schema(
                        implementation = ProblemResponse.class))),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "422", description = "Não há empresa ativa.")
  })
  public PaginaItensCatalogoResponse listar(
      @Parameter(description = "Busca por nome ou código, ignorando caixa e acentos no nome.")
          @RequestParam(required = false)
          String q,
      @RequestParam(required = false) TipoItemCatalogo tipo,
      @RequestParam(required = false) UUID categoriaId,
      @RequestParam(defaultValue = "ATIVO") SituacaoCatalogo situacao,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @Parameter(description = "Campo permitido: nome, preco ou criadoEm.")
          @RequestParam(defaultValue = "nome")
          String sort) {
    return itemCatalogoService.listar(q, tipo, categoriaId, situacao, page, size, sort);
  }

  @PostMapping
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Cadastrar produto ou serviço.")
  @ApiResponses({
    @ApiResponse(responseCode = "201", description = "Item criado."),
    @ApiResponse(responseCode = "400", description = "Dados inválidos."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "409", description = "Código duplicado."),
    @ApiResponse(responseCode = "422", description = "Empresa ou categoria inválida.")
  })
  public ResponseEntity<ItemCatalogoResponse> cadastrar(
      @Valid @RequestBody ItemCatalogoRequest request) {
    ItemCatalogoResponse item = itemCatalogoService.cadastrar(request);
    URI location =
        ServletUriComponentsBuilder.fromCurrentRequestUri()
            .path("/{id}")
            .buildAndExpand(item.id())
            .toUri();
    return ResponseEntity.created(location).body(item);
  }

  @GetMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Consultar item do catálogo da empresa ativa.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Item encontrado."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Item não encontrado.")
  })
  public ItemCatalogoResponse consultar(@PathVariable UUID id) {
    return itemCatalogoService.consultar(id);
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Atualizar item com controle de versão; o tipo não pode mudar.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Item atualizado."),
    @ApiResponse(responseCode = "400", description = "Dados inválidos."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Item não encontrado."),
    @ApiResponse(responseCode = "409", description = "Código duplicado ou versão desatualizada."),
    @ApiResponse(responseCode = "422", description = "Tipo imutável ou categoria inválida.")
  })
  public ItemCatalogoResponse atualizar(
      @PathVariable UUID id, @Valid @RequestBody AtualizarItemCatalogoRequest request) {
    return itemCatalogoService.atualizar(id, request);
  }

  @PatchMapping("/{id}/situacao")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Inativar ou reativar item.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Situação atualizada."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Item não encontrado."),
    @ApiResponse(responseCode = "409", description = "Versão desatualizada.")
  })
  public ItemCatalogoResponse alterarSituacao(
      @PathVariable UUID id, @Valid @RequestBody AlterarSituacaoItemCatalogoRequest request) {
    return itemCatalogoService.alterarSituacao(id, request);
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Excluir item apenas quando não houver vínculos históricos.")
  @ApiResponses({
    @ApiResponse(responseCode = "204", description = "Item excluído."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Item não encontrado."),
    @ApiResponse(responseCode = "422", description = "Item possui histórico.")
  })
  public ResponseEntity<Void> excluir(@PathVariable UUID id) {
    itemCatalogoService.excluir(id);
    return ResponseEntity.noContent().build();
  }
}
