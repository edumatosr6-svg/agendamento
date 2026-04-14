# Sistema de Agendamento — Clínicas & Barbearias

Monorepo com frontend React + backend Node.js para agendamentos online com painel administrativo completo.

---

## Pré-requisitos

- Node.js 18+
- PostgreSQL 14+
- npm ou pnpm

---

## Instalação

### 1. Clone e instale dependências

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure as variáveis de ambiente

```bash
# No diretório /server
cp .env.example .env
```

Edite o `.env` com suas configurações:

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `DATABASE_URL` | String de conexão PostgreSQL | `postgresql://user:pass@localhost:5432/agendamento_db` |
| `JWT_SECRET` | Chave secreta JWT (mín. 32 chars) | `minha_chave_super_secreta_123456` |
| `JWT_EXPIRES_IN` | Validade do token | `7d` |
| `SMTP_HOST` | Host do servidor SMTP | `smtp.gmail.com` |
| `SMTP_PORT` | Porta SMTP | `587` |
| `SMTP_USER` | Usuário SMTP | `seu@gmail.com` |
| `SMTP_PASS` | Senha de app Gmail | `xxxx xxxx xxxx xxxx` |
| `MAIL_FROM_NAME` | Nome do remetente | `Minha Barbearia` |
| `CLIENT_URL` | URL do frontend | `http://localhost:5173` |
| `BUSINESS_NAME` | Nome do estabelecimento | `Barbearia do João` |
| `CANCEL_DEADLINE_HOURS` | Horas mínimas para cancelar | `2` |
| `MIN_SLOT_INTERVAL_MINS` | Granularidade dos slots | `15` |

> **Gmail**: Ative a autenticação em 2 etapas e gere uma **Senha de App** em Conta Google → Segurança → Senhas de app.

### 3. Configure o banco de dados

```bash
cd server

# Criar banco e rodar migrations
npm run db:migrate

# Popular com dados de exemplo
npm run db:seed
```

O seed cria:
- Admin: `admin@agendamento.com` / `admin123`
- 2 profissionais (João Silva, Maria Oliveira)
- 3 serviços (Corte, Barba, Combo)
- Horários Seg–Sex 09h–18h e Sáb 09h–14h

### 4. Inicie os servidores

```bash
# Terminal 1 — Backend (porta 3001)
cd server
npm run dev

# Terminal 2 — Frontend (porta 5173)
cd client
npm run dev
```

Acesse:
- **Agendamento público**: http://localhost:5173
- **Painel admin**: http://localhost:5173/admin/login

---

## Estrutura do projeto

```
agendamento/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma       # Schema do banco de dados
│   │   └── seed.ts             # Dados iniciais
│   └── src/
│       ├── index.ts            # Entry point Express
│       ├── routes/             # Definição das rotas REST
│       ├── controllers/        # Lógica de negócio
│       ├── middleware/         # auth, validate, errorHandler
│       ├── services/           # Prisma singleton, Nodemailer
│       └── utils/              # Slots, datetime helpers
└── client/
    └── src/
        ├── App.tsx             # Roteamento principal
        ├── components/         # Calendar, AdminLayout, Modal, Badge...
        ├── contexts/           # AuthContext (JWT)
        ├── pages/
        │   ├── public/         # Booking, Sucesso, Cancelar, Reagendar
        │   └── admin/          # Dashboard, Agendamentos, Serviços...
        └── services/api.ts     # Axios + todas as chamadas de API
```

---

## API REST — Referência rápida

### Rotas públicas

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/auth/login` | Login admin |
| `GET` | `/api/services` | Lista serviços ativos |
| `GET` | `/api/professionals` | Lista profissionais com horários |
| `GET` | `/api/slots` | Slots disponíveis (`?professionalId&serviceId&date`) |
| `POST` | `/api/appointments` | Criar agendamento |
| `GET` | `/api/appointments/cancel/:token` | Ver agendamento por token |
| `POST` | `/api/appointments/cancel/:token` | Cancelar por token |
| `POST` | `/api/appointments/reschedule/:token` | Reagendar por token |

### Rotas admin (Bearer token obrigatório)

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/auth/me` | Dados do usuário logado |
| `GET` | `/api/admin/dashboard` | Resumo do dia |
| `GET` | `/api/admin/appointments` | Lista paginada com filtros |
| `PATCH` | `/api/admin/appointments/:id/status` | Alterar status |
| `POST/PUT/DELETE` | `/api/admin/services` | CRUD serviços |
| `POST/PUT/DELETE` | `/api/admin/professionals` | CRUD profissionais |
| `GET/PUT` | `/api/admin/professionals/:id/schedules` | Grade de horários |
| `GET/POST/DELETE` | `/api/admin/blocked-slots` | Bloqueios |

---

## Regras de negócio implementadas

- Slots gerados dinamicamente com granularidade de 15 min (configurável)
- Conflito de horário verificado antes de cada agendamento
- Cancelamento bloqueado se < 2h de antecedência (configurável)
- Reagendamento segue as mesmas regras de disponibilidade
- Emails HTML automáticos: confirmação, cancelamento, reagendamento e notificação ao admin
- Bloqueio de dia inteiro ou intervalo específico por profissional

---

## Comandos úteis

```bash
# Abrir Prisma Studio (visualizar banco)
cd server && npm run db:studio

# Reset completo do banco + seed
cd server && npm run db:reset

# Build de produção
cd server && npm run build
cd client && npm run build
```
