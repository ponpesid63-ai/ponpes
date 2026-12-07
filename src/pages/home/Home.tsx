import { useDocumentMeta } from '@/lib/hooks';
import { SCHOOL } from '@/data/site';
import { AchievementsSection } from './AchievementsSection';
import { AdmissionsSection } from './AdmissionsSection';
import { DonationSection } from './DonationSection';
import { GallerySection } from './GallerySection';
import { Hero } from './Hero';
import { LevelsSection } from './LevelsSection';
import { ProfileSection } from './ProfileSection';
import { ProgramsSection } from './ProgramsSection';
import { RhythmSection } from './RhythmSection';

export function Home() {
  useDocumentMeta(undefined, `${SCHOOL.name}: ${SCHOOL.tagline}. Jenjang MI, MTs, MA, pendaftaran santri baru, dan donasi.`);
  return (
    <>
      <Hero />
      <LevelsSection />
      <ProfileSection />
      <ProgramsSection />
      <RhythmSection />
      <AchievementsSection />
      <GallerySection />
      <DonationSection />
      <AdmissionsSection />
    </>
  );
}
