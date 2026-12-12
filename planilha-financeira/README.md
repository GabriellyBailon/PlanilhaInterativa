# Planejador de Finanças

Aplicação Angular para controle de entradas (ganhos), economias e saídas (gastos), com formatação em Real brasileiro, saldo e gráfico de pizza por categoria. Também inclui o gerenciamento de cartões de crédito e empréstimos, além de uma página de saúde financeira.

O menu alterna entre **Planilha**, **Cartões**, **Empréstimos**, **Simulador de empréstimos** e **Saúde financeira** e permite escolher o tema da interface: fica na lateral em telas maiores e no topo em telas menores.

### Tema da interface

- Escolha **Claro**, **Escuro** ou **Sistema** no menu. A opção **Sistema** acompanha a preferência de aparência do dispositivo e se atualiza quando ela mudar.
- O tema inicial é **Claro**. A última preferência escolhida é salva no navegador (`localStorage`) e restaurada ao abrir o aplicativo novamente.

## Funcionalidades

- Três áreas — **entradas**, **economias** e **saídas** — para adicionar, editar e remover lançamentos; cada área também pode ser apagada separadamente
- Descrição obrigatória e valor maior que zero. Valores digitados são formatados em **R$**, com duas casas decimais (pt-BR)
- Data e hora local exibidas em cada lançamento; ao editar, também é possível alterar a data e a hora
- **Saldo total** calculado como entradas menos saídas e economias
- **Resumo percentual** de gastos e economias em relação aos ganhos, com valores e barras; pode ser ocultado e sua preferência é salva
- **Gráfico de pizza — distribuição por categoria**
  - Entradas, economias e saídas são agrupadas separadamente por descrição; nomes iguais ignorando maiúsculas/minúsculas são somados
  - **Ganhos:** cada categoria de entrada com cor em tons de verde
  - **Economias:** paleta vibrante
  - **Gastos:** cada categoria de saída com cor distinta (paleta variada)
  - Legenda e tooltip identificam o tipo, a categoria e o valor em R$
- **Saldo total** com cores:
  - Verde: saldo positivo maior que R$ 100,00
  - Amarelo: saldo entre R$ 0,00 e R$ 100,00 (inclusive)
  - Vermelho: saldo negativo
- Ações para **limpar tudo** (lançamentos e nome da planilha), sempre com confirmação
- **Exportação e importação em CSV**
  - Exporta todos os registros das áreas de ganhos, gastos e economias
  - Aceita apenas arquivos `.csv`
  - Antes da importação, solicita confirmação para substituir os dados atuais
  - Valida os dados e mostra o erro com a referência da célula, por exemplo: `c2`

> Lançamentos, nome da planilha, preferência de exibição dos percentuais e preferência de tema são salvos automaticamente no navegador (`localStorage`). A preferência de tema usa a chave `planilha-financeira:theme`; ao recarregar a página, as preferências são restauradas no mesmo dispositivo.

O nome da planilha aceita até **80 caracteres**. Para exportar, informe um nome e tenha pelo menos um lançamento.

### Cartões de crédito

