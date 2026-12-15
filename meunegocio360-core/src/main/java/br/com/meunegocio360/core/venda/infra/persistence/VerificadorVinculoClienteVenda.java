package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.cliente.domain.VerificadorVinculoCliente;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class VerificadorVinculoClienteVenda implements VerificadorVinculoCliente {

  private final SpringDataVendaRepository repository;

  public VerificadorVinculoClienteVenda(SpringDataVendaRepository repository) {
    this.repository = repository;
  }

  @Override
  public boolean possuiVinculo(UUID clienteId) {
    return repository.existeVinculoCliente(clienteId);
  }
}
