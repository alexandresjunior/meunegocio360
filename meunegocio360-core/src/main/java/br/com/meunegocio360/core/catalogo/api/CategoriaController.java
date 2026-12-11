package br.com.meunegocio360.core.catalogo.api;

import br.com.meunegocio360.core.catalogo.application.CategoriaService;
import br.com.meunegocio360.core.catalogo.domain.SituacaoCatalogo;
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
@RequestMapping("/api/v1/categorias")
@Tag(name = "Categorias", description = "Gestão das categorias do catálogo da empresa ativa.")
@SecurityRequirement(name = "bearerAuth")
public class CategoriaController {

  private final CategoriaService categoriaService;

  public CategoriaController(CategoriaService categoriaService) {
    this.categoriaService = categoriaService;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Listar categorias paginadas, com busca e filtro por situação.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Página de categorias."),
    @ApiResponse(
        responseCode = "403",
        description = "Perfil sem permissão.",
        content =
            @io.swagger.v3.oas.annotations.media.Content(
                schema =
                    @io.swagger.v3.oas.annotations.media.Schema(
                        implementation = ProblemResponse.class))),
    @ApiResponse(responseCode = "422", description = "Não há empresa ativa.")
  })
  public PaginaCategoriasResponse listar(
      @Parameter(description = "Busca por nome, ignorando caixa e acentos.")
          @RequestParam(required = false)
          String q,
      @Parameter(description = "Situação a listar; o padrão é ATIVO.")
          @RequestParam(defaultValue = "ATIVO")
          SituacaoCatalogo situacao,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "nome") String sort) {
    return categoriaService.listar(q, situacao, page, size, sort);
  }

  @PostMapping
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Cadastrar categoria.")
  @ApiResponses({
    @ApiResponse(responseCode = "201", description = "Categoria criada."),
    @ApiResponse(responseCode = "400", description = "Dados inválidos."),
    @ApiResponse(responseCode = "409", description = "Nome de categoria duplicado."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "422", description = "Não há empresa ativa.")
  })
  public ResponseEntity<CategoriaResponse> cadastrar(@Valid @RequestBody CategoriaRequest request) {
    CategoriaResponse categoria = categoriaService.cadastrar(request);
    URI location =
        ServletUriComponentsBuilder.fromCurrentRequestUri()
            .path("/{id}")
            .buildAndExpand(categoria.id())
            .toUri();
    return ResponseEntity.created(location).body(categoria);
  }

  @PutMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Renomear categoria com controle de versão.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Categoria atualizada."),
    @ApiResponse(responseCode = "400", description = "Dados inválidos."),
    @ApiResponse(responseCode = "404", description = "Categoria não encontrada."),
    @ApiResponse(responseCode = "409", description = "Nome duplicado ou versão desatualizada."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão.")
  })
  public CategoriaResponse atualizar(
      @PathVariable UUID id, @Valid @RequestBody AtualizarCategoriaRequest request) {
    return categoriaService.atualizar(id, request);
  }

  @PatchMapping("/{id}/situacao")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Inativar ou reativar categoria.")
  @ApiResponses({
    @ApiResponse(responseCode = "200", description = "Situação atualizada."),
    @ApiResponse(responseCode = "404", description = "Categoria não encontrada."),
    @ApiResponse(responseCode = "409", description = "Versão desatualizada."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão.")
  })
  public CategoriaResponse alterarSituacao(
      @PathVariable UUID id, @Valid @RequestBody AlterarSituacaoCategoriaRequest request) {
    return categoriaService.alterarSituacao(id, request);
  }

  @DeleteMapping("/{id}")
  @PreAuthorize("hasAnyRole('ADMIN', 'OPERADOR_COMERCIAL')")
  @Operation(summary = "Excluir categoria sem itens vinculados.")
  @ApiResponses({
    @ApiResponse(responseCode = "204", description = "Categoria excluída."),
    @ApiResponse(responseCode = "403", description = "Perfil sem permissão."),
    @ApiResponse(responseCode = "404", description = "Categoria não encontrada."),
    @ApiResponse(responseCode = "422", description = "Categoria possui itens vinculados.")
  })
  public ResponseEntity<Void> excluir(@PathVariable UUID id) {
    categoriaService.excluir(id);
    return ResponseEntity.noContent().build();
  }
}
