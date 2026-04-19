const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin
  const passwordHash = await bcrypt.hash('password123', 12);
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@karto.test' },
    update: {},
    create: {
      email: 'admin@karto.test',
      passwordHash,
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Create modules
  const modules = [
    { name: 'module-core', description: 'Core business logic module', price: 99.99 },
    { name: 'module-analytics', description: 'Analytics and reporting module', price: 49.99 },
    { name: 'module-notifications', description: 'Push & email notifications', price: 29.99 },
    { name: 'module-payments', description: 'Payment processing module', price: 79.99 },
  ];

  for (const mod of modules) {
    await prisma.module.upsert({
      where: { name: mod.name },
      update: {},
      create: mod,
    });
  }
  console.log('✅ Modules created:', modules.map((m) => m.name).join(', '));

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
