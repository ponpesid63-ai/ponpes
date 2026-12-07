import { describe, expect, it } from 'vitest';
import { PPDB_DEFAULTS, ppdbSchema, toRegistrationPayload } from './schema';

const valid = {
  ...PPDB_DEFAULTS,
  level: 'MTs' as const,
  studentName: 'Budi Santoso',
  parentName: 'Siti Aminah',
  whatsapp: '0812-3456-7890',
  address: 'Perengge Dalem, Kuripan',
};

describe('ppdbSchema', () => {
  it('menerima data minimal', () => {
    expect(ppdbSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['level', ''],
    ['level', 'SMA'],
    ['studentName', ''],
    ['parentName', 'A'],
    ['whatsapp', '12345'],
    ['address', 'x'],
  ])('menolak %s yang tidak valid', (field, value) => {
    expect(ppdbSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });
});

describe('toRegistrationPayload', () => {
  it('membawa jenjang dan merapikan nomor', () => {
    expect(toRegistrationPayload(valid)).toMatchObject({
      source: 'ppdb_form',
      level: 'MTs',
      whatsapp: '081234567890',
      student_address: 'Perengge Dalem, Kuripan',
    });
  });
});
