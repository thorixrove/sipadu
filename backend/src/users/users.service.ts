import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { hash } from 'bcryptjs';
import { BCRYPT_ROUNDS } from '../common/constants/security.constant';
import { generatePassword } from '../common/utils/password.util';
import { normalizePhone, toUsername } from '../common/utils/phone.util';
import { NotificationsService, PasswordDelivery } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { publicUserSelect } from './users.select';

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

// Layanan ini hanya mengelola akun PETUGAS. Akun ADMIN tidak bisa diubah dari sini.
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) { }

  async create(dto: CreateUserDto): Promise<{ user: PublicUser; initialPassword: string; whatsapp: PasswordDelivery }> {
    const phone = this.requirePhone(dto.phone);
    const email = dto.email?.toLowerCase();
    await this.assertUnique({ phone, email });

    const initialPassword = generatePassword();
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        phone,
        username: toUsername(phone),
        email: email ?? null,
        passwordHash: await hash(initialPassword, BCRYPT_ROUNDS),
        role: Role.PETUGAS,
      },
      select: publicUserSelect,
    });
    // Password dikirim ke WhatsApp petugas. Bila gagal, akun tetap dibuat dan password tetap ditampilkan ke admin.
    const whatsapp = await this.notifications.sendInitialPassword({
      userId: user.id,
      name: user.name,
      username: user.username,
      phone: user.phone,
      password: initialPassword,
    });
    return { user, initialPassword, whatsapp };
  }

  async findAll({ page, limit, search }: QueryUsersDto) {
    const where: Prisma.UserWhereInput = {
      role: Role.PETUGAS,
      ...(search
        ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { username: { contains: search } },
            { phone: { contains: search } },
          ],
        }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: publicUserSelect,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  findOne(id: string): Promise<PublicUser> {
    return this.findPetugasOrThrow(id);
  }

  async update(id: string, dto: UpdateUserDto): Promise<PublicUser> {
    await this.findPetugasOrThrow(id);

    const data: Prisma.UserUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const email = dto.email?.toLowerCase();
    if (email !== undefined) data.email = email;

    // Username mengikuti nomor HP, jadi ikut berubah bila nomor HP diganti.
    let phone: string | undefined;
    if (dto.phone !== undefined) {
      phone = this.requirePhone(dto.phone);
      data.phone = phone;
      data.username = toUsername(phone);
    }

    await this.assertUnique({ phone, email, excludeId: id });
    return this.prisma.user.update({ where: { id }, data, select: publicUserSelect });
  }

  async resetPassword(id: string): Promise<{ initialPassword: string; whatsapp: PasswordDelivery }> {
    const user = await this.findPetugasOrThrow(id)
    await this.findPetugasOrThrow(id);

    const initialPassword = generatePassword();
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await hash(initialPassword, BCRYPT_ROUNDS), mustChangePassword: true },
    });
    const whatsapp = await this.notifications.sendInitialPassword({
      userId: user.id,
      name: user.name,
      username: user.username,
      phone: user.phone,
      password: initialPassword,
    });
    return { initialPassword, whatsapp };
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findPetugasOrThrow(id);

    const assignments = await this.prisma.scheduleAssignment.count({ where: { userId: id } });
    if (assignments > 0) {
      throw new ConflictException(
        'Petugas sudah memiliki riwayat jadwal dan tidak bisa dihapus. Nonaktifkan akunnya saja.',
      );
    }

    await this.prisma.user.delete({ where: { id } });
    return { message: 'Petugas berhasil dihapus.' };
  }

  private async findPetugasOrThrow(id: string): Promise<PublicUser> {
    const user = await this.prisma.user.findFirst({
      where: { id, role: Role.PETUGAS },
      select: publicUserSelect,
    });
    if (!user) {
      throw new NotFoundException('Petugas tidak ditemukan.');
    }
    return user;
  }

  private requirePhone(raw: string): string {
    const phone = normalizePhone(raw);
    if (!phone) {
      throw new BadRequestException('Nomor HP tidak valid. Contoh: 081234567890.');
    }
    return phone;
  }

  private async assertUnique(params: {
    phone?: string;
    email?: string;
    excludeId?: string;
  }): Promise<void> {
    const { phone, email, excludeId } = params;
    const conditions: Prisma.UserWhereInput[] = [];
    if (phone) conditions.push({ phone });
    if (email) conditions.push({ email });
    if (conditions.length === 0) return;

    const conflict = await this.prisma.user.findFirst({
      where: { OR: conditions, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { phone: true },
    });
    if (conflict) {
      throw new ConflictException(
        conflict.phone === phone ? 'Nomor HP sudah terdaftar.' : 'Email sudah terdaftar.',
      );
    }
  }
}