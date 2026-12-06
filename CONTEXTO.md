# Contexto do projeto — Planilha Interativa

> **Para agentes de IA:** leia este arquivo antes de alterar o código.  
> **Obrigatório:** ao concluir qualquer feature nova ou ajuste de comportamento, atualize as seções relevantes (especialmente **Histórico de funcionalidades**, **Funcionalidades atuais** e **Arquivos-chave**). Registre data (`AAAA-MM-DD`), o que mudou e quais arquivos foram tocados.

**Última atualização:** 2026-12-06

---

## Visão geral

Aplicação web **Planejador de Finanças** para registrar **entradas (ganhos)**, **economias** e **saídas (gastos)**, exibir saldo e um **gráfico de pizza** por categorias, e gerenciar **cartões de crédito** e **empréstimos**. Interface em português (pt-BR), valores em Real (R$). O menu com as ferramentas **Planilha**, **Cartões** e **Empréstimos** fica na lateral em telas maiores e no topo em telas menores.

| Item | Valor |
|------|--------|
| Workspace | `PlanilhaInterativa/` |
| App Angular | `planilha-financeira/` |
| Framework | Angular 19 (standalone components) |
| Gráficos | Chart.js 4 (`chart.js/auto`) |
| Persistência | `localStorage`: planilha em `planilha-financeira:v1`; cartões em `cartoes-credito:v1`; empréstimos em `emprestimos:v1`; tema em `planilha-financeira:theme` |

---

## Como executar

### Desenvolvimento local

```bash
cd planilha-financeira
npm install
npm start          # http://localhost:4200
npm test           # testes unitários (Karma + Jasmine)
npm run build      # build de produção
```

### Deploy no Netlify

**Rápido:** Veja [GUIA-DEPLOY-NETLIFY.md](GUIA-DEPLOY-NETLIFY.md) para instruções completas.

```bash
# Opção 1: Deploy via Git (push automático)
# Push para main → Netlify faz build e deploy automaticamente

# Opção 2: Deploy manual
cd planilha-financeira
npm run build
# Arrastar dist/planilha-financeira para Netlify ou usar CLI
netlify deploy --prod --dir=dist/planilha-financeira
```

---

## Estrutura de pastas

```
PlanilhaInterativa/
├── CONTEXTO.md                      ← este arquivo (manter atualizado)
├── GUIA-DEPLOY-NETLIFY.md          ← instruções para publicação
├── docs/
│   └── aprendizados-grafico-chartjs.md  ← fixes e armadilhas Chart.js + Angular
├── planilha-financeira/
│   ├── docs/
│   │   ├── arquitetura.md              ← camadas, responsabilidades e fluxos de dados
│   │   ├── padroes-de-testes.md        ← cobertura mínima e idioma dos testes
│   │   └── exemplo-planilha.csv        ← exemplo de importação/exportação
│   ├── netlify.toml                 ← configuração de build e headers
│   ├── .netlifyignore               ← arquivos a ignorar no deploy
│   ├── _redirects                   ← redireciona 404 para SPA
│   ├── src/
│   │   ├── app/
│   │   │   ├── app.component.ts/html       ← shell + menu das ferramentas
│   │   │   ├── app.config.ts
│   │   │   ├── app.routes.ts               ← `/`, `/cartoes`, `/emprestimos` e `/saude-financeira`
│   │   │   ├── features/planilha/
│   │   │   │   ├── pages/                  ← composição da tela + estilos por área
│   │   │   │   ├── components/             ← gráfico e seção reutilizável de categoria
│   │   │   │   ├── domain/                 ← modelos e cálculos puros
│   │   │   │   └── data-access/            ← localStorage e CSV
│   │   │   ├── features/cartoes/
│   │   │   │   ├── pages/                  ← cadastro, resumo e lista de cartões
│   │   │   │   ├── components/             ← cartão individual (repetível)
│   │   │   │   ├── domain/                 ← modelos e cálculos puros
│   │   │   │   └── data-access/            ← localStorage e fachada
│   │   │   ├── features/emprestimos/
│   │   │   │   ├── pages/                  ← cadastro, resumo, visualização e ordenação
│   │   │   │   ├── components/             ← empréstimo individual (repetível)
│   │   │   │   ├── domain/                 ← modelos, validações e cálculos
│   │   │   │   └── data-access/            ← localStorage e fachada
│   │   │   ├── features/saude-financeira/
│   │   │   │   └── pages/                  ← checks da renda, economias, faturas e parcelas
│   │   │   └── shared/                     ← menu, cores de instituições, diretiva monetária e pipes
│   │   ├── main.ts
│   │   └── styles.css
│   ├── angular.json
│   └── package.json
└── .cursor/rules/              ← regras para agentes (Cursor)
```

