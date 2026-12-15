package br.com.meunegocio360.core.venda.domain;

import java.util.List;
import java.util.UUID;

public interface RegistroAuditoriaRepositorio {

  RegistroAuditoria salvar(RegistroAuditoria registro);

  List<RegistroAuditoria> listarPorVenda(UUID empresaId, UUID vendaId);
}
