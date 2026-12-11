package br.com.meunegocio360.core.catalogo.infra.persistence;

import br.com.meunegocio360.core.catalogo.domain.ItemCatalogo;
import br.com.meunegocio360.core.catalogo.domain.TipoItemCatalogo;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataItemCatalogoRepository extends JpaRepository<ItemCatalogo, UUID> {

  @Query(
      value =
          "select i from ItemCatalogo i left join fetch i.categoria c "
              + "where i.empresaId = :empresaId "
              + "and (:ativo is null or i.ativo = :ativo) "
              + "and (:tipo is null or i.tipo = :tipo) "
              + "and (:categoriaId is null or c.id = :categoriaId) "
              + "and ((:buscaNome = '' and :buscaCodigo = '') "
              + "or i.nomeNormalizado like concat('%', :buscaNome, '%') "
              + "or i.codigoNormalizado like concat('%', :buscaCodigo, '%'))",
      countQuery =
          "select count(i) from ItemCatalogo i left join i.categoria c "
              + "where i.empresaId = :empresaId "
              + "and (:ativo is null or i.ativo = :ativo) "
              + "and (:tipo is null or i.tipo = :tipo) "
              + "and (:categoriaId is null or c.id = :categoriaId) "
              + "and ((:buscaNome = '' and :buscaCodigo = '') "
              + "or i.nomeNormalizado like concat('%', :buscaNome, '%') "
              + "or i.codigoNormalizado like concat('%', :buscaCodigo, '%'))")
  Page<ItemCatalogo> listar(
      @Param("empresaId") UUID empresaId,
      @Param("ativo") Boolean ativo,
      @Param("tipo") TipoItemCatalogo tipo,
      @Param("categoriaId") UUID categoriaId,
      @Param("buscaNome") String buscaNome,
      @Param("buscaCodigo") String buscaCodigo,
      Pageable pageable);

  Optional<ItemCatalogo> findByIdAndEmpresaId(UUID id, UUID empresaId);

  Optional<ItemCatalogo> findByCodigoAndEmpresaId(String codigo, UUID empresaId);

  Optional<ItemCatalogo> findByCodigoAndEmpresaIdAndIdNot(String codigo, UUID empresaId, UUID id);

  @Query(
      "select count(i) from ItemCatalogo i "
          + "where i.empresaId = :empresaId and i.categoria.id = :categoriaId")
  long contarPorCategoria(
      @Param("empresaId") UUID empresaId, @Param("categoriaId") UUID categoriaId);
}
