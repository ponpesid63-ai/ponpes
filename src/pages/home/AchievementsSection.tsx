import { Trophy } from 'lucide-react';
import { HOME_SECTIONS } from '@/app/routes';
import { ACHIEVEMENTS, MILESTONES } from '@/data/site';

export function AchievementsSection() {
  return (
    <section id={HOME_SECTIONS.achievements} className="section section--teal on-dark" aria-labelledby="prestasi-title">
      <div className="container achieve">
        <header className="achieve__head">
          <p className="eyebrow eyebrow--gold">Prestasi santri</p>
          <h2 id="prestasi-title">Hasil pembinaan yang istikamah.</h2>
          <dl className="achieve__numbers">
            <div>
              <dt>santri diwisuda tahfiz</dt>
              <dd>{MILESTONES.graduates}</dd>
            </div>
            <div>
              <dt>peserta khotmul Qur’an</dt>
              <dd>{MILESTONES.khatam}</dd>
            </div>
          </dl>
          <p className="achieve__note">{MILESTONES.note}</p>
        </header>
        <ul className="achieve__list">
          {ACHIEVEMENTS.map((item) => (
            <li key={item.title} className="trophy">
              <Trophy size={22} aria-hidden="true" className="trophy__icon" />
              <div>
                <p className="trophy__level">{item.level}</p>
                <h3 className="trophy__title">{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
