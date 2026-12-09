import { detectImage } from './image-type';

describe('detectImage', () => {
    it('mengenali JPEG', () => {
        expect(detectImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))?.contentType).toBe(
            'image/jpeg',
        );
    });

    it('mengenali PNG', () => {
        const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
        expect(detectImage(png)?.extension).toBe('png');
    });

    it('mengenali WebP', () => {
        const webp = Buffer.concat([
            Buffer.from('RIFF'),
            Buffer.from([0, 0, 0, 0]),
            Buffer.from('WEBPVP8 '),
        ]);
        expect(detectImage(webp)?.contentType).toBe('image/webp');
    });

    it('menolak teks, PDF, dan file kosong', () => {
        expect(detectImage(Buffer.from('halo dunia'))).toBeNull();
        expect(detectImage(Buffer.from('%PDF-1.7'))).toBeNull();
        expect(detectImage(Buffer.alloc(0))).toBeNull();
    });
});