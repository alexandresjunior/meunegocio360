package br.com.meunegocio360.core.venda.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.UuidGenerator;

@Entity
@Table(name = "venda")
public class Venda {

  @Id @UuidGenerator private UUID id;

  @Column(name = "empresa_id", nullable = false)
  private UUID empresaId;

  @Column(name = "cliente_id", nullable = false)
  private UUID clienteId;

  @Column private Integer numero;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 10)
  private StatusVenda status;

  @Column(name = "data_venda", nullable = false)
  private LocalDate dataVenda;

  @Column(length = 500)
  private String observacao;

  @Column(nullable = false, precision = 12, scale = 2)
  private BigDecimal total;

  @Column(name = "confirmada_em")
  private Instant confirmadaEm;

  @Column(name = "confirmada_por")
  private UUID confirmadaPor;

  @Column(name = "cancelada_em")
  private Instant canceladaEm;

  @Column(name = "cancelada_por")
  private UUID canceladaPor;

  @Column(name = "motivo_cancelamento", length = 300)
  private String motivoCancelamento;

  @Column(name = "criado_em", nullable = false)
  private Instant criadoEm;

  @Column(name = "atualizado_em", nullable = false)
  private Instant atualizadoEm;

  @Version
  @Column(nullable = false)
  private long versao;

  @OneToMany(mappedBy = "venda", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("ordem ASC")
  private List<ItemVenda> itens = new ArrayList<>();

  protected Venda() {}

  public Venda(
      UUID empresaId, UUID clienteId, LocalDate dataVenda, String observacao, Instant agora) {
    this.empresaId = empresaId;
    this.clienteId = clienteId;
    this.dataVenda = dataVenda;
    this.observacao = observacao;
    this.status = StatusVenda.RASCUNHO;
    this.total = BigDecimal.ZERO.setScale(2);
    this.criadoEm = agora;
    this.atualizadoEm = agora;
  }

  public void atualizar(
      UUID clienteId,
      LocalDate dataVenda,
      String observacao,
      List<ItemVenda> novosItens,
      Instant agora) {
    this.clienteId = clienteId;
    this.dataVenda = dataVenda;
    this.observacao = observacao;
    this.itens.clear();
    novosItens.forEach(item -> this.itens.add(item.vincular(this)));
    recalcularTotal();
    this.atualizadoEm = agora;
  }

  public void adicionarItem(ItemVenda item) {
    itens.add(item.vincular(this));
    recalcularTotal();
  }

  public void confirmar(int numero, UUID usuarioId, Instant agora) {
    this.numero = numero;
    this.status = StatusVenda.CONFIRMADA;
    this.confirmadaPor = usuarioId;
    this.confirmadaEm = agora;
    this.atualizadoEm = agora;
  }

  public void cancelar(UUID usuarioId, String motivo, Instant agora) {
    this.status = StatusVenda.CANCELADA;
    this.canceladaPor = usuarioId;
    this.canceladaEm = agora;
    this.motivoCancelamento = motivo;
    this.atualizadoEm = agora;
  }

  private void recalcularTotal() {
    total =
        itens.stream()
            .map(ItemVenda::getTotal)
            .reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
  }

  public UUID getId() {
    return id;
  }

  public UUID getEmpresaId() {
    return empresaId;
  }

  public UUID getClienteId() {
    return clienteId;
  }

  public Integer getNumero() {
    return numero;
  }

  public StatusVenda getStatus() {
    return status;
  }

  public LocalDate getDataVenda() {
    return dataVenda;
  }

  public String getObservacao() {
    return observacao;
  }

  public BigDecimal getTotal() {
    return total;
  }

  public Instant getConfirmadaEm() {
    return confirmadaEm;
  }

  public UUID getConfirmadaPor() {
    return confirmadaPor;
  }

  public Instant getCanceladaEm() {
    return canceladaEm;
  }

  public UUID getCanceladaPor() {
    return canceladaPor;
  }

  public String getMotivoCancelamento() {
    return motivoCancelamento;
  }

  public Instant getCriadoEm() {
    return criadoEm;
  }

  public Instant getAtualizadoEm() {
    return atualizadoEm;
  }

  public long getVersao() {
    return versao;
  }

  public List<ItemVenda> getItens() {
    return List.copyOf(itens);
  }
}
