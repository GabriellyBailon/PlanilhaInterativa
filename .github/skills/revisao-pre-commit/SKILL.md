---
name: revisao-pre-commit
description: Revisar mudanças antes do commit, comparando documentação com o código, executando os testes unitários e avaliando riscos de segurança sem alterar o workspace.
argument-hint: "[escopo opcional, como feature ou arquivos]"
---

# Revisão pré-commit

Use esta skill quando pedirem uma revisão antes de criar um commit. O trabalho é somente de review: examine as mudanças pendentes, confronte documentação e comportamento, execute os testes unitários e faça uma análise de segurança estática. Não corrija apontamentos nem prepare ou crie commits sem pedido explícito separado.

## Processo

1. **Defina o escopo e preserve o workspace.**
   - Identifique o escopo indicado pelo usuário; sem indicação, revise todas as mudanças staged, unstaged e os arquivos novos relevantes.
   - Execute `git status --short`, `git diff --stat` e `git diff --cached --stat` antes de examinar alterações. Leia os diffs staged e unstaged e os arquivos novos necessários para compreender a mudança.
   - Trate alterações preexistentes como pertencentes ao usuário. Não descarte, sobrescreva, formate, mova, stage ou reverta arquivos.
   - Não faça commit, não instale dependências e não execute comandos destrutivos.
   - Se o escopo for ambíguo a ponto de impedir uma revisão confiável, peça esclarecimento antes de prosseguir.
2. **Revise a documentação contra o comportamento real.**
   - Leia a documentação relevante e confirme cada afirmação no código e, quando aplicável, nos testes. A documentação não é fonte de verdade.
   - Para fluxos de interface, acompanhe templates e componentes até domínio, serviços e persistência. Confira também rotas, mensagens, validações e estados vazios.
   - Compare funcionalidades descritas com ações que a interface realmente expõe; diferencie capacidades existentes apenas no modelo/serviço de funcionalidades disponíveis ao usuário.
   - Verifique regras, cálculos, campos persistidos, identificadores, formatos de dados, compatibilidade, comandos e links afetados.
   - Confira descrições de layout em diferentes breakpoints: por exemplo, um menu lateral no desktop pode se tornar uma barra superior em telas menores.
   - Classifique os achados como corretos, incompletos, contraditórios ou não documentados. Aponte os documentos e seções precisos. Não afirme cobertura completa se algum fluxo ficou fora do escopo.
3. **Execute os testes unitários.**
   - Use as dependências já instaladas e o runner do projeto. Neste repositório, o script de testes é `npm test` em `planilha-financeira/`; para uma execução finita, use `npm test -- --watch=false`.
   - Rode a suíte unitária completa antes do commit, além de testes específicos se a mudança justificar. Não substitua uma suíte solicitada por build, lint ou inspeção estática.
   - Não instale ferramentas ou dependências para contornar falhas. Se os testes não puderem rodar (por exemplo, navegador ausente), registre o comando, a falha e a limitação sem declarar sucesso.
   - Informe o resultado real, incluindo falhas e testes ignorados. Não altere testes para fazer a execução passar.
4. **Faça uma análise de segurança estática proporcional ao escopo.**
   - Siga dados controlados por usuário desde a entrada até os sinks e efeitos: renderização HTML/DOM, navegação/URLs, leitura de arquivos, parsing, persistência e chamadas externas.
   - Examine validação e normalização no limite apropriado, prevenção de XSS, exposição de dados sensíveis, segredos em código/configuração, tratamento de erros e permissões/autorização quando existirem backend ou operações protegidas.
   - Para armazenamento no navegador, identifique quais dados são persistidos e o risco de leitura por scripts da mesma origem; não classifique `localStorage` automaticamente como vulnerabilidade sem considerar os dados e o modelo de ameaça.
   - Considere dependências e configuração de deploy apenas quando estiverem no escopo ou forem relevantes às mudanças. Não alegue que headers, CSP ou dependências foram verificados se não foram.
   - Limite a análise ao código e ambiente autorizados. Não execute exploração, varredura contra terceiros, payloads operacionais, fuzzing de alvo externo nem testes destrutivos. Não revele valores de segredos encontrados; descreva somente o tipo e a localização.
   - Diferencie vulnerabilidades demonstradas, riscos condicionais e melhorias de defesa em profundidade. Se não encontrar problemas, declare apenas que nenhum problema relevante foi identificado no escopo revisado.
5. **Valide a higiene das mudanças.**
   - Execute `git diff --check` para detectar problemas de whitespace nos diffs disponíveis.
   - Confira links relativos e exemplos documentais modificados quando houver alterações em documentação.
   - Não reescreva nem revise o diff completo repetidamente após uma validação bem-sucedida; retorne aos trechos relevantes somente diante de falhas ou dúvidas concretas.
6. **Entregue o parecer sem modificar o workspace.**
   - Ordene os apontamentos por gravidade e impacto, separando bugs, lacunas documentais, riscos de segurança e melhorias opcionais.
   - Cada apontamento deve indicar arquivo e localização, evidência, impacto e recomendação. Não inclua especulação nem questões de estilo como defeitos.
   - Registre explicitamente o resultado dos testes e das verificações, o escopo de segurança coberto e qualquer limitação.
   - Encerre dizendo se as mudanças parecem prontas para commit ou quais itens devem ser resolvidos primeiro. Não faça o commit.

## Critérios de gravidade

- **CRÍTICO:** vulnerabilidade grave, exposição de informação sensível ou falha com comprometimento direto.
- **ALTO:** falha importante de segurança, integridade ou comportamento que bloqueie o uso seguro da mudança.
- **MÉDIO:** risco demonstrável, divergência funcional relevante ou documentação enganosa para o uso/manutenção.
- **BAIXO:** melhoria pontual de clareza, acessibilidade, robustez ou defesa em profundidade, sem impacto significativo demonstrado.

## Referências deste repositório

- `planilha-financeira/package.json` — scripts disponíveis; a suíte unitária é iniciada por `npm test`.
- `planilha-financeira/README.md` — instruções e funcionalidades para usuários.
- `CONTEXTO.md` — funcionalidades atuais, contratos, arquivos-chave e histórico técnico.
- `planilha-financeira/docs/arquitetura.md` — camadas e fluxos da aplicação.
- `planilha-financeira/src/app/` e respectivos testes — evidência do comportamento implementado.

Ao revisar uma funcionalidade, acompanhe seus templates e componentes até as funções de domínio e serviços de armazenamento ou arquivo. Por exemplo, não descreva uma capacidade como disponível na interface apenas porque existe método ou campo correspondente no modelo: confirme que há ação visível e fluxo ligado ao template.
