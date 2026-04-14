import { PrismaClient, DayOfWeek } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed...')

  // ------------------------------------------------------------------
  // Admin
  // ------------------------------------------------------------------
  const adminPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@agendamento.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@agendamento.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  })
  console.log(`✅ Admin criado: ${admin.email}`)

  // ------------------------------------------------------------------
  // Serviços
  // ------------------------------------------------------------------
  const serviceCut = await prisma.service.upsert({
    where: { id: 'service-001' },
    update: {},
    create: {
      id: 'service-001',
      name: 'Corte de Cabelo',
      description: 'Corte masculino com acabamento na navalha',
      durationMins: 30,
      price: 45.00,
    },
  })

  const serviceBeard = await prisma.service.upsert({
    where: { id: 'service-002' },
    update: {},
    create: {
      id: 'service-002',
      name: 'Barba',
      description: 'Aparar e modelar barba com navalha e toalha quente',
      durationMins: 30,
      price: 35.00,
    },
  })

  const serviceCombo = await prisma.service.upsert({
    where: { id: 'service-003' },
    update: {},
    create: {
      id: 'service-003',
      name: 'Combo Corte + Barba',
      description: 'Corte de cabelo + barba completa',
      durationMins: 60,
      price: 70.00,
    },
  })
  console.log(`✅ Serviços criados: ${serviceCut.name}, ${serviceBeard.name}, ${serviceCombo.name}`)

  // ------------------------------------------------------------------
  // Profissionais
  // ------------------------------------------------------------------
  const prof1 = await prisma.professional.upsert({
    where: { email: 'joao@agendamento.com' },
    update: {},
    create: {
      id: 'prof-001',
      name: 'João Silva',
      email: 'joao@agendamento.com',
      phone: '(11) 99999-0001',
      bio: 'Barbeiro com 10 anos de experiência, especialista em cortes modernos.',
    },
  })

  const prof2 = await prisma.professional.upsert({
    where: { email: 'maria@agendamento.com' },
    update: {},
    create: {
      id: 'prof-002',
      name: 'Maria Oliveira',
      email: 'maria@agendamento.com',
      phone: '(11) 99999-0002',
      bio: 'Especialista em coloração e tratamentos capilares.',
    },
  })
  console.log(`✅ Profissionais criados: ${prof1.name}, ${prof2.name}`)

  // ------------------------------------------------------------------
  // Horários (Seg-Sex 09:00-18:00, Sab 09:00-14:00)
  // ------------------------------------------------------------------
  const weekdays: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY']

  for (const prof of [prof1, prof2]) {
    for (const day of weekdays) {
      await prisma.schedule.upsert({
        where: { professionalId_dayOfWeek: { professionalId: prof.id, dayOfWeek: day } },
        update: {},
        create: {
          professionalId: prof.id,
          dayOfWeek: day,
          startTime: '09:00',
          endTime: '18:00',
        },
      })
    }

    // Sábado
    await prisma.schedule.upsert({
      where: { professionalId_dayOfWeek: { professionalId: prof.id, dayOfWeek: 'SATURDAY' } },
      update: {},
      create: {
        professionalId: prof.id,
        dayOfWeek: 'SATURDAY',
        startTime: '09:00',
        endTime: '14:00',
      },
    })
  }
  console.log(`✅ Horários configurados para ambos os profissionais`)

  // ------------------------------------------------------------------
  // Agendamento de exemplo
  // ------------------------------------------------------------------
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(0, 0, 0, 0)

  await prisma.appointment.upsert({
    where: { cancelToken: 'example-cancel-token-001' },
    update: {},
    create: {
      cancelToken: 'example-cancel-token-001',
      professionalId: prof1.id,
      serviceId: serviceCut.id,
      date: tomorrow,
      startTime: '10:00',
      endTime: '10:30',
      clientName: 'Carlos Teste',
      clientEmail: 'carlos@email.com',
      clientPhone: '(11) 88888-0001',
      status: 'CONFIRMED',
    },
  })
  console.log(`✅ Agendamento de exemplo criado`)

  console.log('\n✨ Seed concluído com sucesso!')
  console.log('📧 Admin login: admin@agendamento.com / admin123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
