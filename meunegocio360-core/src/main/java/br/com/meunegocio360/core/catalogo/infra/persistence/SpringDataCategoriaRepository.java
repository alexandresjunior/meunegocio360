package br.com.meunegocio360.core.catalogo.infra.persistence;

import br.com.meunegocio360.core.catalogo.domain.Categoria;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataCategoriaRepository extends JpaRepository<Categoria, UUID> {

  @Query(
      value =
          "select c from Categoria c where c.empresaId = :empresaId "
              + "and (:ativo is null or c.ativo = :ativo) "
              + "and (:busca = '' or c.nomeNormalizado like concat('%', :busca, '%'))",
      countQuery =
          "select count(c) from Categoria c where c.empresaId = :empresaId "
              + "and (:ativo is null or c.ativo = :ativo) "
              + "and (:busca = '' or c.nomeNormalizado like concat('%', :busca, '%'))")
  Page<Categoria> listar(
      @Param("empresaId") UUID empresaId,
      @Param("ativo") Boolean ativo,
      @Param("busca") String busca,
      Pageable pageable);

  Optional<Categoria> findByIdAndEmpresaId(UUID id, UUID empresaId);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select c from Categoria c where c.id = :id and c.empresaId = :empresaId")
  Optional<Categoria> bloquearPorIdEEmpresa(
      @Param("id") UUID id, @Param("empresaId") UUID empresaId);

  Optional<Categoria> findByNomeNormalizadoAndEmpresaId(String nomeNormalizado, UUID empresaId);

  Optional<Categoria> findByNomeNormalizadoAndEmpresaIdAndIdNot(
      String nomeNormalizado, UUID empresaId, UUID id);
}
