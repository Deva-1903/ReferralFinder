/**
 * Seed script for ReferralFinder Pro
 * Run with: npx tsx prisma/seed.ts  (or npm run seed)
 *
 * Creates only the demo user + empty student profile so you can log in.
 * All real data (resumes, experiences, jobs, etc.) is added by YOU through the app.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱  Seeding ReferralFinder Pro database…\n");

  // ─── DEMO USER ─────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@referralfinder.dev" },
    update: {},
    create: {
      email: "demo@referralfinder.dev",
      name: "Demo User",
      passwordHash,
    },
  });
  console.log(`👤 User: ${user.email} (password: password123)`);

  // ─── EMPTY STUDENT PROFILE ────────────────────────────────────
  await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      school: "",
      degreeLevel: "",
      workAuthStatus: "",
      sponsorshipRequired: "",
      preferredLocations: JSON.stringify([]),
      preferredRoles: JSON.stringify([]),
      seekingType: "full_time",
      constraints: JSON.stringify([]),
      highlights: "",
      skills: JSON.stringify([]),
      projects: JSON.stringify([]),
    },
  });
  console.log(`📋 Empty student profile created`);

  // ─── SUMMARY ──────────────────────────────────────────────────
  console.log(`
✅  Seeding complete!
    ────────────────────────────
    User:  demo@referralfinder.dev / password123
    ────────────────────────────
    Fill in your profile, upload resumes, and add jobs through the app.
    Run: npm run dev  →  http://localhost:3000
  `);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
