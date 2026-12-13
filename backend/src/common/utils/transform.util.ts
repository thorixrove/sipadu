import { TransformFnParams } from 'class-transformer';

export function trimString({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

// Teks kosong dianggap tid
// Merapikan teks lalu mengubahnya ke huruf kecil (dipakai untuk email/username).
export function trimLowerCase({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

// Teks kosong dianggap tidak diisi (undefined).ak diisi (undefined).
export function emptyToUndefined({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}