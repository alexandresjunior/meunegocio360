package br.com.meunegocio360.core.venda.infra.persistence;

import br.com.meunegocio360.core.venda.domain.RegistroAuditoria;
import br.com.meunegocio360.core.venda.domain.RegistroAuditoriaRepositorio;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Repository;

@Repository
public class RegistroAuditoriaRepositorioJpa implements RegistroAuditoriaRepositorio {

  private final SpringDataRegistroAuditoriaRepository repository;

  public RegistroAuditoriaRepositorioJpa(SpringDataRegistroAuditoriaRepository repository) {
    this.repository = repository;
  }

  @Override
  public RegistroAuditoria salvar(RegistroAuditoria registro) {
    return repository.save(registro);
  }

  @Override
  public List<RegistroAuditoria> listarPorVenda(UUID empresaId, UUID vendaId) {
    return repository.findByEmpresaIdAndEntidadeAndEntidadeIdOrderByOcorridoEmAsc(
        empresaId, "VENDA", vendaId);
  }
}
