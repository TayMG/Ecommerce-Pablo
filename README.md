# ObraViva

E-commerce de materiais de construção com curadoria de produtos, experiência de compra completa e interface responsiva.

> E-commerce WhatsApp-first: o carrinho é local (no navegador do visitante) e a compra, o frete e o pagamento são negociados pelo WhatsApp. Todo o conteúdo do site e o painel Super admin são servidos por um back-end próprio (Fastify + PostgreSQL).

## Visão geral

A ObraViva foi construída com uma identidade visual própria: verde-floresta, creme, sálvia e laranja, tipografia Manrope + Instrument Serif, bastante espaço em branco e uma navegação orientada à descoberta de produtos.

### Principais recursos

- **Home** com banner principal, faixa de benefícios, vitrine de categorias, catálogo com filtros e newsletter.
- **Catálogo** em `/catalogo` com busca no cabeçalho, seletor de tipo de material e grade de produtos.
- **Filtro por categoria** com atualização imediata da grade, contagem de produtos e estado preservado na URL.
- **Detalhes do produto** com galeria, preço e parcelamento, cálculo de frete estimado, especificações, avaliações, produtos relacionados e botão **Comprar pelo WhatsApp**.
- **Carrinho** persistente em `localStorage`, cupom `OBRA10` e progresso de frete grátis, com botão **Comprar pelo WhatsApp** que envia o resumo dos itens, quantidades, cupom, frete estimado e total para negociação direta.
- **Favoritos** persistentes e filtráveis em `/catalogo?favoritos=true`.
- **Busca com sugestões** de categorias e produtos no header.
- **Responsividade** completa, menus e drawers acessíveis, foco visível e suporte a `prefers-reduced-motion`.

## Tecnologias

- React 18
- TypeScript
- Vite
- React Router
- CSS Modules + tokens globais
- Lucide React
- Fontes locais (Manrope e Instrument Serif)

### Back-end

- Node.js 20+ (testado com Node 24)
- Fastify 5 (`@fastify/cookie`, `cors`, `helmet`, `compress`, `rate-limit`, `static`)
- PostgreSQL 16 (via Docker Compose)
- `pg` (pool de conexões) e `zod` (validação de payloads)
- Sessões com cookie HttpOnly + hash scrypt para senhas
- SSE (`/api/content/events`) + `LISTEN/NOTIFY` do PostgreSQL para sincronizar o conteúdo entre instâncias e navegadores em tempo real

## Integração com WhatsApp

Todo o conteúdo do site — incluindo o número do WhatsApp que recebe os pedidos — é editável pelo painel **Super admin** em `/admin`, fica salvo no servidor (PostgreSQL) e é sincronizado em tempo real para todos os visitantes.

- O número padrão é `5571992317872`, exibido como `+55 (71) 99231-7872`. Use apenas dígitos, com DDI + DDD + número.
- O botão do carrinho abre o WhatsApp com a lista completa de produtos, quantidades, cupom aplicado, frete estimado e total.
- O botão na página do produto abre o WhatsApp com o produto e a quantidade selecionada.
- As mensagens enviadas (abertura, encerramento, textos dos botões) também podem ser editadas no painel.
- Pagamento, frete, disponibilidade e entrega são combinados diretamente na conversa.

## Super admin (`/admin`)

Acesse `http://127.0.0.1:5173/admin` em desenvolvimento (ou `http://127.0.0.1:3000/admin` com o build de produção servido pela API) para gerenciar o site sem mexer em código.

