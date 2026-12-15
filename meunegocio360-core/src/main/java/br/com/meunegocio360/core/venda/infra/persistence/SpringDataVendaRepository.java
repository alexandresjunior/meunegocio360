package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.StatusVenda;
import br.com.meunegocio360.core.venda.domain.Venda;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataVendaRepository extends JpaRepository<Venda, UUID> {

  @Query(
      value =
          "select v from Venda v where v.empresaId = :empresaId "
              + "and (:status is null or v.status = :status) "
              + "and (:clienteId is null or v.clienteId = :clienteId) "
              + "and (:buscaAtiva = false or "
              + "(v.numero = :numero or v.clienteId in :clienteIds)) "
              + "and (:de is null or v.dataVenda >= :de) "
              + "and (:ate is null or v.dataVenda <= :ate)",
      countQuery =
          "select count(v) from Venda v where v.empresaId = :empresaId "
              + "and (:status is null or v.status = :status) "
              + "and (:clienteId is null or v.clienteId = :clienteId) "
              + "and (:buscaAtiva = false or "
              + "(v.numero = :numero or v.clienteId in :clienteIds)) "
              + "and (:de is null or v.dataVenda >= :de) "
              + "and (:ate is null or v.dataVenda <= :ate)")
  Page<Venda> listar(
      @Param("empresaId") UUID empresaId,
      @Param("status") StatusVenda status,
      @Param("clienteId") UUID clienteId,
      @Param("clienteIds") Collection<UUID> clienteIds,
      @Param("buscaAtiva") boolean buscaAtiva,
      @Param("numero") Integer numero,
      @Param("de") LocalDate de,
      @Param("ate") LocalDate ate,
      Pageable pageable);

  Optional<Venda> findByIdAndEmpresaId(UUID id, UUID empresaId);

  @Query("select (count(v) > 0) from Venda v where v.clienteId = :clienteId")
  boolean existeVinculoCliente(@Param("clienteId") UUID clienteId);

  @Query("select (count(i) > 0) from ItemVenda i " + "where i.itemCatalogoId = :itemCatalogoId")
  boolean existeVinculoItem(@Param("itemCatalogoId") UUID itemCatalogoId);
}
