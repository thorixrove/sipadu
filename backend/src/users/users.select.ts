import { Prisma } from '@prisma/client';

// Kolom yang boleh dikirim ke klien (passwordHash tidak pernah ikut).
export const publicUserSelect = {
  id: true,
  name: true,
  username: true,
  phone: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  category: { select: { id: true, name: true } },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;