- **Login inicial:** as credenciais iniciais são definidas **somente no arquivo de ambiente seguro** (`~/Desktop/.env`; no Windows com OneDrive, `%OneDrive%\Desktop\.env`): usuário em `ADMIN_USERNAME` e senha em `ADMIN_INITIAL_PASSWORD` (usada apenas na criação do primeiro admin). O painel avisa para trocar a senha em *Segurança e backup*; nenhuma senha fica escrita no código-fonte, no build ou no repositório.
- A sessão é um cookie `HttpOnly` + `SameSite=Strict`; a senha é validada no servidor com hash scrypt forte (`N=65536, r=8, p=1`). Ações administrativas também exigem token CSRF (double-submit) e origem confiável. Após 5 tentativas erradas o acesso é bloqueado por 5 minutos.
- **Visão geral:** resumo do catálogo, WhatsApp configurado, cupom e atalhos.
- **Produtos:** cadastrar, editar, duplicar e excluir produtos (nome, preço, oferta, categoria, imagem, descrição, destaques, especificações, selos e mais vendidos).
- **Categorias:** criar, editar e excluir categorias, com imagem e descrição.
- **WhatsApp e mensagens:** número que recebe os pedidos, texto exibido no site, textos dos botões e mensagens de carrinho/produto, com prévia da mensagem.
- **Página inicial:** banner (hero), benefícios, vitrine de categorias, textos do catálogo e newsletter.
- **Loja, cupom e frete:** código e percentual do cupom, frete grátis, valor e prazos de frete/retirada e parcelamento exibido.
- **Marca e contatos:** nome, logotipo, descrições, endereço, e-mail, horário e redes sociais.
- **Rodapé:** títulos das colunas, atendimento, direitos autorais e selos de pagamento.
- **Segurança e backup:** trocar a senha (mínimo de 12 caracteres, combinando letras e números; invalida todas as sessões antigas e emite uma nova sessão para o dispositivo atual), exportar/importar o conteúdo em JSON e restaurar o conteúdo padrão.

> **Sincronização:** ao clicar em salvar, o painel envia o conteúdo completo para `PUT /api/admin/content` com controle de revisão (concorrência otimista). Outra sessão que tenha salvo antes gera um novo envio automático sobre a revisão mais recente; falhas de rede ou validação aparecem em um aviso no topo do painel com opção de tentar novamente. O site público recebe a atualização por SSE e também revalida o conteúdo periodicamente (ETag/304). No servidor, cada instância recarrega o cache ao reconectar o `LISTEN` e a cada 15 segundos como rede de segurança contra notificações perdidas.

### API HTTP

| Método e rota | Acesso | Descrição |
| --- | --- | --- |
| `GET /api/health` | público | Estado da API e do banco |
| `GET /api/content` | público | Conteúdo atual + revisão (`ETag: "rev-N"`, suporta `If-None-Match` → 304) |
| `GET /api/content/events` | público | Fluxo SSE com atualizações do conteúdo em tempo real |
| `POST /api/newsletter` | público | Inscreve um e-mail na newsletter (idempotente) |
| `POST /api/admin/login` | público | Autentica o super admin e define o cookie de sessão |
| `POST /api/admin/logout` | público | Encerra a sessão atual |
| `GET /api/admin/session` | público | Informa se há sessão válida e se a senha inicial ainda está em uso |
| `PUT /api/admin/content` | admin | Salva o conteúdo (`{ baseRevision, content }`); 409 em conflito, 422 em validação |
| `POST /api/admin/content/reset` | admin | Restaura o conteúdo padrão de fábrica |
| `POST /api/admin/password` | admin | Troca a senha do super admin |

Erros seguem o formato `{ "error": { "code": "...", "message": "...", "details"?: [...] } }`. Há rate limit por IP em todas as rotas da API (mais restrito no login e na newsletter), validação de origem nas rotas administrativas, token CSRF nas ações do painel, respostas administrativas com `Cache-Control: no-store` e headers de segurança (`helmet`, CSP, HSTS quando `COOKIE_SECURE=true`, `no-referrer`, `frame-ancestors 'none'`). O logger redige cookies e tokens.

## Como rodar

```bash
npm install
# Crie o arquivo de segredos FORA do repositório (nunca commite este arquivo):
cp .env.example ~/Desktop/.env
# Edite ~/Desktop/.env e defina senhas fortes e únicas.
npm run dev
```

No Windows (PowerShell):

```powershell
npm install
Copy-Item .env.example "$([Environment]::GetFolderPath('Desktop'))\.env"
# Edite o .env da Área de Trabalho (ex.: OneDrive\Desktop\.env) e defina senhas fortes e únicas.
npm run dev
```

