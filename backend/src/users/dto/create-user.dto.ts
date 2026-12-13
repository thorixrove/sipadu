import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimLowerCase, trimString } from '../../common/utils/transform.util';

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


  // Email menjadi username untuk login.
  @Transform(trimLowerCase)
  @IsString()
  @IsNotEmpty({ message: 'Email wajib diisi.' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(100)
  email!: string;
}