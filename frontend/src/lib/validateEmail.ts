// Format email: ada teks, satu "@", lalu domain bertitik (contoh: nama@bps.go.id).
// Kata biasa seperti "admin" atau nomor HP tidak lolos.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const EMAIL_MAX_LENGTH = 100;

export function isValidEmail(value: string): boolean {
    const email = value.trim();
    return email.length <= EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(email);
}