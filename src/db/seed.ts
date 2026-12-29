import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

const demoPassword = 'DemoPass123!';

async function seed() {
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  const customer = await prisma.user.upsert({
    where: { email: 'demo.customer@example.com' },
    create: {
      id: '10000000-0000-4000-8000-000000000001',
      email: 'demo.customer@example.com',
      passwordHash,
    },
    update: { passwordHash },
  });

  const providerOne = await prisma.user.upsert({
    where: { email: 'demo.provider.one@example.com' },
    create: {
      id: '10000000-0000-4000-8000-000000000002',
      email: 'demo.provider.one@example.com',
      passwordHash,
    },
    update: { passwordHash },
  });

  const providerTwo = await prisma.user.upsert({
    where: { email: 'demo.provider.two@example.com' },
    create: {
      id: '10000000-0000-4000-8000-000000000003',
      email: 'demo.provider.two@example.com',
      passwordHash,
    },
    update: { passwordHash },
  });

  const requests = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      title: 'Renovate a two-bedroom apartment',
      category: 'Home Renovation',
      budgetAed: '25000.00',
      city: 'Dubai',
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      title: 'Install kitchen cabinets',
      category: 'Carpentry',
      budgetAed: '8000.00',
      city: 'Sharjah',
    },
    {
      id: '20000000-0000-4000-8000-000000000003',
      title: 'Repair bathroom plumbing',
      category: 'Plumbing',
      budgetAed: '1500.00',
      city: 'Abu Dhabi',
    },
  ];

  for (const request of requests) {
    await prisma.quoteRequest.upsert({
      where: { id: request.id },
      create: { ...request, createdById: customer.id },
      update: { ...request, createdById: customer.id },
    });
  }

  const quotes = [
    {
      requestId: requests[0].id,
      providerId: providerOne.id,
      amountAed: '23000.00',
      message: 'Includes materials and labor. Estimated completion: 3 weeks.',
    },
    {
      requestId: requests[0].id,
      providerId: providerTwo.id,
      amountAed: '24500.00',
      message: 'Can start next week; includes a one-year workmanship warranty.',
    },
    {
      requestId: requests[1].id,
      providerId: providerTwo.id,
      amountAed: '7600.00',
      message: 'Custom cabinets with installation included.',
    },
    {
      requestId: requests[2].id,
      providerId: providerOne.id,
      amountAed: '1200.00',
      message: 'Inspection and repair included.',
    },
  ];

  for (const quote of quotes) {
    await prisma.quote.upsert({
      where: {
        requestId_providerId: {
          requestId: quote.requestId,
          providerId: quote.providerId,
        },
      },
      create: quote,
      update: {
        amountAed: quote.amountAed,
        message: quote.message,
      },
    });
  }

  console.log('Seed data is ready.');
  console.log(`Demo password for all three accounts: ${demoPassword}`);
}

seed()
  .catch((error: unknown) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });