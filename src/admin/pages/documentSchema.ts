import { z } from 'zod';
import { DOCUMENT_GRADES } from '../media';

export const documentSchema = z.object({
  title: z.string().trim().min(2, 'Judul minimal 2 karakter').max(150, 'Maksimal 150 karakter'),
  subject: z.string().trim().max(80, 'Maksimal 80 karakter'),
  grade: z.enum(['', ...DOCUMENT_GRADES]),
  school_year: z.string().trim().max(20, 'Maksimal 20 karakter'),
  description: z.string().trim().max(500, 'Maksimal 500 karakter'),
  visibility: z.enum(['private', 'public']),
});
export type DocumentFormValues = z.infer<typeof documentSchema>;

export const DOCUMENT_DEFAULTS: DocumentFormValues = {
  title: '',
  subject: '',
  grade: '',
  school_year: '',
  description: '',
  visibility: 'private',
};
