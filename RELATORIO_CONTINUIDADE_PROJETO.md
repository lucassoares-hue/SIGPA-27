# Relatório de Continuidade do Projeto — SIGPA

Data da auditoria: 30/10/2026. **Revisada em 11/12/2026** (ver seção 0). Método: leitura estática dos arquivos e histórico da sessão de desenvolvimento. Nenhum arquivo do sistema foi alterado, nenhum processo foi iniciado e nada foi gravado em sistemas externos.

**Legenda de evidência:** **[Comprovado]** = visto no código ou nos dados; **[Histórico]** = registrado na sessão de desenvolvimento, sem nova verificação nesta auditoria; **[Hipótese]** = inferência.

**Legenda de status:** IMPLEMENTADA = o código existe; não significa que foi testada. NÃO VERIFICADA = o código existe, mas nunca foi conferido em navegador após a última alteração.

---

## 0. Revisão de 11/12/2026

Reauditoria estática, sem alterar arquivos do sistema e sem chamar as APIs.

- **Nada mudou desde a auditoria anterior [Comprovado].** Últimas modificações: `script.js` em 21/10, `index.html` e `style.css` em 22/10 (cache `v=20261022a`). O conteúdo das seções 1 a 13 continua válido.
- **Conferido de novo [Comprovado]:** URLs das APIs nas linhas 2, 5 e 11 de `script.js`; `CONTATOS_API_URL` vazia (`script.js:17396`); login por GET com senha na URL (`script.js:19372`); sessão só em `localStorage` (`script.js:19404`); 149 usos de `innerHTML`; 13 botões `data-tab`; nenhum TODO/FIXME real (os "TODOS" encontrados são texto de comentário); sem `.git`; scripts de CDN sem `integrity`.
- **Sintaxe:** `script.js` compila sem erro (`node`, apenas parse, sem executar).
- **Tamanhos atuais:** `script.js` 19.476 linhas (cerca de 690 declarações `function`), `index.html` 4.168, `style.css` 9.697.
- **Achados novos**, incluídos na seção 9: H2 (id duplicado) e L4 (função e referência órfãs).
- **Continua sem verificação:** comportamento em navegador e respostas atuais das APIs. Nesta revisão nenhuma requisição externa foi feita.

---

## 1. Resumo executivo

O SIGPA (Sistema Integrado de Gestão da Produção de Avaliações, antes "Painel de Avaliações SGGE") é um dashboard web estático para acompanhar a produção de avaliações do Sistema GGE de Ensino: elaboração, validação, editorial, assinatura, envio à gráfica, banco de provas, guias e indicadores de qualidade.

- **Funcionalmente, o projeto está avançado:** 13 abas navegáveis, relatórios com PDF e ZIP, indicadores, gráficos com filtro cruzado.
- **O maior risco técnico é a falta de validação em navegador.** Desde o ajuste do Cronograma de Atividades, as entregas foram verificadas só por sintaxe e leitura de código. Isso inclui mudanças amplas, como os filtros de seleção múltipla em 10 seções.
- **O maior risco de segurança é a autenticação.** Ela só existe no navegador, a senha trafega na URL e as APIs de dados responderam sem credencial.
- **Não há controle de versão.** A pasta não é um repositório Git, e os únicos backups (`*.bak`) são de 01/09/2026.

---

## 2. Finalidade do sistema

Centralizar, a partir de planilhas Google, o estado de cada avaliação por módulo (M1 a M4), ano, tipo (AV1, AV2, 2º CHAM, REC-SEM, REC-FIM) e disciplina. Com isso, o sistema permite identificar atrasos, gerar relatórios de cobrança para elaboradores e coordenadores, consultar provas e guias e medir qualidade.

Usuários: equipe administrativa de avaliações, PCP, coordenadores (consumidores dos relatórios) e elaboradores (idem).

---

## 3. Tecnologias utilizadas