- Página em `/cartoes` para cadastrar um ou mais cartões (comece pelo primeiro)
- Cada cartão guarda **nome**, **limite**, **dia de vencimento** (1 a 31), **fatura atual** e compras parceladas
- O cadastro do cartão não pede uma fatura inicial; depois de salvar, um modal permite registrar as compras. Os dados do cartão continuam editáveis na página
- Quando o dia de vencimento é anterior ao dia atual do mês, ele recebe um destaque visual e uma indicação acessível de que a data já passou. Isso não representa o status de pagamento da fatura.
- Com mais de um cartão, alterne entre a **grade** (até três por linha, adaptável a telas menores) e a visualização **por nome**, que mostra um cartão selecionado por vez. É possível ordenar por **nome (A–Z)**, **maior fatura projetada** ou **maior limite**
- A cor do título é identificada pelo nome do cartão: Nubank/Nu em roxo; Itaú e Inter em laranja; Santander e Bradesco em vermelho; Banco do Brasil/Ourocard em amarelo; Mercado Pago em azul claro; PicPay em verde claro; Sofisa em azul-esverdeado; Caixa em azul; C6 em grafite; Neon em azul-arroxeado; Sicoob e Sicredi em verde. A identificação ignora maiúsculas e acentos; nomes não reconhecidos mantêm a cor padrão
- O resumo mostra **limite total**, **fatura total estimada** e **limite disponível**. A fatura estimada soma a fatura atual às parcelas que ainda vencem neste mês, calculadas em centavos; o limite disponível desconta a fatura atual e o saldo das parcelas ainda não quitadas
- Compras parceladas podem ser cadastradas com descrição, valor total, total de parcelas, parcela atual e indicação de que a parcela deste mês já foi paga. Essa opção se refere somente à parcela da compra, não ao pagamento da fatura inteira. O mês de referência é definido automaticamente no cadastro; a tela mostra quantas parcelas restam e a previsão de quitação. O cálculo considera que as parcelas seguem em dia. Compras antigas sem esses dados são carregadas como parcela 1, ainda não paga, usando a data de cadastro como referência quando disponível (ou o mês atual, se não houver data)
- Cada compra gera automaticamente uma saída na planilha principal pelo valor de uma parcela mensal, identificada como **Adicionado de Cartões**. Os lançamentos são vinculados à compra para evitar duplicações; remover a compra também remove sua saída vinculada
- Compras podem ser removidas com confirmação. Os dados do cartão podem ser atualizados; cartões podem ser excluídos e todos os cartões podem ser apagados, sempre com confirmação
- A tela de cartões não oferece cadastro ou gerenciamento de gastos avulsos; as compras parceladas cadastradas são sincronizadas automaticamente com a planilha
- Os cartões são salvos no navegador em uma chave separada da planilha (`cartoes-credito:v1`)

### Empréstimos

- Página em `/emprestimos` para cadastrar e acompanhar empréstimos
- No cadastro, informe o **valor inicial** do empréstimo, antes do IOF. O app mostra o **IOF estimado** separadamente e o **valor contratado com IOF**, usado como principal nos demais cálculos. Ao editar, o IOF é recalculado com o valor inicial e o prazo atualizados
- A estimativa de IOF é simplificada para pessoa física: `valor inicial × (0,38% + 0,0082% × min(parcelas × 30 dias, 365 dias))`. O informativo mostra a taxa efetiva e os dias considerados no cálculo. É uma estimativa, não uma cotação oficial da instituição financeira
- Cada empréstimo também guarda **credor/instituição**, **valor da parcela**, **quantidade de parcelas**, **parcelas pagas** e **dia de vencimento** (1 a 31). O credor é obrigatório e aceita até 80 caracteres; o valor inicial e a parcela devem ser maiores que zero, a quantidade de parcelas deve ser um inteiro positivo, parcelas pagas deve ficar entre zero e o total e o vencimento deve ser um inteiro entre 1 e 31
- Cada empréstimo com parcelas em aberto mantém automaticamente uma única saída na planilha pelo valor da parcela mensal, identificada como **Adicionado de Empréstimos**. Editar o empréstimo atualiza essa saída; quitar ou excluir o empréstimo a remove
- O resumo mostra valor inicial, IOF, valor contratado com IOF, saldo estimado das parcelas restantes e total mensal das parcelas em aberto. Cada empréstimo também mostra o total previsto ao final (valor da parcela × número total de parcelas), a diferença estimada em relação ao valor contratado com IOF e a taxa mensal efetiva implícita nas parcelas. A taxa não é estimada quando o total das parcelas é menor que o valor contratado com IOF
- O saldo é estimado multiplicando as parcelas restantes pelo valor mensal informado; juros futuros ou amortizações não são calculados separadamente. A taxa mensal é uma estimativa matemática baseada no valor contratado com IOF, no valor fixo da parcela e no número de parcelas, assumindo parcelas mensais iguais e a primeira no fim do primeiro mês
- O título do empréstimo usa a mesma identificação por nome e paleta de bancos reconhecidos descritas na seção de cartões; a identificação ignora caixa e acentos e nomes não reconhecidos mantêm a cor padrão
- Os controles de visualização e ordenação aparecem quando há pelo menos um empréstimo. É possível alternar entre grade e um empréstimo por vez e ordenar por credor (A–Z), maior saldo, maior parcela mensal em aberto ou maior valor contratado
- **Visualizar parcelas** abre um modal amplo com todas as parcelas, o mês de referência estimado, a situação (paga ou em aberto) e o saldo estimado após cada parcela. Como o empréstimo não guarda a data da primeira parcela, quando ainda há parcelas em aberto a primeira delas é estimada para o mês atual, com as já pagas nos meses anteriores; se o empréstimo estiver quitado, todas as parcelas ficam em meses anteriores. O modal pode ser fechado pelo botão ou pela tecla Esc
- **Simular adiantamento** abre um modal onde se escolhe antecipar as próximas parcelas ou as últimas (reduzindo o prazo) e a quantidade. A simulação mostra o valor estimado para pagar agora, as parcelas restantes, o total estimado após a antecipação e a economia estimada. A taxa mensal precisa ser estimável; taxa zero é aceita
- Para a parcela não paga do mês atual, a simulação considera o desconto proporcional aos dias entre hoje e o vencimento cadastrado. Se o vencimento já passou, essa parcela não recebe desconto; as parcelas seguintes mantêm os períodos mensais estimados
- O aviso de simulação é destacado no modal: os valores são estimativas baseadas nos dados informados, não uma proposta ou cotação de quitação; confirme o valor real com a instituição financeira. Simular não altera o empréstimo cadastrado
- Os campos de edição aparecem ao selecionar **Editar empréstimo**; a edição pode ser cancelada sem salvar. **Marcar parcela paga** avança o contador até o total de parcelas. Empréstimos podem ser removidos e todos os registros podem ser apagados, com confirmação nas exclusões
- Os empréstimos são salvos no navegador em uma chave separada dos cartões e da planilha (`emprestimos:v1`). Registros antigos sem os campos de IOF usam o valor contratado salvo como valor inicial; ao carregar, o app calcula o IOF e atualiza o valor contratado usado nos cálculos