> O local padrão do arquivo é a **Área de Trabalho** (`~/Desktop/.env`; no Windows com OneDrive, `%OneDrive%\Desktop\.env`). Ordem de resolução: `OBRAVIVA_ENV_FILE`, `~/Desktop/.env`, `%OneDrive%\Desktop\.env`, `~/.obraviva/env/.env` (legado) e `.env` na raiz do projeto (fallback para outros desenvolvedores). O `.env` da raiz está no `.gitignore`; no repositório fica somente `.env.example` com placeholders. Ao usar a Área de Trabalho com OneDrive, lembre-se de que o arquivo pode ser sincronizado com a nuvem — se quiser isolamento total, use um caminho fora do OneDrive via `OBRAVIVA_ENV_FILE`.

O que acontece:

1. `npm run db:up` executa `docker compose --env-file <arquivo de ambiente> up -d --wait` e sobe o PostgreSQL 16 em `127.0.0.1:5433` (volume persistente `obra-viva_obraviva_pgdata`), sem credenciais padrão no compose.
2. A API (Fastify) espera o banco ficar pronto, aplica migrações pendentes, cria o admin inicial e o conteúdo padrão (tudo idempotente e seguro para várias instâncias).
3. O Vite sobe em `http://127.0.0.1:5173` com proxy de `/api` para `http://127.0.0.1:3000`.

- Site: `http://127.0.0.1:5173` (ou `http://localhost:5173`)
- Painel: `http://127.0.0.1:5173/admin` (use as credenciais definidas em `ADMIN_USERNAME` / `ADMIN_INITIAL_PASSWORD` no arquivo de ambiente)
- API: `http://127.0.0.1:3000/api/health`

> Em produção, acesse a API pelo IP configurado em `HOST` (por padrão `http://127.0.0.1:3000`). Se houver outro serviço ocupando `localhost:3000` via IPv6 na sua máquina, use `127.0.0.1`.

**Requisitos:** Node.js 20+ e Docker (com Docker Compose) para o PostgreSQL. Se já existir um PostgreSQL próprio, basta apontar `DATABASE_URL` no arquivo de ambiente e rodar `npm run dev:api` + `npm run dev:web` (ou os comandos de produção abaixo).

### Produção

```bash
npm ci
npm run build        # gera o seed, valida tipos, builda o front (dist/) e compila a API (server/dist/)
npm start            # inicia a API em http://HOST:PORT servindo também o dist/
```

- Variáveis principais no arquivo de ambiente seguro (Área de Trabalho, `~/Desktop/.env` / `%OneDrive%\Desktop\.env`, ou `OBRAVIVA_ENV_FILE`): `DATABASE_URL`, `PORT`, `HOST`, `PG_POOL_MAX`, `PG_STATEMENT_TIMEOUT_MS`, `PG_QUERY_TIMEOUT_MS`, `ADMIN_USERNAME`, `ADMIN_INITIAL_PASSWORD` (só vale na criação do admin; use uma senha forte), `SESSION_TTL_HOURS`, `COOKIE_SECURE=true` (com HTTPS), `TRUST_PROXY=true` (atrás de proxy reverso), `CORS_ORIGINS` (somente se o front ficar em outro domínio), `LOG_LEVEL` e `NODE_ENV=production`. O Docker Compose usa `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` e `POSTGRES_PORT` do mesmo arquivo.
- A API deve rodar atrás de HTTPS (Nginx, Caddy, Traefik ou load balancer, de preferência com HTTP/2 habilitado) com `COOKIE_SECURE=true`. Para escalar horizontalmente, várias instâncias da API podem usar o mesmo PostgreSQL: o cache do conteúdo é invalidado por `LISTEN/NOTIFY` e cada instância aceita conexões SSE.
- Para alta disponibilidade, rode a API com um gerenciador de processos que reinicie em falha (systemd, PM2 ou container com `restart: unless-stopped`) e use `GET /api/health` como healthcheck do proxy/balanceador. O navegador fecha o SSE ao sair da página (inclusive ao entrar no bfcache) e reconecta em `pageshow`; manter o proxy com HTTP/2 evita o limite de 6 conexões HTTP/1.1 por origem quando há várias abas abertas com SSE.
- Em produção, restrinja a leitura do arquivo de ambiente ao usuário do serviço, não o inclua em imagens/backups do repositório e troque a senha inicial do admin no primeiro acesso.
- Ajuste do pool: `PG_POOL_MAX` por instância (padrão 20). O `postgres` do compose já sobe com `max_connections=200`, `shared_buffers=256MB` e `wal_compression=on`. Queries têm `statement_timeout` no servidor (`PG_STATEMENT_TIMEOUT_MS`, padrão 15000 ms), `query_timeout` no cliente (`PG_QUERY_TIMEOUT_MS`, padrão 20000 ms) e limite de 30 s para transações ociosas. Para muitas instâncias da API, dimensione `PG_POOL_MAX` ou use um pooler (PgBouncer) para não esgotar `max_connections`.

