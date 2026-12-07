import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageBanner } from '@/components/layout/PageBanner';
import { AsyncView } from '@/components/ui/AsyncView';
import { useModules } from '@/lib/api/hooks';
import { formatDate } from '@/lib/format';
import { useDebouncedValue, useDocumentMeta } from '@/lib/hooks';
import { mediaPublicUrl, moduleDownloadUrl } from '@/lib/mediaUrl';
import type { PublicModule } from '@/lib/supabase/types';

const GRADE_OPTIONS = ['7', '8', '9', 'Umum'] as const;

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
const extensionLabel = (name: string) => (name.split('.').pop() ?? 'file').toUpperCase();

export function Modules() {
  useDocumentMeta('Modul ajar', "Unduh modul ajar umum Pondok Pesantren NU Ijtihadul Mu'minin Kuripan.");
  const query = useModules();
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState('');
  const term = useDebouncedValue(search.trim().toLowerCase(), 200);

  const filter = useMemo(
    () => (items: PublicModule[]) =>
      items.filter(
        (item) =>
          (!grade || item.grade === grade) &&
          (!term || [item.title, item.subject, item.description].join(' ').toLowerCase().includes(term)),
      ),
    [grade, term],
  );

  return (
    <>
      <PageBanner title="Modul ajar" lead="Modul ajar umum yang dapat diunduh oleh ustadz, santri, dan wali santri." />
      <section className="section">
        <div className="container container--narrow">
          <div className="form__row">
            <div className="field">
              <label className="field__label" htmlFor="module-search">Cari modul</label>
              <input id="module-search" className="input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="module-grade">Kelas</label>
              <select id="module-grade" className="input" value={grade} onChange={(event) => setGrade(event.target.value)}>
                <option value="">Semua kelas</option>
                {GRADE_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option === 'Umum' ? 'Umum' : `Kelas ${option}`}</option>
                ))}
              </select>
            </div>
          </div>
          <AsyncView
            query={query}
            isEmpty={(data) => data.length === 0}
            empty={<p className="muted">Belum ada modul ajar yang dipublikasikan.</p>}
          >
            {(items) => {
              const shown = filter(items);
              if (shown.length === 0) return <p className="muted">Tidak ada modul yang cocok dengan pencarian.</p>;
              return (
                <ul className="stack">
                  {shown.map((item) => (
                    <li key={item.id}>
                      <article className="card announcement">
                        <time dateTime={item.created_at} className="muted">{formatDate(item.created_at)}</time>
                        <h2 className="announcement__title">{item.title ?? item.original_name}</h2>
                        <p className="muted">
                          {[item.subject, item.grade && (item.grade === 'Umum' ? 'Umum' : `Kelas ${item.grade}`), item.school_year].filter(Boolean).join(' · ')}
                        </p>
                        {item.description && <p className="announcement__text">{item.description}</p>}
                        <p>
                          <a
                            className="button button--outline button--sm"
                            href={mediaPublicUrl(moduleDownloadUrl(item.id)) ?? moduleDownloadUrl(item.id)}
                            rel="noopener noreferrer"
                          >
                            <Download size={16} aria-hidden="true" /> Unduh {extensionLabel(item.original_name)} · {formatSize(item.size_bytes)}
                          </a>
                        </p>
                      </article>
                    </li>
                  ))}
                </ul>
              );
            }}
          </AsyncView>
        </div>
      </section>
    </>
  );
}