| Camada | Tecnologia | Evidência |
|---|---|---|
| Front-end | HTML, CSS e JavaScript puros, sem framework nem build | `index.html`, `style.css`, `script.js` |
| Back-end | Google Apps Script (Web Apps), código não versionado aqui, exceto contatos | `script.js:2`, `:5`, `:11` |
| Dados | Planilhas Google (BD_SGGE, BD_MACRO2: BD-QUALIDADE, PCP, GPA) | `script.js`, `RESUMO_TECNICO.md` |
| PDF/ZIP | html2canvas 1.4.1, jsPDF 2.5.1, JSZip 3.10.1, carregados do cdnjs no primeiro uso | `URL_LIB_*` em `script.js` |
| Execução local | `python -m http.server 5500` ou Live Server | `.claude/launch.json`, `README.md` |
| Publicação | GitHub Pages [Histórico] | citado nos requisitos do projeto |

Não há `package.json`, testes automatizados nem pipeline de CI [Comprovado].

---

## 4. Arquitetura

Aplicação de página única. Um único script concentra estado, cálculo e renderização.

- **Navegação:** `trocarAba(nomeAba)` alterna seções pelo atributo `hidden`; `renderAbaAtual()` renderiza só a aba ativa (`script.js:1254`).
- **Estado:** variáveis globais (`allRecords`, `filteredRecords`, `dadosQualidade`, `dadosPcp`, `dadosGPA`) e, por seção, os próprios elementos de filtro.
- **Filtros:**
  - seleção múltipla por `FiltroMultiplo`, que mantém o `<select>` original oculto como fonte do estado;
  - grupos de checkbox nos filtros avançados (`passaFiltroMultiplo`).
- **Relatórios:** HTML montado na área de impressão; o PDF passa por iframe, `montarDocumentoImpressaoRelatorio`, `paginarRelatorioPdf` e `gerarPdfRelatorioCobranca`.
- **Regras de negócio relevantes:** consolidação por blocos (`agruparTodosOsRegistrosProcessoEditorial`), dias úteis no Previsto vs. Realizado, dias corridos nos relatórios de pendências.

---

## 5. Estrutura de arquivos

```
index.html (4.168 linhas)    Toda a interface, inclusive modais
script.js  (19.476 linhas, 669 funções)    Toda a lógica
style.css  (9.698 linhas)    Todos os estilos
README.md                    Como executar localmente
RESUMO_TECNICO.md            Documentação técnica (10/09/2026, desatualizada)
apps-script/contatos-elaboradores.gs    API de contatos, não implantada
assets/                      Logos, favicon, ícones do menu e da interface
.claude/                     Configuração local das ferramentas
*.bak (3 arquivos)           Cópias de 01/09/2026, bem menores que os atuais
```

---

## 6. Mapeamento das páginas e funcionalidades

### Navegação (`data-tab`)

`geral` (Calendário), `resumo-producao`, `elaborador`, `coordenador` (1ª Validação), `sistema-gge` (Processo Editorial), `assinatura-coordenador`, `arte-finalizacao-envio`, `banco-provas`, `gpa`, `indicador-elaborador`, `indicador-coordenador`, `indicador-previsto-realizado`, `indicador-erros-avaliacoes`.

Sem botão próprio no menu: `cronograma-atividades` (botão no Resumo) e `indicador-segunda-validacao` (botão "2ª Validação" nos Indicadores do Coordenador). Os grupos "Processo de Produção" e "Indicadores do Processo" são expansíveis; no celular, o menu vira gaveta.

### Funcionalidades

