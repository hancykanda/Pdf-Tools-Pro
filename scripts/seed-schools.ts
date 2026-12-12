/**
 * Seed the schools directory with REAL school data.
 *
 * This file intentionally contains NO sample/fake schools. Add real records
 * (verified name, region, type, contact) to the array below, then run:
 *
 *   set -a; source .env; set +a
 *   npx tsx scripts/seed-schools.ts
 *
 * Slugs are generated automatically from the school name.
 */
import { prisma } from '../src/lib/prisma';
import { slugify } from '../src/lib/slug';

type SchoolInput = {
  name: string;
  type: string;
  region: string;
  district?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  curriculum?: string;
  description?: string;
  logoUrl?: string;
  coverUrl?: string;
  foundedYear?: number;
  featured?: boolean;
};

// Add verified schools here only. Example shape (do not publish as-is):
// const schools: SchoolInput[] = [
//   { name: 'Example Secondary School', type: 'Secondary', region: 'Dar es Salaam', district: 'Ilala' },
// ];
const schools: SchoolInput[] = [];

async function main() {
  if (schools.length === 0) {
    console.log('No real schools supplied. Add verified records to scripts/seed-schools.ts first.');
    return;
  }
  let created = 0;
  for (const s of schools) {
    const slug = slugify(s.name);
    await prisma.school.upsert({
      where: { slug },
      create: { ...s, slug, published: true },
      update: { ...s },
    });
    created++;
  }
  console.log(`Seeded ${created} schools`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
