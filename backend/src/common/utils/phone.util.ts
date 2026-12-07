// Mengubah nomor HP Indonesia ke format baku 62xxxxxxxxxx (tanpa +, spasi, atau strip).
// Mengembalikan null jika bukan nomor seluler Indonesia yang valid.
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');

  let normalized: string;
  if (digits.startsWith('62')) {
    normalized = digits;
  } else if (digits.startsWith('0')) {
    normalized = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    normalized = `62${digits}`;
  } else {
    return null;
  }

  return /^628\d{8,12}$/.test(normalized) ? normalized : null;
}

// Username petugas = nomor HP dalam format lokal (08xxxxxxxxxx).
export function toUsername(normalizedPhone: string): string {
  return `0${normalizedPhone.slice(2)}`;
}