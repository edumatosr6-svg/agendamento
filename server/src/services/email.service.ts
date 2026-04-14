import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

const FROM = `"${process.env.MAIL_FROM_NAME ?? 'Agendamento'}" <${process.env.MAIL_FROM_ADDRESS}>`
const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173'
const BUSINESS = process.env.BUSINESS_NAME ?? 'Nosso estabelecimento'

// ─── Templates ───────────────────────────────────────────────────────────────

function baseLayout(content: string): string {
  return `
  <!DOCTYPE html>
  <html lang="pt-BR">
  <head><meta charset="UTF-8"><style>
    body { font-family: Arial, sans-serif; background:#f4f4f5; margin:0; padding:20px; }
    .card { background:#fff; border-radius:8px; max-width:560px; margin:0 auto; padding:32px; }
    .header { background:#1d4ed8; color:#fff; border-radius:6px 6px 0 0; padding:20px 32px; text-align:center; }
    h1 { margin:0; font-size:22px; }
    .body { padding:24px 0; color:#374151; line-height:1.6; }
    .info-box { background:#f0f9ff; border-left:4px solid #1d4ed8; padding:12px 16px; border-radius:4px; margin:16px 0; }
    .btn { display:inline-block; margin-top:20px; padding:12px 28px; background:#1d4ed8; color:#fff; border-radius:6px; text-decoration:none; font-weight:bold; }
    .btn-red { background:#dc2626; }
    .footer { text-align:center; color:#9ca3af; font-size:12px; margin-top:24px; }
  </style></head>
  <body><div class="card">
    <div class="header"><h1>${BUSINESS}</h1></div>
    <div class="body">${content}</div>
    <div class="footer">© ${new Date().getFullYear()} ${BUSINESS}. Todos os direitos reservados.</div>
  </div></body></html>`
}

// ─── Funções de envio ────────────────────────────────────────────────────────

interface AppointmentMailData {
  clientName: string
  clientEmail: string
  serviceName: string
  professionalName: string
  date: string        // "15/04/2025"
  startTime: string   // "10:00"
  cancelToken: string
}

export async function sendConfirmationEmail(data: AppointmentMailData): Promise<void> {
  const cancelUrl = `${CLIENT_URL}/cancelar/${data.cancelToken}`
  const rescheduleUrl = `${CLIENT_URL}/reagendar/${data.cancelToken}`

  const html = baseLayout(`
    <p>Olá, <strong>${data.clientName}</strong>! 👋</p>
    <p>Seu agendamento foi <strong>confirmado</strong> com sucesso.</p>
    <div class="info-box">
      <strong>Serviço:</strong> ${data.serviceName}<br>
      <strong>Profissional:</strong> ${data.professionalName}<br>
      <strong>Data:</strong> ${data.date}<br>
      <strong>Horário:</strong> ${data.startTime}
    </div>
    <p>Precisa cancelar ou reagendar? Use os links abaixo:</p>
    <a href="${rescheduleUrl}" class="btn">Reagendar</a>&nbsp;&nbsp;
    <a href="${cancelUrl}" class="btn btn-red">Cancelar</a>
    <p style="font-size:12px;color:#6b7280;margin-top:16px;">
      O cancelamento só é permitido até ${process.env.CANCEL_DEADLINE_HOURS ?? 2}h antes do horário agendado.
    </p>
  `)

  await transporter.sendMail({
    from: FROM,
    to: data.clientEmail,
    subject: `✅ Agendamento confirmado — ${data.date} às ${data.startTime}`,
    html,
  })
}

export async function sendCancellationEmail(data: Pick<AppointmentMailData, 'clientName' | 'clientEmail' | 'serviceName' | 'date' | 'startTime'>): Promise<void> {
  const html = baseLayout(`
    <p>Olá, <strong>${data.clientName}</strong>.</p>
    <p>Seu agendamento foi <strong>cancelado</strong>.</p>
    <div class="info-box">
      <strong>Serviço:</strong> ${data.serviceName}<br>
      <strong>Data:</strong> ${data.date}<br>
      <strong>Horário:</strong> ${data.startTime}
    </div>
    <p>Para fazer um novo agendamento, acesse nosso site:</p>
    <a href="${CLIENT_URL}" class="btn">Agendar novamente</a>
  `)

  await transporter.sendMail({
    from: FROM,
    to: data.clientEmail,
    subject: `❌ Agendamento cancelado — ${data.date}`,
    html,
  })
}

export async function sendAdminNotificationEmail(data: AppointmentMailData & { adminEmail: string }): Promise<void> {
  const html = baseLayout(`
    <p>Novo agendamento recebido!</p>
    <div class="info-box">
      <strong>Cliente:</strong> ${data.clientName}<br>
      <strong>Email:</strong> ${data.clientEmail}<br>
      <strong>Serviço:</strong> ${data.serviceName}<br>
      <strong>Profissional:</strong> ${data.professionalName}<br>
      <strong>Data:</strong> ${data.date}<br>
      <strong>Horário:</strong> ${data.startTime}
    </div>
    <a href="${process.env.SERVER_URL?.replace('3001', '5173') ?? CLIENT_URL}/admin/agendamentos" class="btn">
      Ver no painel
    </a>
  `)

  await transporter.sendMail({
    from: FROM,
    to: data.adminEmail,
    subject: `📅 Novo agendamento — ${data.clientName} em ${data.date}`,
    html,
  })
}

export async function sendRescheduleEmail(data: AppointmentMailData): Promise<void> {
  const cancelUrl = `${CLIENT_URL}/cancelar/${data.cancelToken}`

  const html = baseLayout(`
    <p>Olá, <strong>${data.clientName}</strong>!</p>
    <p>Seu agendamento foi <strong>reagendado</strong> com sucesso.</p>
    <div class="info-box">
      <strong>Serviço:</strong> ${data.serviceName}<br>
      <strong>Profissional:</strong> ${data.professionalName}<br>
      <strong>Nova data:</strong> ${data.date}<br>
      <strong>Novo horário:</strong> ${data.startTime}
    </div>
    <a href="${cancelUrl}" class="btn btn-red">Cancelar agendamento</a>
  `)

  await transporter.sendMail({
    from: FROM,
    to: data.clientEmail,
    subject: `🔄 Agendamento reagendado — ${data.date} às ${data.startTime}`,
    html,
  })
}