### Simulador de empréstimos

- Página independente em `/simulador-emprestimos` para estimar um empréstimo sem cadastrá-lo nem alterar os dados existentes
- Informe o valor inicial antes do IOF, a parcela mensal, o total de parcelas, quantas já foram pagas e o dia de vencimento. A página estima o IOF, o valor financiado, o total das parcelas, os juros, o saldo restante e a taxa mensal efetiva quando calculável
- Também permite simular a antecipação das próximas ou das últimas parcelas, com quantidade configurável e estimativa de valor para antecipar, novo total e economia, usando as mesmas regras da simulação disponível nos empréstimos cadastrados
- Um aviso destacado deixa explícito que todos os valores são apenas simulações, não são proposta ou cotação oficial e devem ser confirmados com a instituição financeira. Simular não persiste dados

### Saúde financeira

- Página em `/saude-financeira` com checks independentes para economias, faturas previstas dos cartões e parcelas mensais em aberto dos empréstimos, comparados à renda registrada na planilha
- O percentual de cada indicador é calculado sobre o total das entradas. A fatura prevista soma a fatura atual às compras parceladas que vencem no mês; as parcelas de empréstimos incluem somente contratos ainda não quitados
- Usa como referências gerais economias de pelo menos 20% da renda e faturas e parcelas de empréstimos de até 30% cada. Esses limites são indicativos, não uma avaliação financeira personalizada
- Sem renda registrada, os percentuais não são calculados e os indicadores ficam sem avaliação; a página oferece um link para informar a renda na planilha

## Como usar a importação/exportação CSV

A planilha pode exportar e importar lançamentos em formato CSV para migração ou restauração.

### Estrutura do CSV

O arquivo exportado usa este formato em colunas agrupadas por área:

