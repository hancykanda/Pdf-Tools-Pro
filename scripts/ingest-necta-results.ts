import { prisma } from '@/lib/prisma';
import { fetchStandard4, fetchForm2, upsertStandard4, upsertForm2 } from '@/lib/necta/source';

async function main() {
  const year = parseInt(process.argv[2] || '2025', 10);
  const exam = process.argv[3] || 'both';

  console.log(`[${new Date().toISOString()}] Starting NECTA ingestion for ${year} (${exam})`);

  let std4Count = 0, form2Count = 0;
  if (['standard-4', 'both'].includes(process.argv[3] || 'both')) {
    const std4 = await fetchStandard4(year);
    await upsertStandard4(std4);
    std4Count = std4.length;
    console.log(`Standard 4: ${std4Count} records upserted`);
  }
  if (['form-2', 'both'].includes(process.argv[3] || 'both')) {
    const form2 = await fetchForm2(year);
    form2Count = await upsertForm2(form2);
    console.log(`Form 2: ${form2Count} records upserted`);
  }
  console.log('Done.');
}

main().catch((e) => { console.error(e); process.exit(1); });
