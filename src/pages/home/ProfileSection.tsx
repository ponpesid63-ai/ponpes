import { HOME_SECTIONS } from '@/app/routes';
import { Photo } from '@/components/ui/Photo';
import { PHOTOS } from '@/data/photos';
import { FACTS, GUIDANCE, PROFILE } from '@/data/site';

export function ProfileSection() {
  return (
    <section id={HOME_SECTIONS.profile} className="section" aria-labelledby="profil-title">
      <div className="container about">
        <figure className="about__figure">
          <Photo className="about__photo" photo={PHOTOS.about} width={640} height={560} />
          <figcaption className="about__quote">{PROFILE.quote}</figcaption>
        </figure>
        <div className="about__text">
          <p className="eyebrow">Tentang pesantren</p>
          <h2 id="profil-title">{PROFILE.title}</h2>
          {PROFILE.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <dl className="about__facts">
            {FACTS.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div id={HOME_SECTIONS.guidance} className="container guide">
        <header className="guide__head">
          <p className="eyebrow">Arah pembinaan</p>
          <h3>{GUIDANCE.title}</h3>
          <p className="lead">{GUIDANCE.lead}</p>
        </header>
        <ol className="guide__list">
          {GUIDANCE.points.map((point) => (
            <li key={point.title}>
              <h4>{point.title}</h4>
              <p>{point.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
