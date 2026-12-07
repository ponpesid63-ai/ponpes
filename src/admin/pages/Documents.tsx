import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Download, Pencil, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { AsyncView, EmptyBlock } from '@/components/ui/AsyncView';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { formatDate } from '@/lib/format';
import { useDebouncedValue, useDocumentMeta } from '@/lib/hooks';
import { DOCUMENT_GRADES, DOCUMENT_EXTENSIONS, type MediaItem, deleteMedia, downloadMedia, formatFileSize, listMedia, updateMedia, uploadMedia, validateDocumentFile } from '../media';
import { describeError } from '../errors';
import { useToast } from '../toastContext';
import { useAdminMutation } from '../useAdminMutation';
import { useConfirm } from '../useConfirm';
import { DocumentForm } from './DocumentForm';
import { DOCUMENT_DEFAULTS, type DocumentFormValues } from './documentSchema';

const PAGE_SIZE = 20;

const toFields = (values: DocumentFormValues): Record<string, string> => ({ ...values });

function UploadPanel() {
  const notify = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | undefined>();
  const [progress, setProgress] = useState<number | null>(null);
  const attempt = useRef<{ key: string; id: string } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [formKey, setFormKey] = useState(0);

  const upload = useAdminMutation({
    mutationFn: async (values: DocumentFormValues) => {
      if (!file) throw new Error('File belum dipilih');
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (attempt.current?.key !== key) attempt.current = { key, id: crypto.randomUUID() };
      abort.current = new AbortController();
      setProgress(0);
      try {
        return await uploadMedia({ kind: 'document', file, id: attempt.current.id, fields: toFields(values), onProgress: setProgress, signal: abort.current.signal });
      } finally {
        setProgress(null);
      }
    },
    success: 'Modul ajar diunggah ke Google Drive',
    onSuccess: () => {
      attempt.current = null;
      setFile(null);
      setFormKey((current) => current + 1);
      if (fileInput.current) fileInput.current.value = '';
    },
  });

  const onPick = (picked: File | undefined) => {
    setFile(null);
    setFileError(undefined);
    if (!picked) return;
    const problem = validateDocumentFile(picked);
    if (problem) setFileError(problem);
    else setFile(picked);
  };

  const submitWithFile = (values: DocumentFormValues) => {
    if (!file) {
      setFileError('Pilih file modul ajar terlebih dahulu.');
      notify('Pilih file modul ajar terlebih dahulu.', 'error');
      return;
    }
    upload.mutate(values);
  };

  return (
    <section className="panel" aria-labelledby="upload-title">
      <h2 id="upload-title" className="panel__title">
        Unggah modul ajar
      </h2>
      <DocumentForm
        key={formKey}
        defaults={DOCUMENT_DEFAULTS}
        submitLabel="Unggah ke Google Drive"
        busyLabel="Mengunggah…"
        busy={upload.isPending}
        onSubmit={submitWithFile}
        beforeFields={
          <Field label="File modul" required hint={`${DOCUMENT_EXTENSIONS.map((item) => item.toUpperCase()).join(', ')} · maksimal 20 MB`} error={fileError}>
            {(c) => (
              <input
                ref={fileInput}
                className="input"
                type="file"
                {...c}
                accept={DOCUMENT_EXTENSIONS.map((item) => `.${item}`).join(',')}
                disabled={upload.isPending}
                onChange={(event) => onPick(event.target.files?.[0])}
              />
            )}
          </Field>
        }
      />
      {file && progress === null && !upload.isPending && (
        <p className="muted">
          Dipilih: {file.name} ({formatFileSize(file.size)})
        </p>
      )}
      {progress !== null && (
        <div className="upload-progress" role="status">
          <progress value={Math.round(progress * 100)} max={100} aria-label="Kemajuan unggahan" />
          <span>{progress >= 1 ? 'Menyimpan ke Google Drive…' : `${Math.round(progress * 100)}%`}</span>
          <Button variant="ghost" size="sm" icon={X} onClick={() => abort.current?.abort()}>
            Batalkan
          </Button>
        </div>
      )}
    </section>
  );
}

function EditDialog({ item, onClose }: { item: MediaItem | null; onClose: () => void }) {
  const save = useAdminMutation({
    mutationFn: (values: DocumentFormValues) => updateMedia((item as MediaItem).id, toFields(values)),
    success: 'Data modul diperbarui',
    onSuccess: onClose,
  });

  return (
    <ModalDialog open={item !== null} onClose={onClose} label="Ubah data modul" className="modal">
      {item && (
        <div className="modal__body">
          <h2 className="modal__title">Ubah data modul</h2>
          <DocumentForm
            defaults={{
              title: item.title ?? '',
              subject: item.subject ?? '',
              grade: (DOCUMENT_GRADES as readonly string[]).includes(item.grade ?? '') ? (item.grade as DocumentFormValues['grade']) : '',
              school_year: item.school_year ?? '',
              description: item.description ?? '',
              visibility: item.visibility,
            }}
            submitLabel="Simpan"
            busyLabel="Menyimpan…"
            busy={save.isPending}
            onSubmit={(values) => save.mutate(values)}
          />
        </div>
      )}
    </ModalDialog>
  );
}

