package br.com.meunegocio360.core.shared.validation;

import br.com.meunegocio360.core.shared.domain.TipoPessoa;

public interface DadosDocumento {

  TipoPessoa tipoPessoa();

  String documento();
}
