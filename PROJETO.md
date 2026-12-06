# EstoqueVivo: SaaS de estoque e validade com automação

## 1. A ideia

Um sistema web (SaaS, por assinatura) para mercados, farmácias, restaurantes, padarias, pet shops, clínicas e depósitos que:

- controla **quanto** tem de cada produto (estoque);
- controla **até quando** cada lote pode ser usado (validade);
- **trabalha sozinho** em boa parte do tempo: avisa, sugere e prepara as tarefas para o usuário só confirmar.

**Problema:** produto vence na prateleira (prejuízo), falta produto na hora errada, e controle em planilha ou caderno dá erro.

**Proposta de valor:** "Nunca mais perca produto vencido nem fique sem estoque. O sistema avisa antes."

### O que é automático

| Automação | Como funciona |
|---|---|
| Alerta de vencimento | Tarefa diária verifica os lotes e avisa com 30, 15, 7 e 1 dia(s) de antecedência (o usuário configura os prazos) por e-mail, WhatsApp ou Telegram |
| Saída por FEFO | Na baixa de estoque, o sistema tira automaticamente do lote que vence primeiro (First Expire, First Out) |
| Estoque mínimo inteligente | Calcula o consumo médio diário e o prazo do fornecedor e define sozinho o ponto de reposição |
| Lista de compras automática | Gera toda semana a lista do que comprar e quanto comprar, pronta para enviar ao fornecedor |
| Entrada por nota fiscal | Upload do XML da NF-e cria produtos e lotes e soma o estoque sem digitação |
| Leitura por código de barras | Pela câmera do celular, o produto é identificado e o formulário já vem preenchido |
| Leitura da validade por foto (opcional, com IA) | Tira foto da embalagem e a IA extrai lote e data de validade |
| Sugestão de ação | Produto perto de vencer: sugere promoção, doação ou transferência entre filiais |
| Baixa automática de vencidos | No dia seguinte ao vencimento, o lote vai para "perda" e entra no relatório de prejuízo |
| Relatório semanal | Resumo por e-mail toda segunda: perdas, itens críticos e economia gerada |

## 2. Funcionalidades por fase

### MVP (fase 1, de 4 a 6 semanas)
- Cadastro e login, com uma empresa por conta (multi-tenant)
- Produtos (nome, código de barras, categoria, unidade, estoque mínimo)
- Lotes (quantidade, data de validade, custo, local)
- Entradas e saídas, com FEFO automático
- Painel: vencendo em 7, 15 e 30 dias, abaixo do mínimo e valor parado em estoque
- Alerta diário por e-mail
- Leitor de código de barras pela câmera

### Fase 2
- Importação de XML da NF-e
- WhatsApp e Telegram
- Ponto de reposição automático e lista de compras
- Vários usuários com permissões (dono, gerente, operador)
- Várias filiais ou depósitos

### Fase 3
- Cobrança por assinatura (Stripe, Mercado Pago ou Asaas)
- Leitura de validade por foto com IA
- App instalável (PWA) com funcionamento offline
- API pública e integração com PDV ou ERP

## 3. Stack recomendada

| Camada | Tecnologia |
|---|---|
| Front + back | **Next.js 15** (App Router) + **TypeScript** |
| Interface | Tailwind CSS + shadcn/ui + Recharts |
| Banco de dados | **PostgreSQL** (Supabase ou Neon) + **Prisma** ORM |
| Login | Auth.js (NextAuth) ou Clerk |
| Tarefas agendadas | Vercel Cron ou Inngest (para as automações diárias e semanais) |
| E-mail | Resend + React Email |
| WhatsApp | Z-API, Evolution API ou Twilio |
| Código de barras | `@zxing/browser` ou `html5-qrcode` |
| NF-e | `fast-xml-parser` |
| Validação | Zod |
| Pagamento | Stripe, Mercado Pago ou Asaas |
| Deploy | Vercel + Supabase |

## 4. Modelo de dados (Prisma)

