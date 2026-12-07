import { HOME_SECTIONS } from '@/app/routes';
import { DAILY_RHYTHM } from '@/data/site';

export function RhythmSection() {
  return (
    <section id={HOME_SECTIONS.rhythm} className="section section--pattern" aria-labelledby="kegiatan-title">
      <div className="container">
        <header className="section__head">
          <h2 id="kegiatan-title">Sehari di pondok</h2>
          <p className="lead">Jadwal santri terisi dari pagi sampai malam, bergantian antara sekolah, hafalan, kitab, dan bahasa.</p>
        </header>
        <ol className="rhythm">
          {DAILY_RHYTHM.map(({ icon: Icon, time, title, text }) => (
            <li key={time} className="rhythm__step">
              <span className="rhythm__icon">
                <Icon size={22} aria-hidden="true" />
              </span>
              <p className="rhythm__time">{time}</p>
              <h3 className="rhythm__title">{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
