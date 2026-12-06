import { SimpleChange } from '@angular/core';
import { CartaoItemComponent } from './cartao-item.component';
import { CartaoCredito } from '../../domain/cartao.model';

describe('Componente de cartão de crédito', () => {
  let componente: CartaoItemComponent;

  const cartao: CartaoCredito = {
    id: 1,
    nome: 'Nubank',
    limite: 2000,
    diaVencimento: 10,
    valorFatura: 150,
    gastos: [{ id: 2, descricao: 'Mercado', valor: 80 }],
    compras: [],
  };

  beforeEach(() => {
    componente = new CartaoItemComponent();
    componente.cartao = cartao;
    componente.ngOnChanges({
      cartao: new SimpleChange(undefined, cartao, true),
    });
  });

  it('sincroniza os campos do cartão', () => {
    expect(componente.nome).toBe('Nubank');
    expect(componente.limite).toBe(2000);
  });

  it('destaca o vencimento apenas quando o dia do mês já passou', () => {
    spyOn(Date.prototype, 'getDate').and.returnValue(2);

    componente.cartao = { ...cartao, diaVencimento: 1 };
    expect(componente.vencimentoPassou).toBeTrue();

    componente.cartao = { ...cartao, diaVencimento: 2 };
    expect(componente.vencimentoPassou).toBeFalse();

    componente.cartao = { ...cartao, diaVencimento: 3 };
    expect(componente.vencimentoPassou).toBeFalse();
  });

  it('identifica bancos no nome do cartão sem diferenciar acentos ou caixa', () => {
    const casos = [
      ['NUBANK Ultravioleta', 'nome-cartao--nubank'],
      ['Cartão Itaú', 'nome-cartao--itau'],
      ['Inter Black', 'nome-cartao--inter'],
      ['Santander Free', 'nome-cartao--vermelho'],
      ['Bradesco Visa', 'nome-cartao--vermelho'],
      ['Caixa Sim', 'nome-cartao--caixa'],
      ['C6 Bank', 'nome-cartao--c6'],
      ['Neon Visa', 'nome-cartao--neon'],
      ['Sicoobcard', 'nome-cartao--cooperativa'],
      ['Sicredi Gold', 'nome-cartao--cooperativa'],
      ['Banco do Brasil Ourocard', 'nome-cartao--banco-do-brasil'],
      ['Mercado Pago', 'nome-cartao--mercado-pago'],
      ['PicPay Card', 'nome-cartao--picpay'],
      ['Sofisa Direto', 'nome-cartao--sofisa'],
    ];

    for (const [nome, classe] of casos) {
      componente.cartao = { ...cartao, nome };
      expect(componente.classeNomeCartao).withContext(nome).toBe(classe);
    }
  });

  it('mantém a cor padrão quando não reconhece o banco', () => {
    componente.cartao = { ...cartao, nome: 'Meu cartão' };
    expect(componente.classeNomeCartao).toBe('');
  });

  it('emite atualização do cartão somente com dados válidos', () => {
    const atualizar = jasmine.createSpy('atualizar');
    componente.atualizarCartao.subscribe(atualizar);
    componente.nome = ' ';
    componente.aoSalvarCartao();
    expect(atualizar).not.toHaveBeenCalled();

    componente.nome = 'Inter';
    componente.aoSalvarCartao();
    expect(atualizar).toHaveBeenCalledOnceWith({
      nome: 'Inter',
      limite: 2000,
      diaVencimento: 10,
      valorFatura: 150,
    });
  });

  it('emite compra parcelada válida e limpa o formulário', () => {
    const adicionar = jasmine.createSpy('adicionar');
    componente.adicionarCompra.subscribe(adicionar);
    componente.descricaoNovaCompra = 'Notebook';
    componente.valorTotalNovaCompra = 1200;
    componente.parcelasNovaCompra = 12;
    componente.parcelaAtualNovaCompra = 10;
    componente.parcelaAtualPagaNovaCompra = true;

    componente.aoAdicionarCompra();

    expect(adicionar).toHaveBeenCalledOnceWith({
      descricao: 'Notebook',
      valorTotal: 1200,
      parcelas: 12,
      parcelaAtual: 10,
      parcelaAtualPaga: true,
    });
    expect(componente.descricaoNovaCompra).toBe('');
    expect(componente.valorTotalNovaCompra).toBe(0);
    expect(componente.parcelasNovaCompra).toBe(1);
    expect(componente.parcelaAtualNovaCompra).toBe(1);
    expect(componente.parcelaAtualPagaNovaCompra).toBeFalse();
  });

  it('calcula as porcentagens das barras e limita a largura visual ao máximo', () => {
    componente.faturaProjetada = 250;
    componente.limiteComprometido = 1350;

    expect(componente.percentualFatura).toBe(13);
    expect(componente.percentualLimite).toBe(68);
    expect(componente.larguraBarraLimite).toBe(68);

    componente.limiteComprometido = 2500;
    expect(componente.percentualLimite).toBe(125);
    expect(componente.larguraBarraLimite).toBe(100);
  });

  it('aplica as cores das barras nos limites de 70% e 90%', () => {
    componente.faturaProjetada = 1400;
    componente.limiteComprometido = 1800;
    expect(componente.classeBarraFatura).toBe('uso-baixo');
    expect(componente.classeBarraLimite).toBe('uso-moderado');

    componente.faturaProjetada = 1401;
    componente.limiteComprometido = 1801;
    expect(componente.classeBarraFatura).toBe('uso-moderado');
    expect(componente.classeBarraLimite).toBe('uso-alto');
  });
});
