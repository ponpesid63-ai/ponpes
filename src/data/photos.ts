// Foto sementara (dari berkas sebelumnya) sampai foto pesantren sendiri diunggah. Ganti berkas di src/assets/images
// dengan nama yang sama, atau unggah lewat album galeri di panel admin.
const imageUrls = import.meta.glob<string>('../assets/images/*.{webp,jpeg}', {
  eager: true,
  import: 'default',
  query: '?url',
});

const findImage = (file: string): string =>
  imageUrls[`../assets/images/${file}.webp`] ?? imageUrls[`../assets/images/${file}.jpeg`] ?? '';

// Latar logo sudah transparan, jadi aman di atas warna gelap maupun terang.
export const LOGO_URL = findImage('logo');
export const LOGO_SMALL_URL = findImage('logo-sm');

export interface PlaceholderPhoto {
  src: string;
  alt: string;
  zoom?: number;
}

const photo = (file: string, alt: string, zoom?: number): PlaceholderPhoto => ({
  src: findImage(file),
  alt,
  ...(zoom ? { zoom } : {}),
});

// Foto dari berkas sebelumnya punya bingkai warna bawaan; zoom memotong bingkainya.
export const PHOTOS = {
  hero: photo('musalla', 'Musala tempat santri berjamaah'),
  heroSide: photo('school5', 'Santri belajar di kelas', 1.14),
  heroSmall: photo('library', 'Perpustakaan'),
  about: photo('school8', 'Kebersamaan santri dan guru', 1.1),
  strip: [
    photo('school9', 'Guru di lingkungan sekolah', 1.12),
    photo('library', 'Perpustakaan'),
    photo('school5', 'Kegiatan belajar santri', 1.14),
    photo('musalla', 'Musala'),
  ],
} as const;
