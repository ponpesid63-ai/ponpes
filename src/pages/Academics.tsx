import { HOME_SECTIONS, homeSectionPath } from '@/app/routes';
import { PageBanner } from '@/components/layout/PageBanner';
import { ButtonLink } from '@/components/ui/Button';
import { ACADEMICS, INSTITUTIONS } from '@/data/site';
import { useDocumentMeta } from '@/lib/hooks';
import { RhythmSection } from './home/RhythmSection';

export function Academics() {
  useDocumentMeta('Pendidikan', ACADEMICS.lead);
  return (
    <>
      <PageBanner title={ACADEMICS.title} lead={ACADEMICS.lead} />
      <section className="section" aria-labelledby="kurikulum-title">
        <div className="container prose">
          <h2 id="kurikulum-title">Pola belajar santri</h2>
          <p className="lead">{ACADEMICS.curriculum}</p>
        </div>
      </section>
      <section className="section section--mint" aria-labelledby="lembaga-title">
        <div className="container">
          <header className="section__head">
            <h2 id="lembaga-title">Lembaga di bawah yayasan</h2>
            <p className="lead">Satu keluarga besar yang melayani pendidikan dan kesejahteraan masyarakat Kuripan.</p>
          </header>
          <ul className="card-grid card-grid--3">
            {INSTITUTIONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="card">
                <Icon size={28} aria-hidden="true" className="card__icon" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <RhythmSection />
      <section className="section section--center section--sand">
        <div className="container">
          <h2>Tertarik menjadi santri?</h2>
          <p className="lead">Isi formulir pendaftaran, admin akan menghubungi Anda lewat WhatsApp.</p>
          <ButtonLink to={homeSectionPath(HOME_SECTIONS.form)} variant="primary" size="lg">
            Daftar santri baru
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
