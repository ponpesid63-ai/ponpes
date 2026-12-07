import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HOME_SECTIONS, homeSectionPath } from '@/app/routes';
import { LEVEL_INFO } from '@/data/site';

export function LevelsSection() {
  return (
    <section id={HOME_SECTIONS.levels} className="section section--tight" aria-labelledby="jenjang-title">
      <div className="container">
        <header className="section__head section__head--center">
          <p className="eyebrow">Jenjang pendidikan</p>
          <h2 id="jenjang-title">Tiga jenjang, satu pembinaan yang berkesinambungan.</h2>
        </header>
        <ul className="levels">
          {LEVEL_INFO.map((level) => (
            <li key={level.code} className="level" data-tone={level.tone}>
              <span className="level__code" aria-hidden="true">
                {level.code}
              </span>
              <div>
                <h3 className="level__name">{level.name}</h3>
                <p className="level__age">{level.age}</p>
                <p>{level.text}</p>
              </div>
              <Link className="level__link" to={homeSectionPath(HOME_SECTIONS.form)}>
                Daftar {level.code} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
