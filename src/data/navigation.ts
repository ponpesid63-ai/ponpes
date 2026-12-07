import { HOME_SECTIONS, ROUTES, homeSectionPath } from '@/app/routes';

export interface NavLeaf {
  label: string;
  to: string;
  hint?: string;
}

export interface NavGroup {
  label: string;
  items: readonly NavLeaf[];
}

export type NavEntry = NavLeaf | NavGroup;

export const isNavGroup = (entry: NavEntry): entry is NavGroup => 'items' in entry;

export const NAV: readonly NavEntry[] = [
  {
    label: 'Profil',
    items: [
      { label: 'Tentang pesantren', to: homeSectionPath(HOME_SECTIONS.profile), hint: 'Sejarah dan pimpinan' },
      { label: 'Arah pembinaan', to: homeSectionPath(HOME_SECTIONS.guidance), hint: 'Cara kami membina santri' },
      { label: 'Prestasi', to: homeSectionPath(HOME_SECTIONS.achievements), hint: 'Juara santri' },
    ],
  },
  { label: 'Jenjang', to: homeSectionPath(HOME_SECTIONS.levels) },
  { label: 'Program', to: homeSectionPath(HOME_SECTIONS.programs) },
  { label: 'Pendidikan', to: ROUTES.academics },
  { label: 'Galeri', to: ROUTES.gallery },
  {
    label: 'Informasi',
    items: [
      { label: 'Berita', to: ROUTES.news, hint: 'Kabar dari pesantren' },
      { label: 'Pengumuman', to: ROUTES.announcements, hint: 'Info penting untuk wali santri' },
      { label: 'Video', to: ROUTES.videos, hint: 'Dokumentasi kegiatan' },
      { label: 'Modul ajar', to: ROUTES.modules, hint: 'Bahan belajar untuk diunduh' },
    ],
  },
  { label: 'Kontak', to: ROUTES.contact },
  { label: 'Donasi', to: homeSectionPath(HOME_SECTIONS.donation) },
];

export const DONATION_LINK: NavLeaf = {
  label: 'Donasi',
  to: homeSectionPath(HOME_SECTIONS.donation),
};

export const ADMISSION_LINK: NavLeaf = {
  label: 'Daftar santri baru',
  to: homeSectionPath(HOME_SECTIONS.admissions),
};

export const FOOTER_COLUMNS: readonly { title: string; links: readonly NavLeaf[] }[] = [
  {
    title: 'Pesantren',
    links: [
      { label: 'Tentang pesantren', to: homeSectionPath(HOME_SECTIONS.profile) },
      { label: 'Arah pembinaan', to: homeSectionPath(HOME_SECTIONS.guidance) },
      { label: 'Jenjang', to: homeSectionPath(HOME_SECTIONS.levels) },
  { label: 'Program', to: homeSectionPath(HOME_SECTIONS.programs) },
      { label: 'Prestasi', to: homeSectionPath(HOME_SECTIONS.achievements) },
      { label: 'Pendidikan', to: ROUTES.academics },
      { label: 'Galeri', to: ROUTES.gallery },
      { label: 'Modul ajar', to: ROUTES.modules },
      DONATION_LINK,
      ADMISSION_LINK,
    ],
  },
  {
    title: 'Informasi',
    links: [
      { label: 'Berita', to: ROUTES.news },
      { label: 'Pengumuman', to: ROUTES.announcements },
      { label: 'Video', to: ROUTES.videos },
      { label: 'Kontak', to: ROUTES.contact },
    ],
  },
];

export function collectNavLinks(): NavLeaf[] {
  const fromNav = NAV.flatMap((entry) => (isNavGroup(entry) ? [...entry.items] : [entry]));
  const fromFooter = FOOTER_COLUMNS.flatMap((column) => [...column.links]);
  return [...fromNav, ADMISSION_LINK, ...fromFooter];
}

export function isLeafActive(leaf: NavLeaf, pathname: string): boolean {
  if (leaf.to.includes('#')) return false;
  return leaf.to === '/' ? pathname === '/' : pathname === leaf.to || pathname.startsWith(`${leaf.to}/`);
}
