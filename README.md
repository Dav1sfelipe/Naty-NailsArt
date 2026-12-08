# NATYELLE NAIL DESIGNER

Site publico + painel administrativo (em construcao). React + Vite + TypeScript no frontend; Java 17 + Spring Boot 3 + PostgreSQL no backend.

## Status dos modulos
| Modulo | Estado |
|---|---|
| 1. Banco de dados (migrations) | Pronto e testado (42 verificacoes, PostgreSQL 16) |
| 2. Backend: autenticacao (Spring Security) | Escrito, **NAO testado** — rode `mvn test` |
| 3. Backend: endpoints publicos + CRUD admin de servicos, portfolio, estabelecimento + upload de fotos | Escrito, **NAO testado** — rode `mvn test` (clientes ficam no Modulo 4) |
| 4. Backend: agenda (clientes, agendamentos, conflitos, horarios, bloqueios, dashboard) | Escrito, **NAO testado** — rode `mvn test` (SQL nativo verificado no PostgreSQL) |
| 5. Frontend: site publico + login | Pronto e testado (51 testes + verificacao do arquivo de demonstracao) |
| 6. Frontend: painel administrativo (dashboard, agendamentos, calendario, clientes, servicos, portfolio, horarios, perfil) | Pronto; testado so contra API simulada (140 testes) e demo em memoria; **nao testado com o backend real** |

## Ver o site SEM terminal (versao de demonstracao)
Abra o arquivo **`visualizar/site-natyelle.html`**: duplo clique (abre no navegador) ou, no VSCode, instale a extensao
*Live Preview* (Microsoft), clique com o botao direito no arquivo e escolha *Show Preview*.
Ele e um arquivo unico (CSS, JavaScript e fontes embutidos) e nao precisa de internet, Node ou servidor.

Limites desta versao: usa DADOS DE EXEMPLO (marcados "(exemplo)"), sem fotos, endereco ou WhatsApp reais; O PAINEL funciona em memoria:
em /login entre com qualquer e-mail e senha. Tudo volta ao inicio ao recarregar e fotos enviadas ficam so no navegador.
No sistema real o painel usa o backend, o banco e a senha da administradora. Se voce alterar o codigo e quiser regenerar o arquivo: `cd frontend && npm install && npm run build:demo`.

## Pre-requisitos
- Node.js 20+ e npm
- Java 17+ e Maven 3.9+
- PostgreSQL 16 ou 17
- VSCode com as extensoes: *Extension Pack for Java*, *Spring Boot Extension Pack*, *ESLint* (opcional)

## 1. Banco de dados
Crie o usuario e os bancos (no `psql` como superusuario):

    CREATE USER natyelle WITH PASSWORD 'troque_esta_senha' CREATEDB;
    CREATE DATABASE natyelle_db OWNER natyelle;
    CREATE DATABASE natyelle_test OWNER natyelle;   -- usado apenas pelos testes (e APAGADO a cada execucao)

As tabelas sao criadas automaticamente pelo Flyway ao iniciar o backend (`backend/src/main/resources/db/migration`).
A migration `V3__dados_demonstracao.sql` contem dados de EXEMPLO; apague-a antes de publicar.
Teste opcional do schema (Linux/macOS/Git Bash): `PGPASSWORD=... ./database/test_schema.sh`

## 2. Backend
Variaveis de ambiente (nunca coloque senhas no codigo):

    DB_URL=jdbc:postgresql://localhost:5432/natyelle_db
    DB_USER=natyelle
    DB_PASSWORD=troque_esta_senha
    ADMIN_EMAIL=seu@email.com           # cria a administradora na 1a execucao
    ADMIN_PASSWORD=uma-senha-forte-com-10+-caracteres
    CORS_ORIGINS=http://localhost:5173
    COOKIE_SECURE=false                 # use true em producao (HTTPS)
    UPLOAD_DIR=./uploads                # fotos enviadas; em producao use uma pasta/volume persistente

Rodar: `cd backend && mvn spring-boot:run`  (API em http://localhost:8080)
Testes: `cd backend && mvn test`  (variaveis opcionais: TEST_DB_URL, TEST_DB_USER, TEST_DB_PASSWORD)

## 3. Frontend
    cd frontend
    npm install
    npm run dev      # http://localhost:5173
    npm test
    npm run build

O Vite encaminha `/api` para o backend em `localhost:8080` (mude com `VITE_BACKEND_URL`).
Com o backend no ar, o site le servicos, portfolio e dados do estabelecimento da API. Sem o backend, as paginas mostram erro de carregamento (esperado).
Dados de exemplo (migration V3) aparecem marcados como "(exemplo)".

## Regras do projeto
- Nao ha agendamento online para clientes; todos os agendamentos serao cadastrados pela profissional.
- Nenhum endereco, telefone ou foto e inventado: campos vazios mostram espacos reservados.

## API administrativa (Modulos 3 e 4) — todas exigem login; escrita exige token CSRF
| Recurso | Endpoints |
|---|---|
| Agendamentos | `GET/POST /api/admin/agendamentos` (filtros: de, ate, status, clienteId), `GET/PUT /{id}`, `PATCH /{id}/status` |
| Dashboard | `GET /api/admin/dashboard` |
| Horarios livres | `GET /api/admin/agenda/horarios-livres?data=AAAA-MM-DD&servicoId=` |
| Horarios de funcionamento | `GET/PUT /api/admin/horarios` |
| Bloqueios (folga, ferias) | `GET/POST /api/admin/bloqueios`, `DELETE /{id}` |
| Clientes | `GET/POST /api/admin/clientes`, `GET/PUT/DELETE /{id}` |
| Servicos, portfolio, estabelecimento, uploads | ver Modulo 3 |

Regras aplicadas no backend: fim = inicio + duracao do servico; so dentro do expediente e fora do intervalo; sem bloqueios; sem conflito com
atendimentos ativos (pendente, confirmado, concluido); cancelar libera o horario; atendimentos nao sao apagados (historico).
O banco tambem impede conflitos (exclusion constraint), mesmo com requisicoes simultaneas.
