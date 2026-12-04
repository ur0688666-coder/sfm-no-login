import { PrismaClient, Role } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
const email = process.env.SEED_ADMIN_EMAIL;
const password = process.env.SEED_ADMIN_PASSWORD;

if (!url || !authToken || !email || !password || password.length < 12) {
  throw new Error("Set TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, SEED_ADMIN_EMAIL, and a SEED_ADMIN_PASSWORD of at least 12 characters.");
}

const config = { url, authToken, email: email.trim().toLowerCase(), password };
const prisma = new PrismaClient({ adapter: new PrismaLibSQL({ url: config.url, authToken: config.authToken }) });

async function main() {
  const passwordHash = await bcrypt.hash(config.password, 12);
  await prisma.user.upsert({
    where: { email: config.email },
    update: { passwordHash, status: "ACTIVE" },
    create: {
      email: config.email,
      passwordHash,
      name: process.env.SEED_ADMIN_NAME ?? "School Administrator",
      role: Role.SUPER_ADMIN,
    },
  });

  await prisma.schoolSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: process.env.SCHOOL_NAME ?? "My School",
      address: process.env.SCHOOL_ADDRESS ?? "",
      phone: process.env.SCHOOL_PHONE ?? "",
      email: process.env.SCHOOL_EMAIL ?? config.email,
    },
  });
}

main()
  .then(() => console.log(`Administrator ${config.email} is ready.`))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