```prisma
model Organization {
  id           String   @id @default(cuid())
  name         String
  plan         Plan     @default(FREE)
  alertDays    Int[]    @default([30, 15, 7, 1])
  createdAt    DateTime @default(now())
  members      Membership[]
  products     Product[]
  locations    Location[]
  suppliers    Supplier[]
  alerts       Alert[]
}

model User {
  id          String   @id @default(cuid())
  name        String?
  email       String   @unique
  phone       String?
  memberships Membership[]
}

model Membership {
  id     String @id @default(cuid())
  role   Role   @default(OPERATOR)
  userId String
  orgId  String
  user   User         @relation(fields: [userId], references: [id])
  org    Organization @relation(fields: [orgId], references: [id])
  @@unique([userId, orgId])
}

model Product {
  id            String   @id @default(cuid())
  orgId         String
  name          String
  barcode       String?
  category      String?
  unit          String   @default("un")
  minStock      Decimal  @default(0)
  autoMinStock  Boolean  @default(true)
  leadTimeDays  Int      @default(7)
  supplierId    String?
  org           Organization @relation(fields: [orgId], references: [id])
  supplier      Supplier?    @relation(fields: [supplierId], references: [id])
  lots          Lot[]
  movements     Movement[]
  @@unique([orgId, barcode])
  @@index([orgId])
}

model Lot {
  id          String    @id @default(cuid())
  productId   String
  locationId  String?
  code        String?
  quantity    Decimal
  unitCost    Decimal?
  expiresAt   DateTime?
  status      LotStatus @default(ACTIVE)
  createdAt   DateTime  @default(now())
  product     Product   @relation(fields: [productId], references: [id])
  location    Location? @relation(fields: [locationId], references: [id])
  movements   Movement[]
  @@index([expiresAt])
}

model Movement {
  id        String       @id @default(cuid())
  productId String
  lotId     String?
  type      MovementType
  quantity  Decimal
  reason    String?
  userId    String?
  createdAt DateTime     @default(now())
  product   Product      @relation(fields: [productId], references: [id])
  lot       Lot?         @relation(fields: [lotId], references: [id])
}

model Location { id String @id @default(cuid()) orgId String name String org Organization @relation(fields: [orgId], references: [id]) lots Lot[] }
model Supplier { id String @id @default(cuid()) orgId String name String phone String? email String? org Organization @relation(fields: [orgId], references: [id]) products Product[] }

model Alert {
  id        String    @id @default(cuid())
  orgId     String
  type      AlertType
  message   String
  refId     String?
  readAt    DateTime?
  createdAt DateTime  @default(now())
  org       Organization @relation(fields: [orgId], references: [id])
}

enum Role         { OWNER MANAGER OPERATOR }
enum Plan         { FREE PRO BUSINESS }
enum LotStatus    { ACTIVE EMPTY EXPIRED }
enum MovementType { IN OUT ADJUST LOSS TRANSFER }
enum AlertType    { EXPIRING EXPIRED LOW_STOCK REORDER }
```

## 5. Estrutura de pastas

```
estoque-saas/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── (auth)/login/page.tsx
│   │   ├── (auth)/cadastro/page.tsx
│   │   ├── (app)/dashboard/page.tsx
│   │   ├── (app)/produtos/page.tsx
│   │   ├── (app)/produtos/[id]/page.tsx
│   │   ├── (app)/entrada/page.tsx        # entrada manual, por scanner ou por XML
│   │   ├── (app)/saida/page.tsx          # baixa com FEFO
│   │   ├── (app)/validades/page.tsx      # linha do tempo de vencimentos
│   │   ├── (app)/compras/page.tsx        # lista de compras automática
│   │   ├── (app)/relatorios/page.tsx
│   │   ├── (app)/configuracoes/page.tsx
│   │   ├── api/cron/daily/route.ts       # alertas, vencidos, ponto de reposição
│   │   ├── api/cron/weekly/route.ts      # relatório e lista de compras
│   │   ├── api/nfe/import/route.ts
│   │   └── api/webhooks/billing/route.ts
│   ├── components/                      # ui/, scanner/, charts/, forms/
│   ├── lib/
│   │   ├── db.ts                        # cliente Prisma
│   │   ├── auth.ts
│   │   ├── tenant.ts                    # pega o orgId da sessão (TODA query filtra por ele)
│   │   └── notify/                      # email.ts, whatsapp.ts, telegram.ts
│   ├── services/
│   │   ├── stock.service.ts             # entrada, saída e FEFO
│   │   ├── expiry.service.ts            # varredura de validades
│   │   ├── reorder.service.ts           # consumo médio e ponto de reposição
│   │   └── nfe.service.ts               # parser do XML da NF-e
│   └── emails/                          # templates React Email
├── vercel.json                          # agenda dos crons
├── .env.example
└── package.json
```