---

## Modelo de dados

```typescript
interface Lancamento {
  id: number;        // incremental em memória (nextId)
  descricao: string;
  valor: number;     // sempre > 0 ao adicionar
  criadoEm?: string; // ISO 8601 — horário local no momento do lançamento (opcional em dados antigos)
}

interface EstadoPlanilha {
  entradas: Lancamento[];
  saidas: Lancamento[];
  economias: Lancamento[];
  nextId: number;
  nomePagina?: string;  // opcional, até 80 caracteres (ex.: "Maio 2026")
  mostrarResumoPercentuais?: boolean;  // false = usuário ocultou o resumo percentual
}
```

- **entradas:** lista de ganhos  
- **economias:** lista de valores guardados (descontam do saldo como gastos)  
- **saidas:** lista de gastos  
- **nomePagina:** título personalizado da planilha; vazio exibe **"Planejador de Finanças"**

```typescript
interface GastoCartao {
  id: number;
  descricao: string;
  valor: number;     // sempre > 0
  criadoEm?: string; // ISO 8601
}

interface CompraCartao {
  id: number;
  descricao: string;
  valorTotal: number; // sempre > 0
  parcelas: number;          // inteiro > 0
  parcelaAtual?: number;     // inteiro entre 1 e parcelas; legado assume 1
  parcelaAtualPaga?: boolean; // parcela do mês de referência já foi paga
  mesReferencia?: string;    // YYYY-MM; legado deriva de criadoEm
  criadoEm?: string;         // ISO 8601
}

interface CartaoCredito {
  id: number;
  nome: string;          // até 80 caracteres
  limite: number;        // > 0
  diaVencimento: number; // inteiro 1–31
  valorFatura: number;   // ≥ 0
  gastos: GastoCartao[];
  compras: CompraCartao[];
}

interface EstadoCartoes {
  cartoes: CartaoCredito[];
  nextId: number;
  nextGastoId: number;
  nextCompraId: number;
}
```

- **limite total:** soma dos limites dos cartões
- **fatura projetada:** `valorFatura + parcelas que vencem neste mês e ainda não foram pagas` (parcelas arredondadas para centavos)
- **limite comprometido:** `valorFatura + saldo das parcelas ainda não quitadas`
- **limite disponível:** `limite - limite comprometido` (por cartão; no total, soma dos limites menos o comprometido de todos)

O modelo e a persistência ainda mantêm `gastos`, mas a interface atual não exibe nem permite gerenciar gastos individuais; o fluxo disponível é o de compras parceladas.

```typescript
interface Emprestimo {
  id: number;
  credor: string;
  valorInicial?: number; // principal antes do IOF; ausente em registros antigos
  iof?: number;          // estimativa simplificada para pessoa física
  valorContratado: number; // valor inicial + IOF
  valorParcela: number;
  parcelas: number;
  parcelasPagas: number;
  diaVencimento: number;
}
```

- `EmprestimosFacade` calcula o IOF no cadastro e na edição. A estimativa é `arredondarCentavos(valorInicial × (0,0038 + 0,000082 × min(parcelas × 30, 365)))`; o valor contratado com IOF é usado como principal para estimar juros e taxa mensal
- Ao carregar registros antigos sem `valorInicial` e `iof`, `EmprestimosStorageService` interpreta o valor contratado existente como valor inicial e acrescenta o IOF calculado para normalizar o empréstimo carregado

---

## Funcionalidades atuais

### Menu

- Navegação entre **Planilha** (`/`), **Cartões** (`/cartoes`), **Empréstimos** (`/emprestimos`) e **Saúde financeira** (`/saude-financeira`), com o item ativo destacado. O menu fica na lateral em telas maiores e no topo em telas menores.
- Seletor de tema com **Claro**, **Escuro** e **Sistema**. O padrão sem preferência salva é Claro; Sistema acompanha `prefers-color-scheme` e mudanças na preferência do dispositivo. A escolha é persistida em `localStorage` na chave `planilha-financeira:theme`.

### Cartões de crédito

