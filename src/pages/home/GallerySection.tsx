import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HOME_SECTIONS, ROUTES } from '@/app/routes';
import { Photo } from '@/components/ui/Photo';
import { PHOTOS } from '@/data/photos';

export function GallerySection() {
  return (
    <section id={HOME_SECTIONS.gallery} className="section" aria-labelledby="sekilas-title">
      <div className="container">
        <header className="section__head section__head--row">
          <div>
            <p className="eyebrow">Sekilas pesantren</p>
            <h2 id="sekilas-title">Hari-hari santri di Kuripan.</h2>
          </div>
          <Link className="link-arrow" to={ROUTES.gallery}>
            Lihat galeri <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </header>
        <ul className="strip">
          {PHOTOS.strip.map((photo, index) => (
            <li key={`${photo.src}-${index}`}>
              <Photo photo={photo} width={420} height={520} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