#### Docker (recomendado)

O `Dockerfile` gera uma imagem enxuta (Node 22 Alpine, usuário sem privilégios, healthcheck em `/api/health`) e o `docker-compose.prod.yml` sobe **PostgreSQL + API + Caddy** com HTTPS automático e HTTP/2.

1. Aponte o DNS do domínio (registro `A`/`AAAA`) para o servidor e libere as portas 80 e 443.
2. No arquivo de ambiente seguro, além das variáveis acima, defina:
   - `DOMAIN` (ex.: `obraviva.com.br`) e `ACME_EMAIL` (e-mail do Let's Encrypt);
   - `DATABASE_URL_DOCKER` com host `postgres` (ex.: `postgres://usuario:senha@postgres:5432/banco`);
   - `COOKIE_SECURE=true` e `TRUST_PROXY=true` (o compose já força esses valores na API).
3. Suba a stack:

```bash
docker compose --env-file ~/Desktop/.env -f docker-compose.prod.yml up -d --build
docker compose --env-file ~/Desktop/.env -f docker-compose.prod.yml ps
curl -fsS https://SEU_DOMINIO/api/health
```

4. Acesse `https://SEU_DOMINIO/admin`, entre com o admin inicial e **troque a senha** em “Segurança e backup”.

Para atualizar: `git pull && docker compose --env-file ~/Desktop/.env -f docker-compose.prod.yml up -d --build`. O PostgreSQL não publica porta no host no compose de produção; o volume `obra-viva_obraviva_pgdata` preserva os dados entre atualizações.

Alternativas incluídas no repositório:
- `deploy/nginx/obraviva.conf`: Nginx com HTTPS/HTTP-2 e SSE sem buffer (se preferir Nginx ao Caddy).
- `deploy/systemd/obraviva-api.service`: API no host via systemd, com PostgreSQL em Docker (`docker-compose.yml`).

#### Usar Supabase (PostgreSQL gerenciado)

Dá para trocar o PostgreSQL local pelo Supabase sem mudar código: a aplicação só usa `DATABASE_URL`.

1. Crie um projeto em [supabase.com](https://supabase.com) (região São Paulo se o público for brasileiro).
2. Em **Project Settings → Database → Connection string**, copie a URI do **Session pooler** (porta `5432`) ou da conexão **Direct**. Evite o **Transaction pooler** (porta `6543`): ele não mantém sessão, então `LISTEN/NOTIFY` e `advisory locks` não funcionam de forma confiável.
3. No arquivo de ambiente seguro, defina:

```env
DATABASE_URL_SUPABASE=postgresql://postgres.<ref>:SENHA@aws-0-<regiao>.pooler.supabase.com:5432/postgres?sslmode=require
PG_POOL_MAX=10
```

4. Suba a API uma vez para aplicar as migrações e o seed automaticamente:

```bash
docker compose --env-file ~/Desktop/.env -f docker-compose.supabase.yml up -d --build
```

Se a API estiver rodando direto no host, basta iniciar com `DATABASE_URL` apontando para o Supabase (`npm start` ou `npm run dev:api`). O `docker-compose.supabase.yml` sobe somente API + Caddy, sem PostgreSQL local.

5. Confira em **Table Editor** as tabelas `site_content`, `admin_users`, `admin_sessions` e `newsletter_subscribers`; depois acesse `/admin` e troque a senha inicial.

Pontos de atenção:

- **SSL é obrigatório:** mantenha `?sslmode=require` na URI.
- **Plano free do Supabase pausa** o projeto após dias sem uso. Para loja no ar, use o plano Pro e ative os backups/PITR no painel.
- O pool abre `PG_POOL_MAX` conexões + 1 para o `LISTEN`; `10` é um bom valor para o Supabase.
- O backup embutido do Supabase fica em **Database → Backups**. O `npm run db:backup` deste repositório faz dump do container local; para o Supabase use o painel ou `pg_dump` apontando para a URI.
- Se usar o Transaction pooler, o site continua funcionando, mas a invalidação em tempo real cai para a revalidação de 15 s. Para o primeiro deploy (migrações), use Session pooler ou conexão direta.

### Banco de dados

O schema é intencionalmente enxuto para uma **vitrine**: `site_content` (conteúdo editável), `admin_users`, `admin_sessions` e `newsletter_subscribers`. Não há pedidos, histórico de compras nem dados de clientes — o fechamento e o pagamento acontecem no WhatsApp.

- **Leituras não vão ao banco a cada visita:** a API mantém o conteúdo em memória e invalida por `LISTEN/NOTIFY`, com revalidação a cada 15 s. O PostgreSQL só é consultado na inicialização, nas escritas do admin e no login.
- **Escritas do admin** usam concorrência otimista (`revision`); duas abas editando ao mesmo tempo recebem `409` e reenviam sem sobrescrever.
- **Índices e autovacuum** são ajustados na migração `002_performance.sql` (sessões, newsletter e a linha única de conteúdo).
- **Timeouts** no servidor e no cliente impedem que uma consulta presa derrube a API; o pool tem limite de transações ociosas.
- **Backup lógico** com retenção:

```bash
npm run db:backup                 # gera ~/.obraviva/backups/obraviva-<data>.dump
OBRAVIVA_BACKUP_KEEP=30 npm run db:backup
```

Agende no cron (diário, 03:00) e mantenha uma cópia fora do servidor:

```cron
0 3 * * * cd /opt/obraviva && /usr/bin/npm run db:backup >> /var/log/obraviva-backup.log 2>&1
```

Restauração (com a API parada):

```bash
docker exec -i obraviva-postgres pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists < obraviva-AAAA-MM-DD.dump
```

Para um e-commerce de vitrine, uma instância da API já atende milhares de visitas/dia com folga; o gargalo real seria o proxy/HTTPS, não o banco. Se o tráfego crescer muito, escale horizontalmente a API (o cache é invalidado por `NOTIFY` entre instâncias) e mantenha o PostgreSQL com uma única instância + backups.

### Scripts

| Script | Descrição |
| --- | --- |
| `npm run dev` | Sobe o PostgreSQL, a API e o Vite juntos (desenvolvimento) |
| `npm run dev:api` | Sobe apenas a API com recarga automática |
| `npm run dev:web` | Sobe apenas o Vite |
| `npm run db:up` / `npm run db:down` | Sobe/derruba o PostgreSQL do Docker Compose |
| `npm run db:backup` | Gera backup compactado do PostgreSQL (retenção configurável) |
| `npm run build` | Valida tipos, gera o build do front-end e compila a API |
| `npm start` | Inicia a API compilada (`server/dist/index.js`) servindo o `dist/` |
| `npm run preview` | Pré-visualiza o build de produção com o proxy para a API |
| `npm run typecheck` | Verifica os tipos do front-end e do back-end |
| `npm run seed:generate` | Regenera `server/seed/default-content.json` a partir de `src/data/defaultContent.ts` |

### Variáveis de ambiente

Copie `.env.example` para a Área de Trabalho (`~/Desktop/.env`; no Windows com OneDrive, `%OneDrive%\Desktop\.env`) — fora do repositório — ou para o caminho indicado por `OBRAVIVA_ENV_FILE`, e preencha com segredos reais. O `.env.example` contém apenas placeholders e pode ser versionado. O `docker-compose.yml` exige `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` e usa `POSTGRES_PORT` (5433 por padrão, para não conflitar com um PostgreSQL já existente na 5432) — não há mais usuário/senha padrão embutidos. O Postgres fica exposto somente em `127.0.0.1`.

Variáveis aceitas: `NODE_ENV`, `PORT`, `HOST`, `LOG_LEVEL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `DATABASE_URL`, `PG_POOL_MAX`, `PG_STATEMENT_TIMEOUT_MS`, `PG_QUERY_TIMEOUT_MS`, `ADMIN_USERNAME`, `ADMIN_INITIAL_PASSWORD`, `SESSION_TTL_HOURS`, `COOKIE_SECURE`, `TRUST_PROXY`, `CORS_ORIGINS` e `OBRAVIVA_ENV_FILE`. A API valida tudo com Zod na inicialização e não sobe com configuração inválida.

## Estrutura

```
obra-viva/
├─ public/
│  └─ favicon.svg
├─ server/
│  ├─ migrations/
│  │  ├─ 001_initial.sql    # admin_users, admin_sessions, site_content, newsletter_subscribers
│  │  └─ 002_performance.sql # índices, autovacuum e estatísticas
│  ├─ scripts/
│  │  ├─ generate-seed.ts   # gera o seed a partir do conteúdo padrão do front
│  │  ├─ db.mjs             # docker compose usando o .env externo seguro
│  │  └─ backup.mjs         # pg_dump com retenção de backups
│  ├─ seed/
│  │  └─ default-content.json
│  └─ src/
│     ├─ config/
│     │  ├─ env.ts          # variáveis de ambiente validadas com zod
│     │  └─ envFile.ts      # resolve o .env da Área de Trabalho (ou OBRAVIVA_ENV_FILE)
│     ├─ db/                # pool, migrações com advisory lock, seed
│     ├─ domain/            # schemas de conteúdo, ContentService (cache + LISTEN/NOTIFY), AuthService
│     ├─ lib/               # senhas (scrypt), tokens, erros, SSE, logger
│     ├─ routes/            # health, content, auth, newsletter, guards (sessão, origem, CSRF)
│     ├─ types/             # augmentação do FastifyRequest
│     ├─ app.ts             # montagem do Fastify (plugins, rotas, erros, estáticos)
│     └─ index.ts           # inicialização, shutdown gracioso
├─ src/
│  ├─ api/client.ts         # cliente HTTP do front (erros tipados, credenciais same-origin)
│  ├─ assets/
│  │  ├─ fonts/          # Manrope e Instrument Serif
│  │  └─ images/         # Fotos locais de produtos e editoriais
│  ├─ admin/             # Painel Super admin (/admin)
│  ├─ components/        # Header, Hero, busca, cards, filtros, footer, toast...
│  ├─ context/           # SiteContext (conteúdo via API/SSE) e ShopContext (carrinho/favoritos)
│  ├─ data/              # Conteúdo padrão, catálogo inicial e imagens do projeto
│  ├─ hooks/             # useClickOutside, useBodyScrollLock
│  ├─ pages/             # Home, ProductDetails, Cart, NotFound
│  ├─ styles/            # Tokens e estilos globais
│  ├─ types/             # Tipagens compartilhadas
│  ├─ utils/             # Catálogo, WhatsApp, formatação de preço e texto
│  ├─ App.tsx
│  └─ main.tsx
├─ deploy/
│  ├─ Caddyfile            # HTTPS automático + HTTP/2 (produção)
│  ├─ nginx/               # alternativa com Nginx
│  └─ systemd/             # alternativa sem container para a API
├─ Dockerfile
├─ docker-compose.yml          # desenvolvimento (PostgreSQL em 127.0.0.1:5433)
├─ docker-compose.prod.yml     # produção: PostgreSQL + API + Caddy
├─ docker-compose.supabase.yml # produção com Supabase (API + Caddy)
├─ .env.example
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

## Conteúdo padrão

- 11 produtos em 6 categorias: Ferramentas, Iluminação, Hidráulica, Pisos e Revestimentos, Tintas e Pintura, Materiais de Construção.
- A rota `/` exibe a home completa (hero, benefícios, vitrine de categorias, catálogo e newsletter); `/catalogo` fica focada na listagem, com filtros via URL (`categoria`, `q`, `ofertas` e `favoritos`).
- Cupom de desconto padrão: **OBRA10** (10% no subtotal).
- Frete grátis a partir de **R$ 399**; frete padrão de **R$ 29,90**.
- Todos esses valores podem ser alterados no painel `/admin`.
- O carrinho e os favoritos são salvos localmente no navegador.
- Frete e valores são estimativas de vitrine; a confirmação acontece pelo WhatsApp.

## Créditos de imagens

Fotos de produto e ambientação obtidas no [Unsplash](https://unsplash.com), sob a [Unsplash License](https://unsplash.com/license):

- `hero-house.jpg` — [Unsplash](https://unsplash.com/photos/1600585154340-be6161a56a0c)
- `drill.jpg` — [Unsplash](https://unsplash.com/photos/1572981779307-38b8cabb2407)
- `hammer.jpg` — [Unsplash](https://unsplash.com/photos/1586864387967-d02ef85d93e8)
- `tool-kit.jpg` — [Unsplash](https://unsplash.com/photos/1530124566582-a618bc2615dc)
- `pendant-gold.jpg` — [Unsplash](https://unsplash.com/photos/1540932239986-30128078f3c5)
- `pendant-white.jpg` — [Unsplash](https://unsplash.com/photos/1524484485831-a92ffc0de03f)
- `wood-floor.jpg` — [Unsplash](https://unsplash.com/photos/1581858726788-75bc0f6a952d)
- `paint.jpg` — [Unsplash](https://unsplash.com/photos/1562259949-e8e7689d7828)
- `living-room.jpg` — [Unsplash](https://unsplash.com/photos/1600607687939-ce8a6c25118c)
- `dining-room.jpg` — [Unsplash](https://unsplash.com/photos/1600607687920-4e2a09cf159d)
- `bathroom.jpg` — [Unsplash](https://unsplash.com/photos/1620626011761-996317b8d101)
- `construction-site.jpg` — [Unsplash](https://unsplash.com/photos/1517581177682-a085bb7ffb15)
- `plans.jpg` — [Unsplash](https://unsplash.com/photos/1503387762-592deb58ef4e)

Imagens do [Wikimedia Commons](https://commons.wikimedia.org):

- `faucet.jpg` — “Grohe kitchen faucet veris 1” por Flickr user “highfithome”, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Grohe_kitchen_faucet_veris_1.jpg).
- `shower.jpg` — “High speed shower filtered” por JovanCormac, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:High_speed_shower_filtered.jpg).
- `marble.jpg` — “Marble Kymi Euboea Greece” por Jebulon, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Marble_Kymi_Euboea_Greece.jpg).
- `concrete.jpg` — “Grey spotted speckled clean seamless concrete building wall texture” por Sisters.seamless, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Grey_spotted_speckled_clean_seamless_concrete_building_wall_texture.jpg).

As imagens da Wikimedia Commons foram mantidas sem alterações além de redimensionamento/recorte para uso no layout. Consulte os links originais para os termos completos de cada licença.

## Observações

- O catálogo, o conteúdo do site e o painel admin vivem no back-end (API + PostgreSQL); o carrinho, os favoritos e o cupom aplicado ficam no navegador do visitante. A finalização do pedido acontece pelo WhatsApp.
- Enquanto o conteúdo não chega do servidor, o site usa o conteúdo padrão de fábrica; ao conectar, recebe a versão salva e passa a acompanhar atualizações em tempo real.
- Nomes de marcas e produtos são usados apenas para fins ilustrativos.
- O layout foi desenhado para desktop, tablet e mobile.
