// One-time backfill: copy profile.phone → user.phone for existing users
// where the top-level column is null. Safe to run multiple times — it
// updates only rows where user.phone is currently null AND profile.phone
// is a non-empty string.
//
// Usage:
//   DATABASE_URL="postgresql://..." node scripts/backfill-user-phone.mjs
//
// Or from the project root with .env loaded:
//   node -r dotenv/config scripts/backfill-user-phone.mjs

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Scanning users where phone is null...');
  const candidates = await prisma.user.findMany({
    where: { phone: null },
    select: { id: true, email: true, profile: true },
  });

  console.log(`Found ${candidates.length} users with no top-level phone.`);

  let updated = 0;
  let skipped = 0;

  for (const u of candidates) {
    const profileObj = u.profile && typeof u.profile === 'object' && !Array.isArray(u.profile)
      ? u.profile
      : null;
    const profilePhone = profileObj && typeof profileObj.phone === 'string'
      ? profileObj.phone.trim()
      : null;

    if (!profilePhone) {
      skipped++;
      continue;
    }

    await prisma.user.update({
      where: { id: u.id },
      data: { phone: profilePhone },
    });
    console.log(`  ✓ ${u.email}: profile.phone "${profilePhone}" → user.phone`);
    updated++;
  }

  console.log('');
  console.log(`Updated: ${updated}`);
  console.log(`Skipped (no profile.phone): ${skipped}`);
  console.log('Done.');
}

main()
  .catch(err => {
    console.error('Backfill failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