## 6. Lógica das automações

**Ponto de reposição:**
```
consumoMedioDia = soma(saídas dos últimos 30 dias) / 30
estoqueSeguranca = consumoMedioDia * 3
pontoReposicao   = consumoMedioDia * leadTimeDays + estoqueSeguranca
se estoqueAtual <= pontoReposicao: comprar = consumoMedioDia * 30 - estoqueAtual
```

**Cron diário (06:00):**
1. Para cada organização, busca os lotes ACTIVE com `expiresAt` em um dos `alertDays`. Cria um Alert e notifica.
2. Lotes com `expiresAt < hoje` passam para EXPIRED e ganham um Movement LOSS.
3. Recalcula `minStock` dos produtos com `autoMinStock = true`.
4. Produtos abaixo do mínimo geram um Alert LOW_STOCK.

**Saída FEFO:** ordena os lotes por `expiresAt ASC` (lotes sem validade por último) e consome em sequência até completar a quantidade, tudo numa transação.

## 7. Planos (sugestão)

| Plano | Preço/mês | Limites |
|---|---|---|
| Grátis | R$ 0 | 100 produtos, 1 usuário, alertas por e-mail |
| Pro | R$ 49 | Produtos ilimitados, 5 usuários, WhatsApp, NF-e, lista de compras |
| Business | R$ 149 | Várias filiais, IA por foto, API, usuários ilimitados |

---

## 8. PROMPT PRINCIPAL (cole na IA do VS Code: Copilot Chat, Claude Code, Cursor etc.)

```
Você é um engenheiro de software sênior. Vamos construir juntos um SaaS chamado
"EstoqueVivo": gerenciador de estoque e controle de validade multi-empresa, com automações.

STACK: Next.js 15 (App Router) + TypeScript + Tailwind + shadcn/ui, Prisma + PostgreSQL,
Auth.js (login por e-mail/senha e Google), Zod para validação, Resend para e-mail,
Vercel Cron para tarefas agendadas, @zxing/browser para ler código de barras pela câmera.
Interface 100% em português do Brasil, responsiva (uso principal no celular).

REGRAS:
- Multi-tenant: toda tabela de negócio tem orgId e TODA consulta filtra pelo orgId da sessão
  (crie um helper getCurrentOrg() em src/lib/tenant.ts).
- Regras de negócio ficam em src/services, não nos componentes.
- Use Server Actions para formulários e Route Handlers para crons e webhooks.
- Movimentações de estoque sempre em transação Prisma.
- Quantidades em Decimal; datas em UTC, exibidas no fuso America/Sao_Paulo.
- Código limpo, tipado, com testes (Vitest) para os services.

MODELO DE DADOS: Organization, User, Membership(role OWNER/MANAGER/OPERATOR), Product
(barcode, category, unit, minStock, autoMinStock, leadTimeDays, supplierId), Lot
(quantity, unitCost, expiresAt, status ACTIVE/EMPTY/EXPIRED, locationId), Movement
(IN/OUT/ADJUST/LOSS/TRANSFER), Location, Supplier, Alert (EXPIRING/EXPIRED/LOW_STOCK/REORDER).
Organization tem alertDays Int[] default [30,15,7,1].

FUNCIONALIDADES DO MVP:
1. Cadastro/login e criação da empresa no primeiro acesso.
2. CRUD de produtos com busca e leitura de código de barras pela câmera.
3. Entrada de estoque criando lote (quantidade, validade, custo, local).
4. Saída de estoque com FEFO automático (consome o lote que vence primeiro).
5. Dashboard com cards: vencidos, vencendo em 7/15/30 dias, abaixo do mínimo,
   valor total em estoque e perdas do mês, mais um gráfico de vencimentos por semana.
6. Página "Validades" com linha do tempo colorida (vermelho/laranja/amarelo/verde).
7. Cron diário /api/cron/daily (protegido por CRON_SECRET) que:
   a) gera alertas nos dias configurados e envia e-mail resumo;
   b) marca lotes vencidos como EXPIRED e cria Movement LOSS;
   c) recalcula estoque mínimo: consumoMedioDia (30 dias) * leadTimeDays + 3 dias de segurança;
   d) cria alerta LOW_STOCK.
8. Página "Compras" com lista automática do que repor e quanto, exportável em PDF e WhatsApp.

COMO TRABALHAR: faça em etapas. Primeiro me mostre o plano e a estrutura de pastas;
depois, etapa por etapa: (1) setup do projeto e Prisma, (2) auth e tenant,
(3) produtos e lotes, (4) entrada/saída FEFO, (5) dashboard, (6) cron e e-mails,
(7) compras. Ao fim de cada etapa diga os comandos para eu rodar e testar,
e espere eu confirmar antes de seguir.
```

