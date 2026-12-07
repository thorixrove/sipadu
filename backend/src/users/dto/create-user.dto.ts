import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { emptyToUndefined, trimString } from '../../common/utils/transform.util';

export class CreateUserDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @MaxLength(100)
  name!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Nomor HP wajib diisi.' })
  @MaxLength(20)
  phone!: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(100)
  email?: string;
}