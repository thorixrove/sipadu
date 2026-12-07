import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { compare, hash, hashSync } from 'bcryptjs';
import { BCRYPT_ROUNDS } from '../common/constants/security.constant';
import { normalizePhone, toUsername } from '../common/utils/phone.util';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './types/auth-user.type';

export interface LoginResult {
    accessToken: string;
    user: { id: string; name: string; username: string; role: Role; mustChangePassword: boolean };
}

@Injectable()
export class AuthService {
    // Dipakai agar waktu respons sama baik username ada maupun tidak (mencegah tebak username).
    private readonly dummyHash = hashSync('sipadu-dummy-password', BCRYPT_ROUNDS);

    constructor(
        private readonly prisma: PrismaService,
        private readonly jwt: JwtService,
    ) { }

    async login(dto: LoginDto): Promise<LoginResult> {
        const user = await this.prisma.user.findUnique({
            where: { username: this.resolveUsername(dto.username) },
        })

        const passwordMatches = await compare(dto.password, user?.passwordHash ?? this.dummyHash);
        if (!user || !passwordMatches || !user.isActive) {
            throw new UnauthorizedException('Username atau password salah.');
        }

        const payload: JwtPayload = { sub: user.id, role: user.role }
        return {
            accessToken: await this.jwt.signAsync(payload),
            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                role: user.role,
                mustChangePassword: user.mustChangePassword,
            },
        }
    }

    getProfile(userId: string) {
        return this.prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                username: true,
                phone: true,
                email: true,
                role: true,
                mustChangePassword: true,
            },
        });
    }


    async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ message: string }> {
        const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } })

        if (!(await compare(dto.currentPassword, user.passwordHash))) {
            throw new BadRequestException('Password lama salah.');
        }
        if (dto.currentPassword === dto.newPassword) {
            throw new BadRequestException('Password baru tidak boleh sama dengan password lama.');
        }

        await this.prisma.user.update({
            where: { id: userId },
            data: { passwordHash: await hash(dto.newPassword, BCRYPT_ROUNDS), mustChangePassword: false },
        })
        return { message: 'Password berhasil diganti.' }
    }

// Petugas boleh login memakai nomor HP dalam format apa pun (0812..., +62812..., 62812...).
  private resolveUsername(input: string): string {
    if (/^[\d+\s-]+$/.test(input)) {
      const phone = normalizePhone(input);
      if (phone) return toUsername(phone);
    }
    return input;
  }
}