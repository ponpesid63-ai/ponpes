import { z } from 'zod';
import type { RegistrationInsert } from '@/lib/supabase/types';
import { isValidPhone, normalizePhone } from '@/lib/whatsapp';

export const LEVELS = ['MI', 'MTs', 'MA'] as const;
export type Level = (typeof LEVELS)[number];

const requiredName = (label: string) =>
  z.string().trim().min(2, `${label} minimal 2 huruf`).max(100, 'Maksimal 100 karakter');

export const ppdbSchema = z.object({
  level: z.enum(LEVELS, { error: 'Pilih jenjang MI, MTs, atau MA' }),
  studentName: requiredName('Nama calon santri'),
  whatsapp: z.string().trim().refine(isValidPhone, 'Nomor WhatsApp tidak valid, contoh 081234567890'),
  address: z.string().trim().min(5, 'Alamat minimal 5 huruf').max(300, 'Maksimal 300 karakter'),
  parentName: requiredName('Nama wali'),
  message: z.string().trim().max(500, 'Maksimal 500 karakter'),
  website: z.string(),
});

export type PpdbFormValues = z.infer<typeof ppdbSchema>;

export const PPDB_DEFAULTS = {
  level: '',
  studentName: '',
  whatsapp: '',
  address: '',
  parentName: '',
  message: '',
  website: '',
} as unknown as PpdbFormValues;

export function toRegistrationPayload(values: PpdbFormValues): RegistrationInsert {
  return {
    source: 'ppdb_form',
    level: values.level,
    student_name: values.studentName.trim(),
    student_address: values.address.trim(),
    parent_name: values.parentName.trim(),
    whatsapp: normalizePhone(values.whatsapp),
    message: values.message.trim(),
  };
}
