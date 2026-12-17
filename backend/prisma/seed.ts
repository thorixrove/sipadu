import { PrismaClient, Role } from '@prisma/client';
import { hash } from 'bcryptjs';
import { isEmail } from 'class-validator';

const prisma = new PrismaClient();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variabel ${name} belum diisi di file .env`);
  }
  return value;
}

async function main(): Promise<void> {
  const username = requireEnv('ADMIN_EMAIL').toLowerCase();
  if (!isEmail(username)) {
    throw new Error('ADMIN_EMAIL harus berupa email yang valid, bukan username biasa.')
  }
  const password = requireEnv('ADMIN_PASSWORD');
  const name = requireEnv('ADMIN_NAME');
  const phone = requireEnv('ADMIN_PHONE');

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(`Admin "${username}" sudah ada, seed dilewati.`);
    return;
  }

  await prisma.user.create({
    data: {
      name,
      username,
      phone,
      passwordHash: await hash(password, 12),
      role: Role.ADMIN,
      mustChangePassword: false,
    },
  });
  console.log(`Admin "${username}" berhasil dibuat.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());