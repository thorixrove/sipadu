import { IsString, MaxLength } from 'class-validator';

export class SaveTemplateDto {
    // Isi template apa adanya (spasi dan baris baru dipertahankan). Aturan isinya diperiksa di service.
    @IsString()
    @MaxLength(5000)
    body!: string;
}