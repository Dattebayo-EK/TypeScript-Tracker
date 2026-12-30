import bcrypt from 'bcryptjs';
import { db } from './db.js';
import { parseLogin } from './auth.js';
import type { Role } from './generated/prisma/client.js';

async function account(email: string, role: Role, secret: unknown) {
  const { password } = parseLogin({ email, password: secret });
  const passwordHash = await bcrypt.hash(password, 12);
  return { email, role, passwordHash };
}

function upsert({ email, role, passwordHash }: { email: string; role: Role; passwordHash: string }) {
  return db.user.upsert({
    where: { email },
    create: { email, role, passwordHash },
    update: { role, passwordHash },
  });
}

async function seed(): Promise<void> {
  const student = await account('student@example.test', 'user', process.env.STUDENT_PASSWORD);
  const admin = await account('admin@example.test', 'admin', process.env.ADMIN_PASSWORD);
  await db.$transaction([upsert(student), upsert(admin)]);
  console.log('Учебные учётные записи обновлены.');
}

seed()
  .catch(() => {
    console.error('Ошибка seed. Проверьте миграции и настройки .env. Пароли должны занимать от 12 до 72 байт UTF-8.');
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
