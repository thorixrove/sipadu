// Menggabungkan nama class, mengabaikan nilai kosong.
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}