- Página para cadastrar cartões com nome, limite e dia de vencimento; o cadastro inicia sem valor de fatura e abre um modal para registrar compras. Os dados do cartão continuam editáveis.
- A estrutura é repetível: a página renderiza um componente por cartão (`CartaoItemComponent`); o cadastro começa por um cartão e permite incluir outros.
- Com mais de um cartão, a página oferece grade de até três cartões por linha (responsiva) ou navegação por nome com um cartão selecionado; a ordenação padrão é alfabética e também pode ser por maior fatura projetada ou maior limite.
- A cor do título é inferida do nome do cartão, sem diferenciar caixa ou acentos: Nubank/Nu roxo; Itaú e Inter laranja; Santander e Bradesco vermelho; Banco do Brasil/Ourocard amarelo; Mercado Pago azul claro; PicPay verde claro; Sofisa azul-esverdeado; Caixa azul; C6 grafite; Neon azul-arroxeado; Sicoob e Sicredi verde. Nomes não reconhecidos usam a cor padrão.
- Resumo no topo: limite total, fatura total estimada e limite disponível. A fatura estimada soma a fatura atual às parcelas que vencem neste mês e ainda não foram pagas; o limite comprometido soma a fatura atual ao saldo das parcelas ainda não quitadas.
- Compras parceladas podem ser adicionadas com descrição, valor total, quantidade de parcelas e número da parcela atual. O mês de referência é definido no cadastro; a tela calcula as parcelas restantes e o mês previsto de quitação, assumindo que os pagamentos seguem em dia. A opção “Parcela deste mês já paga” exclui essa parcela da fatura projetada e do saldo comprometido, mas não representa o pagamento da fatura inteira. Compras podem ser removidas com confirmação.
- Cada compra mantém uma saída vinculada na planilha principal, no valor de uma parcela mensal e com o selo “Adicionado de Cartões”; remover a compra remove a saída correspondente.
- Dados antigos sem parcela atual, status de pagamento ou mês de referência são normalizados como parcela 1, não paga, e usam `criadoEm` como referência quando disponível; sem data, usam o mês atual. Os dados do cartão podem ser atualizados; a remoção de cartões e a ação de limpar tudo também pedem confirmação.
- Cada cartão mostra indicadores de fatura estimada e limite comprometido. A tela atual não expõe operações sobre gastos individuais, embora o modelo e a persistência ainda mantenham esses dados.
- O dia de vencimento recebe destaque quando é anterior ao dia atual do mês. O aviso indica somente que a data passou; a interface não registra o pagamento da fatura inteira.
- Validações: nome obrigatório (até 80 caracteres), limite &gt; 0, vencimento inteiro de 1 a 31, fatura ≥ 0; compras exigem descrição, valor total &gt; 0, número inteiro de parcelas &gt; 0 e parcela atual inteira entre 1 e a quantidade total.
- Persistência em `localStorage` (`cartoes-credito:v1`) com validação do JSON; dados inválidos são ignorados.

### Empréstimos

- Página `/emprestimos` para cadastro e acompanhamento do valor inicial, IOF, valor contratado, parcelas e vencimento do empréstimo.
- No cadastro e na edição, o usuário informa o valor inicial antes do IOF. O IOF estimado é calculado pela regra simplificada para pessoa física: 0,38% adicional mais 0,0082% ao dia, considerando 30 dias por parcela e limitando a parcela diária a 365 dias. O IOF é exibido separadamente e somado ao valor inicial para formar `valorContratado`.
- Validação: credor obrigatório de até 80 caracteres; valor inicial e valor da parcela maiores que zero; quantidade total de parcelas inteira e positiva; parcelas pagas inteiras entre zero e o total; vencimento inteiro de 1 a 31.
- Cada empréstimo com parcelas em aberto mantém uma única saída vinculada na planilha principal pelo valor da parcela mensal, identificada como “Adicionado de Empréstimos”. Edições atualizam o lançamento; quitar ou excluir remove o vínculo.
- Exibe valor inicial, IOF estimado, valor contratado com IOF, saldo restante estimado, total mensal das parcelas em aberto, total pago ao fim do contrato estimado, juros totais estimados e taxa mensal efetiva implícita. O cálculo da taxa usa o valor contratado com IOF e assume parcelas mensais iguais, com a primeira ao fim do primeiro mês; se o total das parcelas ficar abaixo desse valor, a taxa positiva não é estimável. Juros futuros e amortizações não são modelados.
- **Visualizar parcelas** abre um modal com a tabela de todas as parcelas, mês de referência, situação e saldo após cada parcela; fecha pelo botão ou Esc. Como não há data inicial no modelo, quando há parcelas em aberto a primeira delas é estimada para o mês atual e as parcelas pagas são colocadas nos meses anteriores; se o empréstimo estiver quitado, todas ficam em meses anteriores. Os meses projetados não são datas contratuais confirmadas.
- **Simular adiantamento** permite escolher a antecipação das próximas ou das últimas parcelas restantes e a quantidade. O cálculo desconta cada parcela pelo valor presente, usando a taxa mensal implícita; requer taxa estimável, mas aceita taxa zero. A parcela não paga do mês atual usa um prazo proporcional aos dias até o vencimento cadastrado, dividido pelos dias do mês; após o vencimento, essa parcela é considerada sem desconto.
- A simulação não altera o estado persistido. O modal destaca que valores, prazo e economia são estimativas, não uma cotação de quitação; o valor definitivo deve ser confirmado com a instituição financeira.
- Os campos editáveis aparecem ao clicar **Editar empréstimo**; cancelar descarta os valores transitórios. **Marcar parcela paga** incrementa o contador sem ultrapassar o total. Remoção individual e limpeza geral pedem confirmação.
- A partir de um empréstimo, controles permitem alternar entre grade e um registro por vez e ordenar por credor, saldo, maior parcela mensal em aberto ou valor contratado. O nome da instituição recebe as mesmas cores por banco reconhecido usadas nos cartões.
- Persistência independente em `localStorage` (`emprestimos:v1`), validada por `EmprestimosStorageService`; registros antigos sem os campos de IOF são normalizados no carregamento com base no valor contratado original.