| Funcionalidade | Objetivo e como funciona | Status | Limitações |
|---|---|---|---|
| Login | Valida por `AUTH_API_URL` e guarda o usuário em `localStorage` (`script.js:19372`, `:19384`) | IMPLEMENTADA, COM PROBLEMAS | Ver S1 e S2 |
| Calendário | Calendário mensal de aplicação, com versão mobile | IMPLEMENTADA | Filtros ainda de seleção única |
| Resumo da Produção | Cards de etapa, painel de análise com rosca e barras, progresso por módulo | NÃO VERIFICADA | Filtros múltiplos sem teste |
| Cronograma de Atividades | Cards da aba PCP e quadro "Anotação" | NÃO VERIFICADA | Layout vertical não conferido |
| Elaboração | Acompanhamento, relatórios geral e individual, PDFs em ZIP | NÃO VERIFICADA | Lote validado antes dos filtros múltiplos [Histórico] |
| Contatos e WhatsApp | Cadastro e envio assistido (`ContatosElaboradores`) | PARCIAL | `CONTATOS_API_URL` vazia (`script.js:17396`): só guarda localmente |
| 1ª Validação | Cards, tabela, filtro rápido | NÃO VERIFICADA | Altura do card corrigida sem conferência |
| Processo Editorial | Matriz por etapas e blocos | NÃO VERIFICADA | Ver limitação de filtros |
| Assinatura do Coordenador | Mesma estrutura da 1ª Validação | NÃO VERIFICADA | |
| Arte-finalização e Envio | 4 cards e acompanhamento | NÃO VERIFICADA | |
| Banco de Provas | Cards de módulos, depois tabela com links | NÃO VERIFICADA | Módulos sem dados dependem de aviso |
| GPA | Cards de módulos, depois tabela de guias | NÃO VERIFICADA | Sequência visual da barra acima do título não conferida |
| Indicadores — Elaborador | Indicadores, gráficos, relatório | NÃO VERIFICADA | |
| Indicadores — Coordenador | Indicadores, menu RELATÓRIOS | NÃO VERIFICADA | |
| Performance do Coordenador | Relatório original de desempenho | IMPLEMENTADA | Acesso mudou para o menu; filtros internos de seleção única, por decisão |
| Atividades Pendentes | Grupos por vencimento, checklist, PDF e ZIP | NÃO VERIFICADA | Checklist só em memória; ver P3 |
| Previsto vs. Realizado | Cards, gráficos, análise de causa raiz | NÃO VERIFICADA | |
| Erros de Avaliações | Cards por `tt_questao`, 6 gráficos cruzados, tabela, CSV | NÃO VERIFICADA | Valores do cálculo conferidos contra a base; tela não |
| Filtros de seleção múltipla | Componente único | PARCIAL | Faltam Calendário, Banco de Provas, GPA, Indicadores PE |

### Interface

Identidade: azul-marinho, azul institucional, branco e cinza-claro, com vermelho para destaques. Cabeçalho "📊 SIGPA — …", reduzido a "📊 SIGPA" no celular.

**Inconsistências identificadas:**
- Indicadores do Processo Editorial e Assinatura ainda usam botão de voltar no lugar do título SIGPA [Comprovado].
- O `<select>` de módulo do Banco de Provas e do GPA fica permanentemente oculto por CSS, mas continua no código [Comprovado].

---

## 7. Fluxo de dados e integrações

```
Planilhas Google → Apps Script (Web App, JSON) → fetch em script.js
  → allRecords / dadosQualidade / dadosPcp / dadosGPA
  → filteredRecords e filtros da seção → cálculo → renderização da aba ativa
```

| Fonte | Uso | Operação | Detalhe |
|---|---|---|---|
| `API_URL` (BD_SGGE) | Registros de produção (~1.078) | Leitura | Lenta (22 a 106 s) e com 404 intermitente [Histórico] |
| `API_MACRO2_URL` | `gpa`, `qualidade` (756 linhas), `pcp`, `updated_at` | Leitura | `carregarDadosMacro2` |
| `AUTH_API_URL` | Login | Leitura | Senha em parâmetro de URL |
| `CONTATOS_API_URL` | Contatos | Leitura e gravação | Não configurada |
| `localStorage` | Sessão do usuário e contatos locais | Gravação local | Não compartilhado |
| cdnjs | Bibliotecas de PDF/ZIP | Leitura | Sem internet, cai na impressão do navegador |

**Gravação em planilhas:** apenas a API de contatos, ainda desativada. O restante do sistema só lê.

**Riscos de inconsistência [Comprovado na base]:**
- 98 linhas do M3 com `tt_questao` vazio ou inválido, reduzindo o denominador do % de erros.
- 756 linhas para 656 provas distintas; a linha M3-AV2-8º-PORTUGUÊS aparece três vezes.
- `data_envio_grafica="1109"`, valor inválido em M3-AV2-8º-REDAÇÃO [Histórico].
- Todo o processamento depende de texto de planilha (nomes, datas `dd/mm/aaaa`). Valores fora do padrão são ignorados ou tratados como sem data.

---

## 8. Estado atual do desenvolvimento

**Última tarefa concluída [Comprovado]:** correção da altura do card "Pendentes de envio" (`style.css`, 22/10/2026), com cache `v=20261022a`.

