import { HOME_SECTIONS, homeSectionPath } from '@/app/routes';
import { ButtonLink } from '@/components/ui/Button';
import { Photo } from '@/components/ui/Photo';
import { LOGO_URL, PHOTOS } from '@/data/photos';
import { SCHOOL } from '@/data/site';

const STATS = [
  { value: String(SCHOOL.foundedYear), label: 'Tahun berdiri' },
  { value: '3', label: 'Jenjang: MI, MTs, MA' },
  { value: '50', label: 'Santri diwisuda tahfiz' },
] as const;

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__grid">
        <div className="hero__content">
          <p className="hero__place">
            <span className="hero__dot" aria-hidden="true" />
            Kuripan, Lombok Barat · NTB
          </p>
          <h1 id="hero-title">
            Tempat tumbuhnya <em>penghafal Al&#8209;Qur’an</em> yang berakhlak mulia.
          </h1>
          <p className="hero__lead">
            {SCHOOL.name} membina santri dari MI, MTs, hingga MA lewat tahfiz, kajian kitab kuning, dan pembiasaan
            bahasa Arab serta Inggris.
          </p>
          <div className="hero__actions">
            <ButtonLink to={homeSectionPath(HOME_SECTIONS.form)} variant="primary" size="lg">
              Daftar santri baru
            </ButtonLink>
            <ButtonLink to={homeSectionPath(HOME_SECTIONS.donation)} variant="outline" size="lg">
              Berdonasi
            </ButtonLink>
          </div>
          <dl className="hero__stats">
            {STATS.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero__collage">
          <Photo className="hero__arch" photo={PHOTOS.hero} width={560} height={700} priority />
          <Photo className="hero__round" photo={PHOTOS.heroSide} width={220} height={220} priority />
          <Photo className="hero__tile" photo={PHOTOS.heroSmall} width={260} height={180} priority />
          <div className="hero__seal">
            <img src={LOGO_URL} alt={`Lambang ${SCHOOL.foundation}`} width={84} height={84} />
          </div>
        </div>
      </div>
    </section>
  );
}