### Saúde financeira

- Página `/saude-financeira`, somente de leitura, com três checks independentes calculados em relação ao total das entradas registradas na planilha.
- Economias são somadas da categoria `economias`; faturas usam a fatura atual mais as parcelas de compras que vencem no mês; empréstimos somam as parcelas mensais ainda não pagas.
- Referências gerais: economias de pelo menos 20% da renda e faturas e parcelas de empréstimos de até 30% cada. A interface identifica quando cada check está dentro ou fora da referência.
- Com renda zero ou indisponível, os percentuais não são avaliados e a página oferece um link para a planilha. Os limites são indicativos e não representam aconselhamento financeiro individual.

### Cabeçalho

- Campo **Nome da planilha** no topo (ex.: `Maio 2026`), limitado a 80 caracteres e salvo em `localStorage` ao sair do campo (`blur`). Placeholder padrão: **Planejador de Finanças**.

### Lançamentos

- Três colunas: entradas, economias e saídas, cada uma com formulário (descrição + valor) e lista com botões **editar** (✎) e **remover** (×).
- **Edição inline:** ao clicar em editar, descrição, valor e data/hora viram campos editáveis; exige descrição não vazia, valor &gt; 0 e data/hora local válida. **Salvar** persiste e atualiza gráfico/saldo; **Cancelar** descarta. Apenas um lançamento em edição por vez. A data/hora original é mantida se não for alterada.
- Cada lançamento na lista exibe **data e hora locais** ao lado do valor (ex.: `27/05/2026 20:56`), gravadas em `criadoEm` (ISO) ao adicionar. Lançamentos antigos sem data não mostram horário.
- **Validações dos formulários:** descrição obrigatória após remover espaços em branco e valor finito maior que zero; o botão fica desabilitado quando algum desses critérios falha. A edição também exige data/hora local válida (datas impossíveis, como 31 de fevereiro, não são salvas).
- Valores monetários via diretiva `appBrlCurrency` e pipe `brl` (formato pt-BR, 2 casas decimais); a entrada considera os dígitos como centavos, remove outros caracteres e bloqueia a tecla de sinal negativo.
- Cada coluna tem ação para apagar seus lançamentos, com confirmação. **Limpar tudo** remove lançamentos e nome da planilha, também após confirmação.
- **Persistência local:** lançamentos, nome, próximo ID e preferência de exibição do resumo são salvos em `localStorage`. Ao abrir a página, os dados são restaurados automaticamente. O estado é validado (listas, IDs inteiros positivos, descrições textuais, valores finitos positivos e datas válidas quando presentes); JSON inválido ou corrompido é ignorado. Dados antigos sem `economias` carregam com lista vazia.

### Importação e exportação CSV

