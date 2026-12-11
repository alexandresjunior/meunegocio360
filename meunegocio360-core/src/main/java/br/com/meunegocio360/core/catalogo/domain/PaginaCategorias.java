package br.com.meunegocio360.core.catalogo.domain;

import java.util.List;

public record PaginaCategorias(
    List<Categoria> content, int page, int size, long totalElements, int totalPages) {}
