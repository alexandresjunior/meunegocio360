package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.PaginaVendas;
import br.com.meunegocio360.core.venda.domain.StatusVenda;
import br.com.meunegocio360.core.venda.domain.Venda;
import br.com.meunegocio360.core.venda.domain.VendaRepositorio;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

@Repository
public class VendaRepositorioJpa implements VendaRepositorio {

  private final SpringDataVendaRepository repository;
  private final EntityManager entityManager;

  public VendaRepositorioJpa(SpringDataVendaRepository repository, EntityManager entityManager) {
    this.repository = repository;
    this.entityManager = entityManager;
  }

  @Override
  public PaginaVendas listar(
      UUID empresaId,
      StatusVenda status,
      UUID clienteId,
      Collection<UUID> clienteIds,
      boolean buscaAtiva,
      Integer numero,
      LocalDate de,
      LocalDate ate,
      int page,
      int size,
      String sort,
      boolean descending) {
    Page<Venda> resultado =
        repository.listar(
            empresaId,
            status,
            clienteId,
            clienteIds,
            buscaAtiva,
            numero,
            de,
            ate,
            PageRequest.of(
                page, size, Sort.by(descending ? Sort.Direction.DESC : Sort.Direction.ASC, sort)));
    return new PaginaVendas(
        resultado.getContent(),
        resultado.getNumber(),
        resultado.getSize(),
        resultado.getTotalElements(),
        resultado.getTotalPages());
  }

  @Override
  public Optional<Venda> buscarPorIdEEmpresa(UUID id, UUID empresaId) {
    return repository.findByIdAndEmpresaId(id, empresaId);
  }

  @Override
  public Venda salvar(Venda venda) {
    return repository.saveAndFlush(venda);
  }

  @Override
  public void excluir(Venda venda) {
    repository.delete(venda);
  }

  @Override
  public boolean existeVinculoCliente(UUID clienteId) {
    return repository.existeVinculoCliente(clienteId);
  }

  @Override
  public boolean existeVinculoItem(UUID itemCatalogoId) {
    return repository.existeVinculoItem(itemCatalogoId);
  }

  @Override
  public int incrementarNumero(UUID empresaId) {
    return ((Number)
            entityManager
                .createNativeQuery(
                    "INSERT INTO contador_numeracao (empresa_id, tipo, ultimo_numero) "
                        + "VALUES (:empresaId, 'VENDA', 1) "
                        + "ON CONFLICT (empresa_id, tipo) DO UPDATE "
                        + "SET ultimo_numero = contador_numeracao.ultimo_numero + 1 "
                        + "RETURNING ultimo_numero")
                .setParameter("empresaId", empresaId)
                .getSingleResult())
        .intValue();
  }
}
