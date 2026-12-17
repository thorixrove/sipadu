import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimLowerCase } from '../../common/utils/transform.util';

export class LoginDto {
  @Transform(trimLowerCase)
  @IsString()
  @IsNotEmpty({ message: 'Email wajib diisi.' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  @MaxLength(100)
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  @MaxLength(72)
  password!: string;
}