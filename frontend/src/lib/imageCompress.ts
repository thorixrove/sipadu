const MAX_SIDE = 1280;
const QUALITY = 0.8;
const MAX_ORIGINAL_BYTES = 5 * 1024 * 1024;

// Mengecilkan foto kamera (biasanya 3-8 MB) menjadi JPEG sekitar 150-400 KB sebelum diunggah.
export async function compressImage(file: File): Promise<Blob> {
    try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);

        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas tidak didukung.');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();

        return await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error('Foto gagal diproses.'))),
                'image/jpeg',
                QUALITY,
            );
        });
    } catch {
        // Browser tidak bisa memproses: kirim aslinya bila ukurannya masih wajar.
        if (file.size <= MAX_ORIGINAL_BYTES) return file;
        throw new Error('Foto terlalu besar dan tidak bisa diperkecil. Coba ambil ulang foto.');
    }
}