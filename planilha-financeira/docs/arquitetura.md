# Arquitetura da aplicação

Este documento descreve como o Planejador de Finanças está organizado hoje e como os principais fluxos atravessam suas camadas. Para funcionalidades e regras visíveis para quem usa o app, consulte o [README](../README.md); para histórico e contexto de desenvolvimento do workspace, consulte [`../../CONTEXTO.md`](../../CONTEXTO.md).

## Visão geral

A aplicação é uma SPA Angular 19 baseada em componentes standalone. O ponto de entrada registra o locale `pt-BR`, configura `LOCALE_ID` e `DEFAULT_CURRENCY_CODE` como `BRL` e monta o componente raiz. O shell exibe o menu das ferramentas e o roteador carrega a planilha, os cartões, os empréstimos, o simulador de empréstimos ou a saúde financeira sob demanda.

```text
main.ts
  └── AppComponent
        ├── MenuPrincipalComponent (Planilha, Cartões, Empréstimos, Simulador de empréstimos e Saúde financeira)
        └── RouterOutlet
              ├── PlanilhaPageComponent (rota inicial lazy-loaded)
              │     ├── PlanilhaFacade
              │     ├── LancamentoCategoriaComponent
              │     └── GraficoCategoriasComponent
              ├── CartoesPageComponent (rota /cartoes lazy-loaded)
              │     ├── CartoesFacade
              │     └── CartaoItemComponent (um cartão por instância, repetível)
              ├── EmprestimosPageComponent (rota /emprestimos lazy-loaded)
              │     ├── EmprestimosFacade
              │     └── EmprestimoItemComponent (um empréstimo por instância, repetível)
              ├── SimuladorEmprestimosPageComponent (rota /simulador-emprestimos lazy-loaded)
              └── SaudeFinanceiraPageComponent (rota /saude-financeira lazy-loaded)
                    ├── PlanilhaStorageService
                    ├── CartoesStorageService
                    └── EmprestimosStorageService
```

O `PlanilhaFacade`, o `CartoesFacade` e o `EmprestimosFacade`, fornecidos pelas respectivas páginas, coordenam estado, persistência e regras de aplicação; as páginas tratam eventos de interface e diálogos. A página de saúde financeira é somente de leitura: carrega os estados atuais pelos três serviços de armazenamento e reutiliza cálculos de domínio para montar seus indicadores. Serviços de armazenamento isolam o `localStorage`; funções puras de domínio calculam totais. A identificação de instituições financeiras e suas cores é compartilhada entre cartões e empréstimos em `src/app/shared/`. O `ThemeService`, fornecido na raiz, coordena a preferência de aparência da interface.

## Referência do código

Esta descrição foi conferida com base no código-fonte da aplicação. O commit abaixo é a referência anterior usada na revisão inicial e não inclui as mudanças locais em andamento:

