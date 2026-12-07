import { HOME_SECTIONS } from '@/app/routes';
import { GUIDANCE } from '@/data/site';

export function GuidanceSection() {
  return (
    <section id={HOME_SECTIONS.guidance} className="section section--dark on-dark" aria-labelledby="pembinaan-title">
      <div className="container guidance">
        <div className="guidance__intro">
          <h2 id="pembinaan-title">{GUIDANCE.title}</h2>
          <p className="lead">{GUIDANCE.lead}</p>
        </div>
        <ol className="guidance__list">
          {GUIDANCE.points.map((point) => (
            <li key={point.title} className="guidance__item">
              <h3 className="guidance__title">{point.title}</h3>
              <p>{point.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
