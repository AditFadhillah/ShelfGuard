import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { config } from 'dotenv';
import { INVENTORY_SEED, TEAM_SEED } from '../src/app/core/data/mock-data';

config({ path: '.env.local' });
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function seed() {
  for (const name of ['Lyngby', 'Næstved', 'Amager']) {
    const existing = await prisma.office.findFirst({ where: { name: { equals: name, mode: 'insensitive' } } });
    if (!existing) await prisma.office.create({ data: { name } });
  }

  for (const { id, suppliers, ...item } of INVENTORY_SEED) {
    await prisma.inventoryItem.upsert({
      where: { sku: item.sku },
      update: {},
      create: { ...item, suppliers: { create: suppliers } },
    });
  }

  if (await prisma.teamMember.count() === 0) {
    for (const { id, ...member } of TEAM_SEED) {
      await prisma.teamMember.create({ data: member });
    }
  }
  console.log('Office inventory and team seed complete; existing records were preserved.');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