- **Commit:** [`5c1042c671b9429cce81f27ca958a5aeda3d128e`](https://github.com/GabriellyBailon/PlanilhaInterativa/commit/5c1042c671b9429cce81f27ca958a5aeda3d128e)
- **Data e mensagem:** 2026-11-14 — `Validação, nome obrigatório.`

Esse SHA identifica a referência do código documentado, não uma versão publicada. Para comparar mudanças posteriores no código da aplicação:

```bash
git diff 5c1042c671b9429cce81f27ca958a5aeda3d128e..HEAD -- planilha-financeira/src
```

## Organização do código

| Área | Responsabilidade |
|---|---|
| `src/main.ts` e `src/app/app.config.ts` | Inicialização Angular, locale e configurações globais |
| `src/app/app.routes.ts` e `src/app/app.config.ts` | Rotas lazy-loaded da planilha, cartões, empréstimos, simulador de empréstimos e saúde financeira, fallback e configuração global do roteador |
| `src/app/app.component.ts` | Componente raiz; menu das ferramentas e `RouterOutlet` |
| `src/app/shared/components/menu-principal/` | Navegação entre Planilha, Cartões, Empréstimos, Simulador de empréstimos e Saúde financeira e seleção do tema |
| `src/app/shared/services/theme.service.ts` | Preferência de tema, persistência e sincronização com a aparência do sistema |
| `src/app/features/planilha/pages/` | Eventos e estado transitório da interface, diálogos, operações de arquivo e composição dos componentes |
| `src/app/features/planilha/data-access/planilha.facade.ts` | Estado da planilha, regras de aplicação, cálculos derivados e coordenação da persistência |
| `src/app/features/planilha/components/lancamento-categoria/` | Formulário e lista reutilizados para cada tipo de lançamento; mantém valores transitórios do formulário e emite eventos para a página |
| `src/app/features/planilha/components/grafico-categorias/` | Apresentação do gráfico Chart.js e ciclo de vida da instância |
| `src/app/features/planilha/domain/` | Modelos e cálculos independentes da interface, como totais e agrupamento de categorias |
| `src/app/features/planilha/data-access/` | Leitura/gravação no `localStorage` e serialização, parsing e validação de CSV |
| `src/app/features/cartoes/pages/` | Cadastro de cartões, resumo, alternância entre grade e seleção por nome, ordenação dos cartões e composição dos componentes |
| `src/app/features/cartoes/components/cartao-item/` | Cartão individual: dados, compras parceladas e emissão de ações para a página |
| `src/app/features/cartoes/domain/` | Modelos e cálculos puros de limite, fatura, vencimento e compras parceladas |
| `src/app/features/cartoes/data-access/` | Fachada e persistência isolada em `localStorage` (`cartoes-credito:v1`) |
| `src/app/features/emprestimos/pages/` | Cadastro, resumo, filtros de visualização e ordenação e simulador independente de empréstimos |
| `src/app/features/emprestimos/components/emprestimo-item/` | Empréstimo individual: resumo do IOF, modais de cronograma e simulação, edição sob demanda e ações de parcela |
| `src/app/features/emprestimos/domain/` | Modelo, validações e cálculos de IOF, saldo, cronograma, total pago, taxa mensal e antecipação |
| `src/app/features/emprestimos/data-access/` | Fachada e persistência isolada em `localStorage` (`emprestimos:v1`), incluindo normalização de registros antigos |
| `src/app/features/saude-financeira/pages/` | Apresentação dos checks de economias, faturas e parcelas de empréstimos em relação à renda |
| `src/app/shared/` | Menu, serviço de tema, utilitário e estilos compartilhados de identificação de instituições financeiras, diretiva monetária e pipes de moeda/data |

Na planilha, os estilos da página ficam em `src/app/features/planilha/pages/styles/`; cada componente mantém seus próprios estilos e folha responsiva quando aplicável. Em cartões, a página usa `src/app/features/cartoes/pages/cartoes-page.component.css`, enquanto o cartão individual mantém seus estilos no diretório `src/app/features/cartoes/components/cartao-item/`. A página de cartões limita a grade a três colunas, adapta o número de colunas em telas menores e também oferece seleção por nome e ordenação alfabética, por fatura projetada ou por limite. A página de empréstimos oferece grade ou seleção de um empréstimo e ordenação por credor, saldo, parcela mensal aberta ou valor contratado; esses controles aparecem a partir do primeiro registro. Os títulos de cartões e empréstimos usam o mesmo utilitário de identificação por nome e as mesmas cores para instituições reconhecidas.

## Estado e contratos principais

`EstadoPlanilha` representa o estado persistido: listas de `entradas`, `saidas` e `economias`, `nextId`, nome opcional da página e preferência opcional de exibição dos percentuais. Cada `LancamentoPersistido` contém `id`, `descricao`, `valor` e, opcionalmente, `criadoEm`, `origem` e `origemId`. A origem identifica cartões ou empréstimos; o ID permite reconciliar lançamentos automáticos sem duplicá-los.

`TipoLancamento` restringe as operações da tela a `entrada`, `saida` ou `economia`. A facade mantém as três listas e os cálculos derivados; a página mantém somente o estado transitório da edição e da interface. O componente de categoria não grava dados nem acessa serviços: ele emite ações para a página e recebe os dados atuais por `@Input`.

Totais e saldo são derivados do estado, não persistidos como valores independentes:

```text
saldo = total(entradas) - total(saidas) - total(economias)
```

Os percentuais de gastos e economias usam o total de entradas como base. Quando não há ganhos, a fração calculada é zero e o resumo não é exibido.

## Fluxos de dados

### Lançamentos

1. `LancamentoCategoriaComponent` coleta descrição e valor e emite o evento de inclusão.
2. `PlanilhaPageComponent` encaminha a ação para `PlanilhaFacade`, que rejeita descrição vazia após `trim` ou valor não finito/menor ou igual a zero; a diretiva monetária formata a entrada em BRL.
3. A facade cria o identificador e a data/hora, atualiza a lista correspondente sem mutar a referência anterior e persiste o estado.
4. Edição e remoção seguem o mesmo fluxo centralizado na facade. A edição também valida a data/hora local antes de salvar.
5. Os totais, saldo, resumo e dados do gráfico são derivados das listas atualizadas.

### Persistência local

`PlanilhaStorageService` usa a chave `planilha-financeira:v1`. A facade carrega o estado na inicialização e o salva após alterações relevantes. O serviço valida o JSON antes de devolvê-lo, incluindo listas, IDs, valores e datas; ajusta `nextId` para ficar acima do maior ID existente. Estados legados sem `economias` são carregados com uma lista vazia.

Se o JSON não puder ser lido ou validado, `carregar()` retorna `null`. `salvar()` retorna `false` se o ambiente não tiver `localStorage` ou a gravação falhar; a página então avisa que as alterações podem não ter sido salvas e recomenda exportar um CSV.

As páginas de cartões e empréstimos reconciliam seus lançamentos automáticos por `origem` e `origemId`. A reconciliação atualiza os registros vinculados, remove os que deixaram de existir na origem e preserva as demais saídas da planilha. A lista de gastos exibe o selo da origem ao lado da descrição.

### Tema da interface

O seletor no menu oferece as preferências `light` (Claro), `dark` (Escuro) e `system` (Sistema). Sem preferência salva válida, o tema inicial é Claro. O `ThemeService` persiste a escolha em `localStorage` na chave `planilha-financeira:theme`, aplica o atributo `data-theme` ao elemento raiz do documento e, na opção Sistema, acompanha `prefers-color-scheme: dark`, inclusive quando a preferência do dispositivo muda. O serviço aceita somente os três valores conhecidos ao carregar a preferência.

### Cartões de crédito

`CartoesPageComponent` compõe um `CartaoItemComponent` por cartão e encaminha as ações para `CartoesFacade`, que valida os dados, atualiza os cálculos derivados e persiste pela `CartoesStorageService` na chave `cartoes-credito:v1`. Os cálculos ficam em `domain/cartao-calculos.ts`.

Ao cadastrar uma compra parcelada, o formulário recebe o total de parcelas, a parcela atual e se essa parcela do mês já foi paga. O mês de referência (`YYYY-MM`) é definido automaticamente. O limite comprometido soma a fatura atual ao saldo proporcional das parcelas não quitadas; a fatura projetada soma à fatura atual somente as parcelas que ainda vencem no mês, arredondadas para centavos. A previsão de quitação avança conforme o mês de referência, assumindo pagamentos em dia. A marcação de parcela paga não é um controle de pagamento da fatura inteira.

O cadastro do cartão inicia com fatura zero e abre o modal de compras; os dados do cartão continuam editáveis. Cada compra gera uma saída vinculada na planilha principal pelo valor de uma parcela mensal. Remover a compra, o cartão ou limpar os cartões reconcilia e remove as saídas correspondentes.

Na leitura do armazenamento, compras antigas sem os novos campos são normalizadas para parcela 1, não paga, com o mês de referência derivado de `criadoEm` quando disponível; sem essa data, usa-se o mês atual. A validação rejeita número de parcela fora do intervalo de 1 até o total de parcelas.

### Empréstimos

`EmprestimosPageComponent` compõe um `EmprestimoItemComponent` por empréstimo e encaminha cadastro, edição, avanço de parcela, remoção e limpeza para `EmprestimosFacade`. A facade valida o valor inicial e o prazo, calcula o IOF e forma o valor contratado com IOF antes de persistir pela `EmprestimosStorageService` na chave `emprestimos:v1`; os cálculos ficam em `domain/emprestimo-calculos.ts`. O modelo guarda credor, valor inicial, IOF, valor contratado total, valor da parcela, quantidade total, quantidade paga e dia de vencimento.

`SimuladorEmprestimosPageComponent` reutiliza os mesmos cálculos de domínio para estimar um empréstimo informado na própria página e simular antecipações sem ler nem gravar o cadastro persistido. A interface destaca que todos os resultados são estimativas e não representam uma proposta ou cotação oficial.

Cada empréstimo com parcelas em aberto mantém uma única saída vinculada à planilha, no valor da parcela mensal. Alterações atualizam o mesmo lançamento; quitar, remover ou limpar os empréstimos remove as saídas correspondentes.

O IOF é uma estimativa simplificada para pessoa física: `arredondarCentavos(valorInicial × (0,0038 + 0,000082 × min(parcelas × 30, 365)))`. O IOF é mostrado separadamente e somado ao valor inicial para formar `valorContratado`; juros totais e taxa implícita usam esse valor financiado. Registros antigos sem `valorInicial` e `iof` são interpretados como tendo o valor contratado anterior como principal inicial; o serviço calcula o IOF e devolve o empréstimo normalizado ao carregar. Essa estimativa não é uma cotação oficial da instituição financeira.

Os campos de edição do item são exibidos somente após **Editar empréstimo**; cancelar restaura os valores persistidos. Ao salvar, o IOF e o valor contratado são recalculados com o valor inicial e o prazo editados. Marcar uma parcela paga incrementa `parcelasPagas` sem exceder `parcelas`. O saldo estimado é `parcelas restantes × valor da parcela`; o total estimado no fim é `parcelas × valor da parcela`, e os juros estimados são a diferença entre esse total e o valor contratado com IOF. A taxa mensal efetiva é estimada pela taxa implícita de uma série de parcelas mensais iguais, com a primeira ao fim do primeiro mês. Quando o total das parcelas é menor que o valor contratado, não há taxa mensal positiva estimável. Esses valores são estimativas e não modelam amortizações nem variação das parcelas.

O `EmprestimoItemComponent` também abre um modal com o cronograma completo. `cronogramaParcelasEmprestimo` calcula o mês de referência, o estado pago/em aberto e o saldo programado após cada parcela. Como o modelo não armazena o mês/ano da primeira parcela, a projeção posiciona a primeira parcela em aberto no mês atual e as pagas nos meses anteriores; se o empréstimo estiver quitado, todas ficam em meses anteriores. As datas são estimativas, não datas contratuais confirmadas. A abertura usa o estado da interface e o elemento nativo `<dialog>`; fechar o modal não altera os dados persistidos.

O modal **Simular adiantamento** permite selecionar as próximas parcelas ou as últimas (redução de prazo) e a quantidade. `simularAdiantamentoParcelas` calcula o valor presente de cada prestação com a taxa mensal implícita e informa valor para antecipar, parcelas restantes, total e economia estimados. A simulação fica indisponível se a taxa não puder ser estimada, mas taxa zero é aceita. Para a primeira parcela não paga do mês atual, o prazo é fracionado pelos dias entre hoje e o vencimento cadastrado, dividido pelos dias do mês; se o vencimento já passou, essa parcela tem prazo zero e não recebe desconto. O modal destaca que a projeção não é uma cotação de quitação e não modifica o estado persistido.

Os filtros de visualização e ordenação aparecem quando há pelo menos um empréstimo. A grade/lista e os critérios de ordenação são estado de interface; o estado financeiro dos empréstimos é independente e permanece no armazenamento. Os títulos reconhecidos usam `classeInstituicaoFinanceira` e a folha compartilhada `shared/styles/instituicao-financeira.css`, também utilizados pelos cartões.

### Saúde financeira

`SaudeFinanceiraPageComponent` carrega, ao iniciar, os estados validados por `PlanilhaStorageService`, `CartoesStorageService` e `EmprestimosStorageService`. Não mantém uma cópia persistida nem altera os dados desses módulos. A página usa `somarLancamentos` para obter a renda (entradas) e as economias da planilha, `somarFaturas` para obter as faturas previstas dos cartões e `parcelasMensaisTotal` para somar somente as parcelas de empréstimos ainda em aberto.

Cada check compara seu valor mensal ao total das entradas: `percentual = valor do indicador ÷ total de entradas × 100`. A referência de economias é pelo menos 20%; para faturas previstas e parcelas mensais de empréstimos, é no máximo 30% para cada uma. Esses limites são referências gerais explícitas na interface, não uma recomendação financeira personalizada. Se o total das entradas for zero ou não estiver disponível, o percentual fica sem avaliação e a tela direciona a pessoa para a planilha.

### Importação e exportação CSV

```text
Arquivo selecionado
  → valida extensão .csv e pede confirmação
  → PlanilhaCsvService interpreta e valida o conteúdo
  → somente após sucesso, a página substitui o estado e persiste
```

`PlanilhaCsvService` suporta o formato agrupado exportado pelo app e o formato tabular com cabeçalho `Area;Descricao;Valor;DataAlteracao`. A importação constrói listas e IDs temporários durante a leitura; um erro interrompe o processo sem substituir os dados atuais. Erros de validação são apresentados pela página com uma referência de célula.

Na exportação, a página exige nome e ao menos um lançamento; o serviço serializa as três áreas, e a página baixa o arquivo com BOM UTF-8 e nome sanitizado com data/hora. O CSV inclui descrição, valor e data, mas não serializa `origem`/`origemId`; ao reimportar, os selos e vínculos automáticos são perdidos, e uma sincronização posterior pode adicionar novas saídas vinculadas para os mesmos registros. Regras detalhadas dos campos e formatos aceitos estão no [README](../README.md#estrutura-do-csv).

### Gráfico

`PlanilhaPageComponent` fornece ao gráfico dados calculados por `obterDadosGrafico()` em `domain/planilha-calculos.ts`. As categorias são agrupadas separadamente por tipo, descrições iguais ignorando maiúsculas/minúsculas são somadas e os rótulos recebem prefixos para distinguir ganho, economia e gasto. A página também fornece as paletas de cores.

O resultado derivado é mantido em cache pela facade e recalculado após operações que persistem o estado. Assim, o componente do gráfico só recebe uma nova referência quando os dados são invalidados.

`GraficoCategoriasComponent` cria e atualiza o gráfico, formata os valores do tooltip em BRL e destrói a instância ao desmontar. A inicialização inicial ocorre após a renderização; atualizações de dados atualizam a instância existente.

## Renderização e estilos

A página e os componentes de categoria e gráfico usam `OnPush`. Listas dinâmicas usam `trackBy` por tipo de categoria e ID do lançamento; atualizações de lançamentos substituem a lista e o item alterado por novas referências. A importação CSV solicita verificação de mudanças após a leitura assíncrona.

Tokens compartilhados de cor, superfície, foco, raio e sombra são definidos em `src/styles.css` e consumidos pelas folhas de estilo dos componentes. Os valores padrão definem o tema Claro; `:root[data-theme='dark']` substitui os tokens para o tema Escuro. A regra global `:focus-visible` padroniza o indicador de teclado, e animações respeitam a preferência `prefers-reduced-motion`.

### Informativos contextuais

Para explicar um campo sem sobrecarregar a tela, prefira um informativo compacto e associado diretamente ao rótulo:

- Use um ícone circular discreto com `?` imediatamente ao lado do texto que está sendo explicado, com rótulo acessível que indique a ação e o assunto
- Prefira `<details>` e `<summary>` para abrir o conteúdo por clique ou teclado; não dependa apenas de `title` ou de hover, que são pouco previsíveis em telas sensíveis ao toque
- Mantenha o conteúdo curto, próximo do ícone, legível nos temas Claro e Escuro e dimensionado para telas menores
- Em informações financeiras, mostre a taxa efetivamente usada e sua base de cálculo; explique componentes, período considerado, limites e se o valor é estimado ou oficial
- Quando o cálculo depender de um prazo, prefira mostrar também o período efetivamente usado (por exemplo, os dias considerados), não apenas a fórmula genérica

O informativo do IOF em `emprestimo-item.component.html` e `emprestimos-page.component.html` segue esse padrão: mostra a taxa efetiva do prazo, os componentes da regra simplificada para pessoa física, a quantidade de dias considerada e o limite diário. A quantidade é derivada de parcelas × 30, limitada a 365 dias, pela função `diasIofConsiderados` em `domain/emprestimo-calculos.ts`.

## Limites e convenções

- A facade coordena estado e regras da planilha; a página coordena eventos da interface e efeitos de arquivo; componentes filhos emitem ações em vez de modificar listas persistidas diretamente.
- Regras financeiras e cálculos derivados pertencem a `domain/`; não devem depender de Angular, DOM ou `localStorage`.
- Acesso a arquivos e persistência ficam em `data-access/`; componentes não devem duplicar parsing de CSV ou lógica de armazenamento.
- Dados do gráfico devem ser derivados das listas, sem armazenar cópias calculadas no estado.
- Mudanças no esquema persistido devem preservar compatibilidade com estados anteriores ou definir como tratá-los.
- Mudanças em validações devem manter interface, importação CSV e validação de armazenamento consistentes quando a mesma regra se aplica.
- Para informativos contextuais, seguir o padrão de ícone `?`, acionamento acessível e conteúdo financeiro explicado em [Informativos contextuais](#informativos-contextuais).

## Testes

Os testes ficam próximos das unidades que cobrem: funções de domínio, serviços de CSV e armazenamento, pipes e componentes. A suíte é executada com `npm test`; o build de produção, com `npm run build`.

Para mudanças de validação, priorize casos de entrada aceitos e rejeitados e garanta que uma importação inválida não substitua o estado atual. Para mudanças no gráfico, cubra os cálculos de domínio e deixe a integração com Chart.js sob responsabilidade do componente de apresentação.
