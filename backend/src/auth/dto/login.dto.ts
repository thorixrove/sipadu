import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/utils/transform.util';

export class LoginDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Username wajib diisi.' })
  @MaxLength(100)
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'Password wajib diisi.' })
  @MaxLength(72)
  password!: string;
}