- Exporta as três áreas no formato agrupado usado pela planilha, mantém a data/hora de cada lançamento e inclui BOM UTF-8. É necessário ter dados e informar um nome para exportar; o nome é sanitizado para compor o arquivo.
- Importa o formato agrupado e o tabular com cabeçalho exato e ordenado `Area;Descricao;Valor;DataAlteracao`. A extensão `.csv` é verificada sem distinção entre maiúsculas e minúsculas, e a substituição exige confirmação.
- No tabular, `Area` aceita `Entradas`/`Ganhos`, `Saídas`/`Gastos` ou `Economias` (normalização de caixa e acentos); descrição e data são obrigatórias e o valor deve ser positivo. O valor remove `R$` e espaços, trata ponto como separador de milhar e vírgula como decimal.
- Datas de importação aceitam ISO reconhecido por `Date` e `dd/mm/aaaa`, com horário opcional `HH:mm` ou `HH:mm:ss`; sem horário, usa meia-noite. O formato agrupado usa a primeira linha para o nome e a segunda para identificar as áreas.
- `PlanilhaCsvService` valida antes da substituição e informa uma referência de célula. No tabular, A/B/C/D correspondem a área/descrição/valor/data. No agrupado, falha de descrição vazia aponta para a coluna da descrição; erros de valor/data usam as referências padrão C/D, que podem não corresponder à seção em que ocorreu o problema. O nome da planilha é lido apenas no formato agrupado.
- O CSV atual preserva descrição, valor e data, mas não `origem`/`origemId` dos lançamentos automáticos de cartões e empréstimos. Após exportar e reimportar, o selo e o vínculo se perdem; a sincronização na página de origem pode criar uma nova saída para o mesmo registro.

### Saldo

- `saldo = totalEntradas - totalSaidas - totalEconomias`
- Classes CSS no header:
  - `saldo-negativo`: saldo &lt; 0 (vermelho)
  - `saldo-alerta`: 0 ≤ saldo ≤ 100 (amarelo)
  - `saldo-positivo`: saldo &gt; 100 (verde)

### Resumo percentual (ao lado do gráfico)

- Seção **"Em relação aos ganhos"** na mesma área do gráfico, **sem alterar** o Chart.js.
- Botão **Mostrar percentuais** / **Ocultar percentuais** no cabeçalho da seção do gráfico; preferência salva em `localStorage` (`mostrarResumoPercentuais: false` quando oculto; padrão visível).
- Base do cálculo: **total de ganhos** (`totalEntradas`).
- Exibe **percentual e valor em R$** apenas para **gastos** e **economias** (quanto representam dos ganhos), com barras de progresso.
- Oculta o resumo quando o usuário desativou a exibição ou quando não há ganhos registrados (mesmo que existam gastos ou economias).

### Gráfico de pizza (`features/planilha/components/grafico-categorias/`)

- Título na UI: **"Distribuição por categoria"**
- **Agrupamento:** lançamentos com o **mesmo nome** (descrição, case-insensitive) são somados em uma fatia. No gráfico, cada fatia é prefixada por tipo (`Ganho:`, `Economia:`, `Gasto:`) para evitar conflito entre categorias homônimas.
- **Ganhos** (entradas): fatias em tons de **verde** (`coresGanhos`).
- **Economias:** fatias com paleta **vibrante** (`coresEconomias` — magenta, ciano, amarelo elétrico, etc.).
- **Gastos** (saídas): fatias com paleta variada (`coresGastos`).
- Ordem das fatias: ganhos (A–Z), economias (A–Z), gastos (A–Z), todos com `pt-BR`.
- Atualiza ao adicionar/remover lançamento; tooltip mostra `Nome: R$ valor`.
- Canvas: componente `GraficoCategoriasComponent`, incluído pela página da planilha.

---

## Arquivos-chave

