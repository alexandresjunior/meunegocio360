package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.catalogo.domain.VerificadorVinculoItem;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class VerificadorVinculoItemVenda implements VerificadorVinculoItem {

  private final SpringDataVendaRepository repository;

  public VerificadorVinculoItemVenda(SpringDataVendaRepository repository) {
    this.repository = repository;
  }

  @Override
  public boolean possuiVinculo(UUID itemId) {
    return repository.existeVinculoItem(itemId);
  }
}
