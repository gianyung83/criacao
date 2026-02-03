const bcrypt = require('bcryptjs');
const prisma = require('../src/prisma');

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { id: 'cinergya' },
    update: {},
    create: {
      id: 'cinergya',
      companyName: 'Cinergya',
      isMaster: true
    }
  });

  await prisma.tenantSettings.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      companyName: tenant.companyName
    }
  });

  const passwordHash = await bcrypt.hash('123456', 10);
  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'superadmin@cinergya.com' } },
    update: { passwordHash, role: 'SUPERADMIN' },
    create: {
      tenantId: tenant.id,
      name: 'Super Admin',
      email: 'superadmin@cinergya.com',
      passwordHash,
      role: 'SUPERADMIN'
    }
  });

  await prisma.pipelineStage.deleteMany({ where: { tenantId: tenant.id } });
  await prisma.pipelineStage.createMany({
    data: [
      { tenantId: tenant.id, name: 'Novo', order: 0 },
      { tenantId: tenant.id, name: 'Contato', order: 1 },
      { tenantId: tenant.id, name: 'Qualificado', order: 2 },
      { tenantId: tenant.id, name: 'Proposta', order: 3 },
      { tenantId: tenant.id, name: 'Fechado', order: 4 }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