| Arquivo | Responsabilidade |
|---------|------------------|
| `planilha-financeira/src/app/app.component.ts` | Shell standalone com menu e `RouterOutlet` |
| `planilha-financeira/src/app/app.routes.ts` | Rotas lazy-loaded da planilha, cartões e empréstimos |
| `planilha-financeira/src/app/shared/components/menu-principal/` | Navegação entre as ferramentas |
| `planilha-financeira/src/app/shared/utils/classe-instituicao-financeira.ts` | Identificação de bancos pelo nome, compartilhada entre cartões e empréstimos |
| `planilha-financeira/src/app/shared/styles/instituicao-financeira.css` | Cores de título compartilhadas para bancos reconhecidos |
| `planilha-financeira/src/app/shared/services/theme.service.ts` | Preferência de tema, persistência e sincronização com o tema do sistema |
| `planilha-financeira/src/app/features/cartoes/pages/cartoes-page.component.ts` | Página de cadastro, resumo e coordenação dos cartões |
| `planilha-financeira/src/app/features/cartoes/components/cartao-item/` | Cartão individual (dados, compras parceladas e ações) |
| `planilha-financeira/src/app/features/cartoes/domain/cartao.model.ts` | Modelos de cartão, gasto, compra parcelada e estado persistido |
| `planilha-financeira/src/app/features/cartoes/domain/cartao-calculos.ts` | Validações e totais puros |
| `planilha-financeira/src/app/features/cartoes/data-access/cartoes.facade.ts` | Estado, regras e persistência dos cartões |
| `planilha-financeira/src/app/features/cartoes/data-access/cartoes-storage.service.ts` | Leitura/gravação e validação em `localStorage` |
| `planilha-financeira/src/app/features/emprestimos/pages/emprestimos-page.component.ts` | Cadastro, resumo, filtros, ordenação e coordenação de ações |
| `planilha-financeira/src/app/features/emprestimos/components/emprestimo-item/` | Resumo do IOF e valor financiado, modais de cronograma/adiantamento, campos de edição e ações |
| `planilha-financeira/src/app/features/emprestimos/domain/emprestimo.model.ts` | Modelos do empréstimo, valor inicial, IOF e estado persistido |
| `planilha-financeira/src/app/features/emprestimos/domain/emprestimo-calculos.ts` | IOF estimado, validação, saldo, cronograma, taxa mensal e simulação de antecipação |
| `planilha-financeira/src/app/features/emprestimos/data-access/emprestimos.facade.ts` | Estado, cálculo do valor contratado com IOF, ações e persistência |
| `planilha-financeira/src/app/features/emprestimos/data-access/emprestimos-storage.service.ts` | Leitura/gravação, validação e normalização de empréstimos antigos com IOF |
| `planilha-financeira/src/app/features/saude-financeira/pages/saude-financeira-page.component.ts` | Agregação somente de leitura dos dados e cálculo dos checks financeiros |
| `planilha-financeira/src/app/features/saude-financeira/pages/saude-financeira-page.component.html` | Apresentação da renda e dos checks independentes |
| `planilha-financeira/src/app/features/planilha/pages/planilha-page.component.ts` | Estado da tela, ações, edição e coordenação de persistência |
| `planilha-financeira/src/app/features/planilha/pages/planilha-page.component.html` | Cabeçalho, resumo financeiro e composição dos componentes |
| `planilha-financeira/src/app/features/planilha/pages/styles/` | Estilos da página divididos por área e responsividade |
| `planilha-financeira/src/app/features/planilha/components/lancamento-categoria/` | Formulário, lista, edição e ações reutilizados nas três categorias |
| `planilha-financeira/src/app/features/planilha/components/grafico-categorias/` | Ciclo de vida e apresentação Chart.js |
| `planilha-financeira/src/app/features/planilha/domain/planilha.model.ts` | Modelos de lançamento e estado persistido |
| `planilha-financeira/src/app/features/planilha/domain/planilha-calculos.ts` | Totais, frações e agrupamento puro para o gráfico |
| `planilha-financeira/src/app/features/planilha/data-access/planilha-storage.service.ts` | Leitura/gravação e validação do estado em `localStorage` |
| `planilha-financeira/src/app/features/planilha/data-access/planilha-csv.service.ts` | Serialização e parsing dos formatos CSV aceitos |
| `planilha-financeira/src/app/shared/directives/brl-currency.directive.ts` | Máscara/input BRL |
| `planilha-financeira/src/app/shared/pipes/brl.pipe.ts` | Exibição de valores em BRL |
| `planilha-financeira/src/app/shared/pipes/data-hora-local.pipe.ts` | Formata `criadoEm` para `dd/MM/aaaa HH:mm` (pt-BR, fuso local) |
| `planilha-financeira/docs/padroes-de-testes.md` | Cobertura mínima, idioma e revisão final dos testes |
| `planilha-financeira/src/app/features/planilha/pages/planilha-page.component.spec.ts` | Testes da tela e dos fluxos da planilha |

### Cálculos do gráfico

- `obterDadosGrafico()` em `domain/planilha-calculos.ts` — agrupa descrições e monta `labels`, `dados` e `cores`.
- `GraficoCategoriasComponent` — cria, atualiza e destrói a instância Chart.js.
- `LancamentoCategoriaComponent` — mantém um único template para entradas, saídas e economias.

---

## Convenções para contribuições

- Manter UI e textos em **português (Brasil)**.
- Preferir mudanças mínimas; reutilizar `obterDadosGrafico()`, `brl` e `appBrlCurrency`.
- Regras financeiras e agrupamentos devem permanecer em funções puras de `domain/`; acesso a `localStorage` e arquivos fica em `data-access/`.
- Novos comportamentos do gráfico: ajustar `domain/planilha-calculos.ts` e seus testes. Consultar **`docs/aprendizados-grafico-chartjs.md`** antes de alterar ciclo de vida do Chart.js ou persistência.
- Os testes devem seguir **`planilha-financeira/docs/padroes-de-testes.md`**: cobertura mínima de 90% em cada métrica e nomes de suítes/casos em português do Brasil. Leia esse guia ao concluir implementações e quando solicitado.
- Informativos compactos devem seguir o padrão de `planilha-financeira/docs/arquitetura.md#informativos-contextuais`: ícone `?` junto ao rótulo, acionamento acessível e explicação da taxa, base, período e limites quando aplicável.
- Não commitar `node_modules/`, `dist/`, `.angular/cache/`.
- Após mudanças de comportamento: **atualizar este `CONTEXTO.md`** e manter `planilha-financeira/README.md` alinhado (visão do usuário).

