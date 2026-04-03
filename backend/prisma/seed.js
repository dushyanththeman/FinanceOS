/* eslint-disable no-console */
const { PrismaClient, Role, RecordType } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

const categories = [
  'Salary',
  'Rent',
  'Food',
  'Transport',
  'Utilities',
  'Freelance',
  'Investment',
  'Misc',
];

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDateInLastMonths(months) {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - months);
  const t = start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(t);
}

async function main() {
  const saltRounds = 12;

  const usersData = [
    {
      name: 'Admin User',
      email: 'admin@finance.dev',
      password: 'Admin@123',
      role: Role.ADMIN,
    },
    {
      name: 'Analyst User',
      email: 'analyst@finance.dev',
      password: 'Analyst@123',
      role: Role.ANALYST,
    },
    {
      name: 'Viewer User',
      email: 'viewer@finance.dev',
      password: 'Viewer@123',
      role: Role.VIEWER,
    },
  ];

  const users = [];
  for (const u of usersData) {
    const hash = await bcrypt.hash(u.password, saltRounds);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        password: hash,
        role: u.role,
        isActive: true,
      },
      create: {
        name: u.name,
        email: u.email,
        password: hash,
        role: u.role,
      },
    });
    users.push(user);
  }

  const existingCount = await prisma.financialRecord.count();
  if (existingCount === 0) {
    const records = [];
    for (let i = 0; i < 20; i++) {
      const type = Math.random() > 0.45 ? RecordType.INCOME : RecordType.EXPENSE;
      const base =
        type === RecordType.INCOME
          ? 500 + Math.random() * 9500
          : 20 + Math.random() * 2800;
      const amount = Math.round(base * 100) / 100;
      const creator = randomItem(users);
      records.push({
        amount,
        type,
        category: randomItem(categories),
        date: randomDateInLastMonths(6),
        notes: Math.random() > 0.3 ? `Note ${uuidv4().slice(0, 8)}` : null,
        createdById: creator.id,
      });
    }
    await prisma.financialRecord.createMany({ data: records });
  }

  console.log('Seed completed:', users.length, 'users, financial records seeded.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
