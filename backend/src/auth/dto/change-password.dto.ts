import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Password lama wajib diisi.' })
  @MaxLength(72)
  currentPassword!: string;

  @IsString()
  @MinLength(8, { message: 'Password baru minimal 8 karakter.' })
  @MaxLength(72, { message: 'Password baru maksimal 72 karakter.' })
  @Matches(/[A-Za-z]/, { message: 'Password baru harus mengandung huruf.' })
  @Matches(/\d/, { message: 'Password baru harus mengandung angka.' })
  newPassword!: string;
}