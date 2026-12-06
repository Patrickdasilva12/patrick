# EstoqueVivo

Controle de estoque e validade para pequenos negócios (mercados, farmácias, restaurantes, padarias). É multi-empresa e trabalha sozinho em boa parte do tempo.

- **Validades sob controle:** alertas com 30, 15, 7 e 1 dia de antecedência, mais uma linha do tempo colorida.
- **FEFO automático:** a saída consome primeiro o lote que vence antes, e a venda nunca usa lote vencido.
- **Rotina diária:** baixa os vencidos como perda, recalcula o estoque mínimo pelo consumo real e manda os alertas por e-mail.
- **Lista de compras automática:** agrupada por fornecedor, com envio pelo WhatsApp, cópia e impressão/PDF.
- **Leitor de código de barras** pela câmera do celular.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind 4 · shadcn/ui · Prisma 6 + PostgreSQL · Auth.js v5 · Zod 4 · Resend · Vercel Cron · Vitest · @zxing/browser

## Rodando localmente

Requisitos: Node 20 ou mais novo e Docker (ou um Postgres do Supabase/Neon).

```bash
npm install
docker compose up -d          # Postgres local
cp .env.example .env          # depois edite o .env
npx auth secret               # gera o AUTH_SECRET
npm run db:migrate            # cria as tabelas
npm run db:seed               # dados de exemplo
npm run dev                   # http://localhost:3000
```

Login de demonstração: **demo@estoquevivo.com** / **demo12345**

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes (unidade e integração; a integração usa o banco do `.env`) |
| `npm run db:migrate` | Aplica as migrações do Prisma |
| `npm run db:seed` | Recria o "Mercadinho Demo" |
| `npm run db:studio` | Abre o Prisma Studio para ver os dados |
| `npm run cron:daily` | Roda a rotina diária na hora, sem servidor |
| `npx tsx scripts/preview-email.ts` | Gera `tmp-email.html` com a prévia do e-mail diário |

## Variáveis de ambiente

| Variável | Obrigatória | Para que serve |
|---|---|---|
| `DATABASE_URL` | sim | Conexão com o Postgres |
| `AUTH_SECRET` | sim | Assinatura das sessões (`npx auth secret`) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | não | Login com Google. Sem elas, o botão não aparece |
| `RESEND_API_KEY` / `EMAIL_FROM` | não | Envio de e-mail. Sem elas, o e-mail só aparece no log |
| `CRON_SECRET` | em produção | Protege `/api/cron/daily` |
| `APP_URL` | não | Link "Abrir o painel" no e-mail |

## Como funciona

### Multi-empresa
Toda tabela de negócio tem `orgId`. As páginas e Server Actions pegam a empresa ativa com `getCurrentOrg()` (`src/lib/tenant.ts`), e todo service recebe `orgId` como primeiro parâmetro e filtra por ele. O `orgId` nunca vem do formulário. Os testes de integração confirmam que uma empresa não lê nem altera os dados de outra.

### Estrutura

```
src/
├── app/
│   ├── (auth)/          login, cadastro
│   ├── (app)/           dashboard, produtos, entrada, saida, validades, compras
│   ├── onboarding/      criação da empresa
│   └── api/cron/daily/  rotina diária (Vercel Cron)
├── services/            regras de negócio (testadas)
│   ├── stock.service.ts      entrada e saída FEFO, em transação com SELECT ... FOR UPDATE
│   ├── fefo.ts               planejamento FEFO (função pura)
│   ├── daily-job.service.ts  vencidos, alertas, estoque mínimo e estoque baixo
│   ├── reorder.ts            fórmulas de reposição
│   └── purchase*.ts          lista de compras
├── lib/                 db, auth/tenant, datas (fuso de São Paulo), formatação
└── emails/              e-mail diário
```

### Fórmulas
- **Consumo médio diário:** saídas de venda/uso dos últimos 30 dias ÷ 30. Perdas não contam.
- **Estoque mínimo (automático):** consumo médio × (prazo do fornecedor + 3 dias de segurança).
- **Compra sugerida:** consumo de ~30 dias + (mínimo − estoque atual).
- **Alertas de validade:** um por faixa (30/15/7/1), sem repetir. Se o cron falhar um dia, o lote cai na faixa certa no dia seguinte.

## Deploy (Vercel + Supabase)

1. Crie o banco no Supabase ou no Neon e copie a URL de conexão.
2. Importe o repositório na Vercel e configure as variáveis acima.
3. Não precisa mudar o comando de build: o script `vercel-build` do package.json já roda `prisma migrate deploy` antes do `next build`.
4. O `vercel.json` já agenda a rotina diária para as 09:00 UTC (06:00 em Brasília). A Vercel envia o `CRON_SECRET` sozinha.

## Próximos passos (fase 2)
Importação de XML da NF-e, alertas por WhatsApp/Telegram, convite de usuários por e-mail, página de configurações (dias de alerta, locais, fornecedores), assinatura (Stripe/Mercado Pago) e leitura da validade por foto com IA.