**Sequência recente [Histórico]:** Cronograma, renomeação para SIGPA, cabeçalho, relatórios do coordenador, revisão tipográfica, filtros múltiplos, Banco de Provas, GPA, indicadores de Erros.

**Ponto de interrupção provável [Hipótese]:** não há tarefa quebrada no meio. O trabalho parou entre entregas pontuais, com a padronização de filtros incompleta e a validação acumulada pendente.

**TODO/FIXME:** nenhum marcador real no código [Comprovado].

**Incidente registrado [Histórico]:** em 21/10, um script de substituição gravou logs no início de `script.js`. O trecho foi removido e o início do arquivo foi conferido, mas sem comparação completa com uma versão anterior.

---

## 9. Problemas e riscos identificados

| ID | Prioridade | Problema | Arquivo e evidência | Impacto | Correção recomendada |
|---|---|---|---|---|---|
| S1 | CRÍTICA | Autenticação apenas no navegador; APIs de dados responderam sem credencial | `script.js:19404`; testes injetaram usuário no `localStorage` e os dados carregaram [Histórico] | Quem tiver as URLs lê os dados, sem login | Exigir token validado no Apps Script ou restringir o acesso |
| S2 | CRÍTICA | Senha enviada por GET na URL | `script.js:19372` | Exposição em histórico e logs | Enviar por POST e usar hash no servidor |
| O1 | CRÍTICA | Sem controle de versão | Pasta sem `.git`; `.bak` de 01/09 | Regressões irreversíveis | Iniciar repositório antes de novas alterações |
| Q1 | ALTA | Entregas acumuladas sem teste em navegador | Seções 6 e 8 | Falhas podem estar em produção | Executar o roteiro da Etapa 1 |
| P3 | ALTA | Linhas sem coordenador ficam fora do lote de PDFs | `gerarTodosPdfsAtivPend` | Pendências sem destinatário | Tratar na planilha; a tela informa a quantidade |
| A1 | MÉDIA | Código concentrado em arquivos muito grandes | `script.js`, 19.476 linhas | Alterações arriscadas | Dividir por seção, só com testes e versionamento |
| A2 | MÉDIA | Regras de filtro duplicadas por seção | `aplicarFiltros*` em `script.js` | Correções precisam ser repetidas | Consolidar gradualmente |
| D1 | MÉDIA | `tt_questao` ausente em 98 linhas | BD-QUALIDADE | % de erros do M3 superestimado | Preencher a planilha |
| D2 | MÉDIA | Performance da API principal | Diagnóstico anterior | Abertura lenta | Cache no Apps Script |
| H1 | MÉDIA | 149 usos de `innerHTML` | `script.js` | Risco de injeção se algum dado não for escapado | Auditar o escape com `escaparTextoSvg` |
| F1 | MÉDIA | Filtros ainda de seleção única | `script.js:1089`, `:3121`, `:3242`, `:14334` | Padrão incompleto | Concluir a fase |
| C1 | MÉDIA | Dependência de CDN sem verificação de integridade | `carregarScriptExterno` | Sem PDF em rede bloqueada | Hospedar localmente ou usar SRI |
| L1 | BAIXA | Código morto | `ICONES_MODULOS_BP[1..3]`, classes `pcr-kpi--cinza`, `.gpa-header-*`, `.pcr-check-*` antigas | Ruído | Remover |
| L2 | BAIXA | Documentação e comentários desatualizados | `RESUMO_TECNICO.md`, comentários "Painel de Avaliações SGGE" | Confusão | Atualizar |
| H2 | MÉDIA | `id="btnAbrirSegundaValidacaoIndCoord"` aparece duas vezes | `index.html:848` e `:939`; `script.js:230` usa `getElementById`, que só alcança o primeiro | O segundo botão nunca aparece nem recebe clique; se o cabeçalho visível for o do segundo, o acesso à 2ª Validação some | Conferir em navegador qual cabeçalho é exibido e remover o botão excedente ou dar-lhe outro id |
| L4 | BAIXA | `bpFiltroAnoTopo` não existe no HTML e `renderizarFiltroAnoBancoProvas` não é chamada | `script.js:501`, `:10558`; ausente em `index.html` | Nenhum erro hoje (função sem chamada); quebraria se fosse reativada | Remover junto com o código morto (3.1) |
| L3 | BAIXA | Arquivos `.bak` na raiz | Raiz do projeto | Podem ser publicados | Remover após versionar, com sua autorização |

