import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.leagueSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      leagueName: "Liga Badminton Kantor",
      subtitle: "Rabu Rutin • 2 Set × 21 Poin • Ganda Fleksibel",
      venue: "GOR Badminton Kantor",
      playDay: "Rabu",
      themeColor: "#37003c",
    },
  });

  const adminCount = await prisma.adminUser.count();
  if (adminCount === 0) {
    const username = (process.env.INITIAL_ADMIN_USERNAME || "admin")
      .trim()
      .toLowerCase();
    const password = process.env.INITIAL_ADMIN_PASSWORD || "admin123";
    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.adminUser.create({
      data: {
        username,
        name: "Panitia Liga",
        passwordHash,
      },
    });
    console.log(
      `[bootstrap] Created default admin user "${username}". Change the password in Admin panel.`
    );
  } else {
    console.log(
      `[bootstrap] Found ${adminCount} existing admin user(s); skipping default admin creation.`
    );
  }
}

main()
  .catch((err) => {
    console.error("[bootstrap] Initialization error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