```csv
"=""Maio 2026""";;;;;;;;;;;
;Entradas;;;;Saídas;;;;Economias;;
;Descrição;Valor;Data de alteração;;Descrição;Valor;Data de alteração;;Descrição;Valor;Data de alteração
;Freela;R$ 200,00;15/10/2026 09:30:45;;Conta de Luz;R$ 150,00;15/10/2026 18:20:10;;Reserva;R$ 50,00;15/10/2026 07:05:30
```

- A primeira linha pode conter o nome da página; ele é exportado como texto para evitar que o Excel o converta em data
- Há uma seção para `Entradas`, `Saídas` e `Economias` em colunas agrupadas
- A importação também aceita CSV tabular com o cabeçalho, nesta ordem: `Area;Descricao;Valor;DataAlteracao`:

  ```csv
  Area;Descricao;Valor;DataAlteracao
  Entradas;Freela;R$ 200,00;15/10/2026 09:30:45
  Saídas;Conta de Luz;R$ 150,00;15/10/2026 18:20:10
  Economias;Reserva;R$ 50,00;15/10/2026 07:05:30
  ```

- Os arquivos exportados incluem assinatura UTF-8 para preservar acentos ao abrir no Excel
- Descrições que poderiam ser interpretadas como fórmulas por programas de planilha são exportadas como texto e preservadas ao reimportar o CSV no aplicativo
- `Area` aceita `Entradas` ou `Ganhos`, `Saídas` ou `Gastos`, e `Economias` (diferenças de acentuação e maiúsculas/minúsculas são normalizadas)
- `Descrição` é obrigatória e não pode ficar em branco
- `Valor` é obrigatório, deve ser maior que zero e aceita formato brasileiro, com vírgula decimal e prefixo `R$` opcional (por exemplo, `200,00` ou `R$ 200,00`); pontos são tratados como separadores de milhar
- `DataAlteracao` / `Data de alteração` é obrigatória. São aceitas datas ISO e datas brasileiras `dd/mm/aaaa`, com horário opcional (`HH:mm` ou `HH:mm:ss`); sem horário, usa-se meia-noite
- O CSV agrupado usa a primeira linha para o nome da planilha e a segunda para identificar as áreas. No formato tabular, o nome da planilha não é incluído
- A importação valida o arquivo inteiro antes de substituir os dados atuais; em caso de falha, os dados existentes permanecem
- O CSV não exporta os metadados de origem e vínculo usados pelos lançamentos automáticos de cartões e empréstimos. Ao reimportar, esses lançamentos perdem o selo e o vínculo; ao abrir a página de origem, uma nova saída vinculada pode ser criada para a mesma compra ou empréstimo.

### Importação

1. Clique em **Importar CSV**
2. Selecione um arquivo `.csv`
3. Confirme a substituição dos dados atuais
4. Se houver erro, a mensagem indica uma célula a conferir; no CSV tabular, as colunas são `A` área, `B` descrição, `C` valor e `D` data. No agrupado, erros de descrição apontam para a coluna correspondente; referências de valor/data podem não refletir a coluna da seção

### Exportação

1. Informe o nome da planilha e adicione pelo menos um registro em qualquer área
2. Clique em **Exportar CSV**
3. O arquivo será salvo com o nome da planilha e a data/hora atual no formato CSV agrupado

### Arquivo de exemplo

Você pode usar o exemplo em [docs/exemplo-planilha.csv](docs/exemplo-planilha.csv).

## Como executar

```bash
cd planilha-financeira
npm install
npm start
```

Abra [http://localhost:4200](http://localhost:4200) no navegador.

## Testes

```bash
npm test
```

## Build de produção

```bash
npm run build
```

## Documentação para desenvolvedores

- [Arquitetura da aplicação](docs/arquitetura.md): camadas, responsabilidades e principais fluxos de dados.
- [Padrões de testes](docs/padroes-de-testes.md): cobertura mínima de 90% por métrica, idioma pt-BR e revisão ao concluir implementações.
- Contexto técnico e histórico de mudanças para agentes de IA: [`../CONTEXTO.md`](../CONTEXTO.md) (na raiz do workspace).
- Skill para auditar e atualizar a documentação comparando-a com o código: [`../.github/skills/verificar-documentacao/SKILL.md`](../.github/skills/verificar-documentacao/SKILL.md).