---

## Histórico de funcionalidades

Registre aqui cada feature ou ajuste relevante (mais recente no topo).

| Data | Tipo | Descrição | Arquivos principais |
|------|------|-----------|---------------------|
| 2026-12-06 | Feature/Docs | Cartões iniciam sem fatura e abrem modal de compras; compras e parcelas abertas de empréstimos sincronizam automaticamente com a planilha por ID de origem, atualizando e removendo lançamentos vinculados conforme necessário | `planilha-financeira/src/app/features/cartoes/`, `planilha-financeira/src/app/features/emprestimos/`, `planilha-financeira/src/app/features/planilha/data-access/planilha-storage.service.ts`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Página de saúde financeira com checks de economias, faturas previstas e parcelas de empréstimos em relação à renda registrada, sem alterar os dados originais | `planilha-financeira/src/app/features/saude-financeira/`, `planilha-financeira/src/app/app.routes.ts`, `planilha-financeira/src/app/shared/components/menu-principal/`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Exibição dos dias efetivamente considerados na estimativa de IOF, com limite de 365 dias, no cadastro, resumo e edição | `planilha-financeira/src/app/features/emprestimos/`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Docs | Padrão recomendado para informativos contextuais acessíveis e compactos, incluindo taxa, período e limites dos cálculos financeiros | `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | IOF simplificado sobre o valor inicial no cadastro/edição e migração de empréstimos antigos; simulação de antecipação com aviso destacado e desconto proporcional até o vencimento | `planilha-financeira/src/app/features/emprestimos/`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Modal amplo para visualizar todas as parcelas do empréstimo, meses de referência estimados, situação e saldo acumulado por parcela | `planilha-financeira/src/app/features/emprestimos/components/emprestimo-item/`, `planilha-financeira/src/app/features/emprestimos/domain/emprestimo-calculos.ts`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Página de empréstimos com cadastro, parcelas, estimativas de total e juros, edição sob demanda, cores de instituição compartilhadas e controles de visualização/ordenação | `planilha-financeira/src/app/features/emprestimos/`, `planilha-financeira/src/app/shared/utils/`, `planilha-financeira/src/app/shared/styles/`, `planilha-financeira/src/app/app.routes.ts`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Cadastro da parcela atual, indicação de parcela do mês paga, previsão de quitação e cálculo do saldo restante comprometido no limite | `src/app/features/cartoes/`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Seletor de tema Claro/Escuro/Sistema com persistência e sincronização com o sistema; destaque acessível para dia de vencimento já passado, sem status de pagamento | `src/app/shared/services/theme.service.ts`, `src/app/shared/components/menu-principal/`, `src/styles.css`, `src/app/features/cartoes/components/cartao-item/`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature/Docs | Melhorias na visualização de cartões: grade responsiva limitada a três por linha, seleção por nome, ordenação por nome/fatura/limite e cores de título por banco identificado | `src/app/features/cartoes/`, `planilha-financeira/README.md`, `planilha-financeira/docs/arquitetura.md`, `CONTEXTO.md` |
| 2026-12-06 | Feature | Página de cartões de crédito (limite, vencimento, fatura projetada e compras parceladas) com cadastro repetível e menu entre Planilha e Cartões | `src/app/features/cartoes/`, `src/app/shared/components/menu-principal/`, `app.routes.ts`, `app.component.*`, `README.md`, `CONTEXTO.md` |
| 2026-11-14 | Testes/Docs | Ampliação da suíte para 103 testes; cobertura registrada em 99,4% de instruções, 95,37% de ramificações, 100% de funções e 99,38% de linhas; definição de mínimo de 90% por métrica e testes em pt-BR | `planilha-financeira/docs/padroes-de-testes.md`, `src/app/**/*.spec.ts`, `planilha-financeira/README.md`, `CONTEXTO.md` |
| 2026-11-14 | Docs | Criação da documentação de arquitetura com camadas, responsabilidades, fluxos de dados, persistência, CSV e gráfico | `planilha-financeira/docs/arquitetura.md`, `planilha-financeira/README.md`, `CONTEXTO.md` |
| 2026-11-14 | Docs | README e contexto técnico alinhados às funcionalidades atuais e às validações dos formulários e CSV; correção da regra de edição da data/hora | `planilha-financeira/README.md`, `CONTEXTO.md` |
| 2026-11-14 | Refactor | Separação da página da planilha, componentes por responsabilidade, domínio, acesso a dados e estilos; importação CSV tabular passou a ser reconhecida e a validação não altera IDs/dados parcialmente | `src/app/app.component.ts/html/spec.ts`, `src/app/features/planilha/`, `src/app/shared/`, `README.md`, `CONTEXTO.md` |
| 2026-05-27 | Infra | Configuração de publicação via Netlify: netlify.toml, .netlifyignore, _redirects e guia de deploy | `netlify.toml`, `.netlifyignore`, `_redirects`, `GUIA-DEPLOY-NETLIFY.md` |
| 2026-05-27 | Feature | Responsividade completa com media queries para mobile (480px), tablet (768px) e desktop (1024px+); ajustes de padding, font-size, gap e layouts | `app.component.css`, `styles.css` |
| 2026-05-27 | Feature | Edição inline de lançamentos (descrição e valor) nas três colunas, com persistência | `app.component.ts/html/css`, `app.component.spec.ts` |
| 2026-05-27 | Feature | Botão mostrar/ocultar resumo percentual ao lado do gráfico, com persistência | `app.component.ts/html/css`, `planilha-storage.service.ts`, specs |
| 2026-05-27 | Fix | Resumo percentual: gastos e economias calculados sobre o total de ganhos (não sobre movimentação total) | `app.component.ts/html/css`, `app.component.spec.ts` |
| 2026-05-27 | Feature | Resumo percentual de gastos e economias ao lado do gráfico | `app.component.ts/html/css`, `app.component.spec.ts` |
| 2026-05-27 | Feature | Data/hora local em cada lançamento (`criadoEm`), exibida na lista ao lado do valor | `app.component.ts/html/css`, `planilha-storage.service.ts`, `data-hora-local.pipe.ts`, specs |
| 2026-05-27 | Feature | Inputs obrigatórios (descrição + valor); nome personalizado da planilha com persistência | `app.component.ts/html/css`, `planilha-storage.service.ts`, specs |
| 2026-05-27 | Docs | Troubleshooting: erro `<path> attribute d` no console (extensão do navegador, não Chart.js) | `docs/aprendizados-grafico-chartjs.md` |
| 2026-05-27 | Docs | Aprendizados e checklist do gráfico Chart.js + Angular | `docs/aprendizados-grafico-chartjs.md` |
| 2026-05-27 | Fix | Gráfico: init após layout (`afterNextRender`), destroy/recriação do canvas, labels únicas por tipo, `economias: null` no storage | `app.component.ts`, `planilha-storage.service.ts` |
| 2026-05-27 | Feature | Seção **Economias**: CRUD, desconta do saldo, agrupamento no gráfico com cores vibrantes, persistência | `app.component.ts/html/css`, `planilha-storage.service.ts`, specs |
| 2026-05-27 | Feature | Persistência em localStorage para entradas, saídas e nextId | `planilha-storage.service.ts`, `app.component.ts`, specs |
| 2026-05-27 | Docs | README alinhado com gráfico por categoria e agrupamento de ganhos/gastos | `planilha-financeira/README.md` |
| 2026-05-27 | Feature | Gráfico agrupa **gastos** por nome; cada categoria com cor distinta | `app.component.ts`, `app.component.html` |
| 2026-05-27 | Feature | Mesmo agrupamento por categoria aplicado aos **ganhos**; paleta verde para ganhos | `app.component.ts`, `app.component.spec.ts` |
| 2026-05-27 | Docs | Criação do arquivo de contexto para agentes | `CONTEXTO.md`, `.cursor/rules/atualizar-contexto.mdc` |

---

## Pendências / ideias (não implementado)

- Sincronização com API / nuvem
- Filtro por período no gráfico
- Separar gráficos de ganhos e gastos

---

## Checklist do agente (ao finalizar uma tarefa)

- [ ] Código compila e testes passam (`npm test` em `planilha-financeira/`)
- [x] **Histórico de funcionalidades** atualizado com data e resumo
- [x] **Funcionalidades atuais** / **Arquivos-chave** revisados se o comportamento mudou
- [x] Ler `planilha-financeira/docs/padroes-de-testes.md`; confirmar idioma pt-BR e cobertura mínima de 90% em cada métrica
- [x] Campo **Última atualização** no topo deste arquivo atualizado
