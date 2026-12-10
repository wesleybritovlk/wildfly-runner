# Changelog

Todas as mudanças relevantes do WildFly Runner estão documentadas aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as datas são as dos commits.

## Versionamento

As versões têm 3 números, `MAJOR.MINOR.PATCH`:

| Número | Sobe quando | Exemplo |
|---|---|---|
| `MAJOR` (`X.0.0`) | há uma mudança estrutural completa | reescrever a arquitetura do projeto |
| `MINOR` (`0.X.0`) | entram funcionalidades novas | os comandos `wf log` e `wf cli` |
| `PATCH` (`0.0.X`) | há correções e melhorias em algo que já existia | a listagem de profiles Maven que travava |

Mudanças que renomeiam ou removem um comando continuam sendo `MINOR` ou `PATCH`, e não `MAJOR`, se não alteram a estrutura do projeto. Elas são sempre destacadas no topo da release e neste arquivo.

As versões anteriores à 1.1.0 foram publicadas antes dessa regra e **não foram renumeradas**. Por isso a 1.0.3 e a 1.0.4 trazem funcionalidades, mas só subiram o `PATCH`.

## [1.1.0] - 2026-12-10

### Mudanças que quebram compatibilidade

- O comando `wf deploy` agora é `wf build`. O comportamento é o mesmo (compila e gera o package). Não há alias: `wf deploy` mostra só a ajuda. Atualize scripts e atalhos.

### Adicionado

- `wf log [nome]` (alias `wf tail`): log da instância em execução, ao vivo e colorido pela linha inteira por nível (`ERROR`/`FATAL` vermelho, `WARN` amarelo, `INFO` sem cor, `DEBUG`/`TRACE` cinza). `Ctrl-N` abre o histórico navegável com busca (`?`, `/`, `n`, `N`, `&`), `F` volta ao vivo, `q` e `Ctrl-C` saem.
- `wf cli [nome]`: abre o `jboss-cli` conectado à instância em execução, na porta `9990 + offset`.
- Seleção da instância em execução por número ou nome, com cabeçalho (projeto, porta e modo `RUN`/`WATCH`) e validação de entrada.

### Corrigido

- `wf profiles` e a escolha de profiles do `wf build` podiam ficar parados sem mostrar nada. Agora não rodam `clean`, usam limite de tempo (`WF_MVN_TIMEOUT`, padrão 90 s), mostram o tempo decorrido e, se o `mvn` falhar, listam os profiles direto dos `pom.xml`.
- `wf profiles` agora usa o `JAVA_HOME` do projeto.

### Documentação

- README e ajuda do `wf` atualizados com os comandos novos e com o `wf build`.

## [1.0.4] - 2026-04-09

### Adicionado

- Variáveis de contexto da execução exportadas para o ambiente (`WF_PROJECT_DIR`, `WF_OFFSET`, `WF_RUNTIME_DIR`, `WF_HTTP_PORT`, `WF_DEBUG_PORT`).
- Comentários nos arquivos de configuração de JVM (`java-opts`).

### Alterado

- Pasta de logs renomeada para `logs/<porta>`.
- Gerenciamento de logs e execução do engine mais estáveis.

## [1.0.3] - 2026-03-12

### Adicionado

- O compilador do Maven passa a usar o `javac` do Java definido no projeto (`-Dmaven.compiler.fork=true`).

## [1.0.2.hotfix] - 2026-03-10

### Corrigido

- `wf status` com caminhos baseados no UID do usuário e detecção do modo de execução (`RUN`/`WATCH`).

## [1.0.1.hotfix] - 2026-03-10

### Corrigido

- Caminhos exibidos normalizados e saídas padronizadas com `printf`.

## [1.0.0] - 2026-03-09

Primeira versão.

### Adicionado

- Gerenciamento de projetos: `wf init`, `list`, `status`, `update` e `remove`.
- `wf run` para compilar e rodar o servidor, com `-d` (debug), `-t` (testes) e `-f` (rápido, sem recompilar).
- `wf watch`: hot sync da interface e hot reload de Java.
- `wf deploy` (hoje `wf build`) para compilar e gerar o package, e `wf profiles` para os profiles Maven.
- Gerenciamento de engines (`wf engine list`, `install` e `remove`) para WildFly e Maven.
- Cada projeto roda em uma pasta temporária isolada em `/tmp`.
- Script de instalação (`install.sh`), templates de configuração e README.

[1.1.0]: https://github.com/wesleybritovlk/wildfly-runner/compare/v1.0.4...1.1.0
[1.0.4]: https://github.com/wesleybritovlk/wildfly-runner/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/wesleybritovlk/wildfly-runner/compare/v1.0.2.hotfix...v1.0.3
[1.0.2.hotfix]: https://github.com/wesleybritovlk/wildfly-runner/compare/v1.0.1.hotfix...v1.0.2.hotfix
[1.0.1.hotfix]: https://github.com/wesleybritovlk/wildfly-runner/compare/v1.0.0...v1.0.1.hotfix
[1.0.0]: https://github.com/wesleybritovlk/wildfly-runner/releases/tag/v1.0.0
