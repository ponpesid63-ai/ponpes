import { HOME_SECTIONS } from '@/app/routes';
import { PROGRAMS } from '@/data/site';

export function ProgramsSection() {
  const [lead, ...rest] = PROGRAMS;
  if (!lead) return null;
  const LeadIcon = lead.icon;
  return (
    <section id={HOME_SECTIONS.programs} className="section section--forest" aria-labelledby="program-title">
      <div className="container">
        <header className="section__head">
          <p className="eyebrow eyebrow--gold">Program unggulan</p>
          <h2 id="program-title">Empat jalur untuk membentuk santri yang utuh.</h2>
        </header>
        <div className="bento">
          <article className="bento__main">
            <LeadIcon size={40} aria-hidden="true" />
            <h3>{lead.title}</h3>
            <p>{lead.text}</p>
          </article>
          {rest.map(({ icon: Icon, title, text }, index) => (
            <article key={title} className="bento__item" data-n={index + 1}>
              <Icon size={28} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