### Prompts para as próximas fases

**Importação de NF-e:**
```
Adicione importação de XML de NF-e em /entrada: o usuário faz upload do XML, você lê com
fast-xml-parser os itens (cEAN, xProd, qCom, vUnCom, uCom e, se houver, rastro/dVal e nLote),
casa os produtos pelo código de barras (ou cria novos), mostra uma tela de revisão e,
ao confirmar, cria os lotes e Movements IN numa única transação.
```

**WhatsApp:**
```
Crie src/lib/notify/whatsapp.ts com uma interface Notifier (send(to, message)) e implementação
para a Z-API (variáveis ZAPI_INSTANCE e ZAPI_TOKEN no .env). Na configuração da empresa, deixe o
usuário escolher os canais (email, whatsapp) e o telefone. O cron diário deve usar os canais escolhidos.
```

**Assinatura:**
```
Adicione planos FREE, PRO e BUSINESS com Stripe Checkout e Customer Portal. Webhook em
/api/webhooks/billing atualiza Organization.plan. Crie um helper assertPlanLimit(org, recurso)
que bloqueia o plano FREE acima de 100 produtos e 1 usuário e mostra um botão de upgrade.
```

**IA lendo a validade pela foto:**
```
Na tela de entrada, adicione o botão "Ler validade pela foto": o usuário tira foto da embalagem,
a imagem é enviada para uma rota /api/ai/read-label que chama uma API de IA com visão e retorna
JSON {lote, validade (YYYY-MM-DD), confianca}. Preencha o formulário e peça confirmação
ao usuário antes de salvar.
```

## 9. Primeiros comandos

```bash
npx create-next-app@latest estoque-saas --ts --tailwind --app --src-dir --eslint
cd estoque-saas
npm i prisma @prisma/client zod next-auth @auth/prisma-adapter resend @zxing/browser fast-xml-parser date-fns recharts
npx prisma init
npx shadcn@latest init
```

`.env` mínimo:
```
DATABASE_URL="postgresql://..."
AUTH_SECRET="..."
RESEND_API_KEY="..."
CRON_SECRET="..."
```

`vercel.json`:
```json
{ "crons": [
  { "path": "/api/cron/daily",  "schedule": "0 9 * * *" },
  { "path": "/api/cron/weekly", "schedule": "0 11 * * 1" }
] }
```
(Os horários estão em UTC: 9h UTC são 6h em Brasília.)