export function Documents() {
  useDocumentMeta('Modul ajar');
  const notify = useToast();
  const { confirm, dialog } = useConfirm();
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), 400);

  const filter = { search: debouncedSearch, subject: '', grade };
  const query = useQuery({
    queryKey: ['admin', 'documents', filter, page],
    queryFn: () => listMedia('document', filter, page),
    placeholderData: keepPreviousData,
  });

  const remove = useAdminMutation({ mutationFn: (id: string) => deleteMedia([id]), success: 'Modul dipindahkan ke trash Google Drive' });

  const onDelete = async (item: MediaItem) => {
    const ok = await confirm({
      title: 'Hapus modul ajar?',
      message: `"${item.title ?? item.original_name}" akan dihapus dari daftar dan dipindahkan ke trash Google Drive.`,
    });
    if (ok) remove.mutate(item.id);
  };

  const onDownload = async (item: MediaItem) => {
    setDownloading(item.id);
    try {
      await downloadMedia(item);
    } catch (error) {
      notify(describeError(error), 'error');
    } finally {
      setDownloading(null);
    }
  };

  const resetPage = (apply: () => void) => {
    apply();
    setPage(0);
  };

  return (
    <>
      <div className="admin__head">
        <h1 className="admin__title">Modul ajar</h1>
      </div>
      <UploadPanel />
      <div className="toolbar">
        <div className="field">
          <label className="field__label" htmlFor="doc-search">
            Cari judul atau mata pelajaran
          </label>
          <input id="doc-search" className="input" type="search" value={search} onChange={(event) => resetPage(() => setSearch(event.target.value))} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="doc-grade">
            Kelas
          </label>
          <select id="doc-grade" className="input" value={grade} onChange={(event) => resetPage(() => setGrade(event.target.value))}>
            <option value="">Semua</option>
            {DOCUMENT_GRADES.map((item) => (
              <option key={item} value={item}>
                {item === 'Umum' ? 'Umum' : `Kelas ${item}`}
              </option>
            ))}
          </select>
        </div>
      </div>
      <AsyncView query={query} isEmpty={(data) => data.rows.length === 0} empty={<EmptyBlock title="Belum ada modul ajar" text="Unggah modul pertama lewat formulir di atas." />}>
        {({ rows, total }) => {
          const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
          return (
            <>
              <div className="table-wrap" aria-busy={query.isFetching}>
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Modul</th>
                      <th scope="col">Mapel</th>
                      <th scope="col">Kelas</th>
                      <th scope="col">Ukuran</th>
                      <th scope="col">Akses</th>
                      <th scope="col">Diunggah</th>
                      <th scope="col">
                        <span className="visually-hidden">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className="table__title">{item.title ?? item.original_name}</span>
                          <br />
                          <span className="muted">{item.original_name}</span>
                        </td>
                        <td>{item.subject ?? '-'}</td>
                        <td>{item.grade ?? '-'}</td>
                        <td>{formatFileSize(item.size_bytes)}</td>
                        <td>{item.visibility === 'public' ? 'Publik' : 'Admin'}</td>
                        <td>{formatDate(item.created_at)}</td>
                        <td className="table__actions">
                          <button type="button" className="icon-button icon-button--light" aria-label={`Unduh ${item.title ?? item.original_name}`} disabled={downloading === item.id} onClick={() => void onDownload(item)}>
                            <Download size={18} aria-hidden="true" />
                          </button>
                          <button type="button" className="icon-button icon-button--light" aria-label={`Ubah ${item.title ?? item.original_name}`} onClick={() => setEditing(item)}>
                            <Pencil size={18} aria-hidden="true" />
                          </button>
                          <button type="button" className="icon-button icon-button--light" aria-label={`Hapus ${item.title ?? item.original_name}`} onClick={() => void onDelete(item)}>
                            <Trash2 size={18} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <nav className="pager" aria-label="Halaman">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                  Sebelumnya
                </Button>
                <span>
                  Halaman {page + 1} dari {pages} · {total} modul
                </span>
                <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                  Berikutnya
                </Button>
              </nav>
            </>
          );
        }}
      </AsyncView>
      <EditDialog item={editing} onClose={() => setEditing(null)} />
      {dialog}
    </>
  );
}
