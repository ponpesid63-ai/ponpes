import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { CONTACT, WHATSAPP_MESSAGES } from '@/data/site';
import { submitRegistration } from '@/lib/api/content';
import { whatsAppLink } from '@/lib/whatsapp';
import { LEVELS, PPDB_DEFAULTS, type PpdbFormValues, ppdbSchema, toRegistrationPayload } from './schema';

const LEVEL_HINT = { MI: 'Ibtidaiyah', MTs: 'Tsanawiyah', MA: 'Aliyah' } as const;

interface Submitted {
  parentName: string;
  studentName: string;
}

export function PpdbForm() {
  const [submitted, setSubmitted] = useState<Submitted | null>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PpdbFormValues>({ resolver: zodResolver(ppdbSchema), defaultValues: PPDB_DEFAULTS });

  const mutation = useMutation({ mutationFn: submitRegistration });

  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  const onSubmit = handleSubmit(async (values) => {
    const done = { parentName: values.parentName.trim(), studentName: values.studentName.trim() };
    if (values.website) {
      setSubmitted(done);
      return;
    }
    await mutation.mutateAsync(toRegistrationPayload(values)).then(
      () => setSubmitted(done),
      () => undefined,
    );
  });

  if (submitted) {
    const firstName = submitted.parentName.split(' ')[0] ?? submitted.parentName;
    return (
      <div ref={successRef} tabIndex={-1} className="form-success" role="status">
        <CheckCircle2 size={36} aria-hidden="true" />
        <h3>Terima kasih, {firstName}.</h3>
        <p>
          Data <strong>{submitted.studentName}</strong> sudah kami terima. Admin akan menghubungi lewat WhatsApp untuk
          jadwal tes dan wawancara.
        </p>
        <div className="form-success__actions">
          <ButtonLink
            variant="gold"
            href={whatsAppLink(CONTACT.whatsappId, WHATSAPP_MESSAGES.registered(submitted.parentName, submitted.studentName))}
          >
            Konfirmasi lewat WhatsApp
          </ButtonLink>
          <Button
            variant="outline"
            onClick={() => {
              reset(PPDB_DEFAULTS);
              mutation.reset();
              setSubmitted(null);
            }}
          >
            Daftarkan calon santri lain
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={(event) => void onSubmit(event)} noValidate>
      <fieldset className="level-pick" aria-describedby={errors.level ? 'level-error' : undefined}>
        <legend className="field__label">Mendaftar ke jenjang</legend>
        <div className="level-pick__options">
          {LEVELS.map((level) => (
            <label key={level} className="level-pick__option">
              <input type="radio" value={level} {...register('level')} />
              <span className="level-pick__card">
                <strong>{level}</strong>
                <small>{LEVEL_HINT[level]}</small>
              </span>
            </label>
          ))}
        </div>
        {errors.level && (
          <p id="level-error" className="field__error" role="alert">
            {errors.level.message}
          </p>
        )}
      </fieldset>

      <div className="form__row">
        <Field label="Nama calon santri" required error={errors.studentName?.message}>
          {(c) => <input className="input" {...c} {...register('studentName')} autoComplete="off" />}
        </Field>
        <Field label="Nama wali" required error={errors.parentName?.message}>
          {(c) => <input className="input" {...c} {...register('parentName')} autoComplete="name" />}
        </Field>
      </div>
      <Field label="Nomor WhatsApp" required error={errors.whatsapp?.message}>
        {(c) => <input className="input" type="tel" inputMode="tel" {...c} {...register('whatsapp')} autoComplete="tel" />}
      </Field>
      <Field label="Alamat" required error={errors.address?.message}>
        {(c) => <textarea className="input" rows={2} {...c} {...register('address')} autoComplete="street-address" />}
      </Field>
      <Field label="Pertanyaan" optional error={errors.message?.message}>
        {(c) => <textarea className="input" rows={2} {...c} {...register('message')} />}
      </Field>

      <div className="visually-hidden" aria-hidden="true">
        <label>
          Jangan diisi
          <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
        </label>
      </div>

      {mutation.isError && (
        <p className="form__error" role="alert">
          Formulir belum terkirim. Periksa koneksi internet lalu coba lagi, atau hubungi admin lewat WhatsApp.
        </p>
      )}

      <Button type="submit" variant="primary" size="lg" icon={Send} disabled={mutation.isPending} block>
        {mutation.isPending ? 'Mengirim…' : 'Kirim pendaftaran'}
      </Button>
    </form>
  );
}
