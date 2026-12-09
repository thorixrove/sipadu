export interface DetectedImage {
    extension: 'jpg' | 'png' | 'webp';
    contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}

// Mengenali jenis gambar dari byte awal file (bukan dari nama file atau header klien yang bisa dipalsukan).
export function detectImage(data: Buffer): DetectedImage | null {
    if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
        return { extension: 'jpg', contentType: 'image/jpeg' };
    }
    const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (data.length >= 8 && pngSignature.every((byte, index) => data[index] === byte)) {
        return { extension: 'png', contentType: 'image/png' };
    }
    if (
        data.length >= 12 &&
        data.toString('ascii', 0, 4) === 'RIFF' &&
        data.toString('ascii', 8, 12) === 'WEBP'
    ) {
        return { extension: 'webp', contentType: 'image/webp' };
    }
    return null;
}