import { normalizePhone, toUsername } from './phone.util';

describe('phone.util', () => {
  it.each([
    ['081234567890', '6281234567890'],
    ['+62 812-3456-7890', '6281234567890'],
    ['6281234567890', '6281234567890'],
    ['81234567890', '6281234567890'],
  ])('menormalkan %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(['12345', '0212345678', 'abc', '', '08123'])('menolak %s', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });

  it('username = nomor HP format lokal', () => {
    expect(toUsername('6281234567890')).toBe('081234567890');
  });
});