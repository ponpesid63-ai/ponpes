import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { DOCUMENT_GRADES } from '../media';
import { type DocumentFormValues, documentSchema } from './documentSchema';

interface DocumentFormProps {
  defaults: DocumentFormValues;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  onSubmit: (values: DocumentFormValues) => void;
  beforeFields?: ReactNode;
}

export function DocumentForm({ defaults, submitLabel, busyLabel, busy, onSubmit, beforeFields }: DocumentFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DocumentFormValues>({ resolver: zodResolver(documentSchema), defaultValues: defaults });

  return (
    <form className="form" onSubmit={(event) => void handleSubmit(onSubmit)(event)} noValidate>
      {beforeFields}
      <Field label="Judul modul" required error={errors.title?.message}>
        {(c) => <input className="input" {...c} {...register('title')} autoComplete="off" />}
      </Field>
      <div className="form__row">
        <Field label="Mata pelajaran" optional error={errors.subject?.message}>
          {(c) => <input className="input" {...c} {...register('subject')} autoComplete="off" />}
        </Field>
        <Field label="Kelas" optional error={errors.grade?.message}>
          {(c) => (
            <select className="input" {...c} {...register('grade')}>
              <option value="">Belum ditentukan</option>
              {DOCUMENT_GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {grade === 'Umum' ? 'Umum' : `Kelas ${grade}`}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Tahun ajaran" optional hint="Contoh 2026/2027" error={errors.school_year?.message}>
          {(c) => <input className="input" {...c} {...register('school_year')} autoComplete="off" />}
        </Field>
      </div>
      <Field label="Deskripsi" optional error={errors.description?.message}>
        {(c) => <textarea className="input" rows={2} {...c} {...register('description')} />}
      </Field>
      <Field label="Akses file" hint="File selalu tersimpan privat di Google Drive. Publik hanya berarti boleh diunduh lewat tautan situs." error={errors.visibility?.message}>
        {(c) => (
          <select className="input" {...c} {...register('visibility')}>
            <option value="private">Hanya admin</option>
            <option value="public">Publik (siapa pun yang punya tautan)</option>
          </select>
        )}
      </Field>
      <Button type="submit" disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </Button>
    </form>
  );
}