---

## 10. Pendências

1. Validar em navegador todas as entregas desde o Cronograma, incluindo o botão duplicado H2.
2. Concluir filtros: Calendário, Banco de Provas, GPA, Indicadores PE.
3. Padronizar o cabeçalho em Indicadores PE e Assinatura, se desejado.
4. Implantar a API de contatos ou decidir mantê-la local.
5. Definir onde persistir o checklist das Atividades Pendentes.
6. Preencher `tt_questao` e revisar duplicidades da base.
7. Repetir o nome do coordenador nas páginas de continuação do PDF, se necessário.

---

## 11. Plano de continuidade priorizado

### ETAPA 1 — Recuperação e estabilização

| Atividade | Objetivo | Arquivos | Prioridade | Dependências | Resultado e critério de conclusão |
|---|---|---|---|---|---|
| 1.1 Versionar | Criar ponto de restauração | Todos | CRÍTICA | Sua autorização | Repositório com commit inicial; `.bak` e arquivos locais tratados |
| 1.2 Teste integral | Confirmar o que funciona | Todos | ALTA | 1.1 | Roteiro por seção executado, sem erro no console |
| 1.3 Corrigir falhas | Eliminar regressões | Conforme 1.2 | ALTA | 1.2 | Nenhuma falha crítica aberta |
| 1.4 Proteger a autenticação | Fechar S1 e S2 | Apps Script, `script.js` | CRÍTICA | Acesso ao código das APIs | Dados só com credencial válida; senha fora da URL |

### ETAPA 2 — Conclusão das funcionalidades

| Atividade | Objetivo | Arquivos | Prioridade | Dependências | Resultado e critério de conclusão |
|---|---|---|---|---|---|
| 2.1 Filtros restantes | Padrão único | `script.js`, `index.html` | MÉDIA | 1.2 | Nenhum filtro de categoria fora do padrão, salvo exceções decididas |
| 2.2 Contatos | Compartilhar cadastro | `.gs`, `script.js` | MÉDIA | Implantação sua | Contato salvo em um computador aparece em outro |
| 2.3 Persistência do checklist | Guardar marcações | A definir | MÉDIA | Decisão de local | Marcações preservadas após recarregar |

### ETAPA 3 — Melhorias técnicas e visuais

| Atividade | Objetivo | Arquivos | Prioridade | Dependências | Resultado e critério de conclusão |
|---|---|---|---|---|---|
| 3.1 Remover código morto | Reduzir ruído | `script.js`, `style.css` | BAIXA | 1.1 | Sem mudança de comportamento |
| 3.2 Atualizar documentação | Recuperar contexto futuro | `RESUMO_TECNICO.md` | BAIXA | 1.2 | Documento coerente com o sistema |
| 3.3 Auditar `innerHTML` | Reduzir risco | `script.js` | MÉDIA | 1.1 | Todo dado de planilha escapado |
| 3.4 Dividir o código | Facilitar manutenção | `script.js` | MÉDIA | 1.1, 1.2 | Mesmo comportamento em módulos menores |

### ETAPA 4 — Evolução do sistema

**Com evidência de previsão:** base de acompanhamento do checklist (estrutura `ChecklistAtivPend`) e envio assistido por WhatsApp com contatos compartilhados.

**Sugestões novas, sem evidência de previsão:** perfis de acesso por usuário, cache da API, testes automatizados das regras de cálculo.

---

## 12. Próxima tarefa recomendada

Criar o repositório Git com o estado atual (atividade 1.1), antes de qualquer alteração.

---

## 13. Informações necessárias para retomar o projeto

- Autorização para iniciar o Git e destino remoto (é o repositório do GitHub Pages?).
- Código-fonte dos Apps Scripts das APIs principal, de autenticação e BD_MACRO2 (não estão nesta pasta).
- Confirmação de qual versão está publicada hoje.
- Decisão sobre o local de persistência do checklist.
- Decisão sobre a implantação da API de contatos.
- Definição de quem pode acessar cada seção, se houver perfis.
