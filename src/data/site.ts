import {
  BookMarked,
  BookOpenCheck,
  Baby,
  GraduationCap,
  HandHeart,
  Languages,
  type LucideIcon,
  Medal,
  MoonStar,
  ScrollText,
  Shield,
  Sun,
  Sunrise,
  Sunset,
  Users,
} from 'lucide-react';

export const SCHOOL = {
  name: "Pondok Pesantren NU Ijtihadul Mu'minin Kuripan",
  shortName: 'PONPES IMK',
  suffix: "NU Ijtihadul Mu'minin Kuripan",
  accreditation: 'Lombok Barat · NTB',
  arabicName: 'مؤسسة معهد نهضة العلماء اجتهاد المؤمنين كوريفان',
  foundation: "Yayasan Ponpes NU Ijtihadul Mu'minin Kuripan",
  tagline: "Mencetak generasi penghafal Al-Qur'an yang berakhlak mulia di Lombok Barat",
  foundedYear: 2015,
} as const;

export const CONTACT = {
  phoneDisplay: '0878-6464-6480',
  whatsappId: '6287864646480',
  address:
    "Jl. Pramuka No. 05, Dusun Perengge Dalem, Desa Kuripan Utara, Kec. Kuripan, Kab. Lombok Barat, NTB 83362",
  region: 'Kuripan, Lombok Barat, Nusa Tenggara Barat',
} as const;

export const SOCIAL_LINKS = [
  { id: 'instagram', label: 'Instagram pesantren', url: 'https://www.instagram.com/ponpesijtihadul/' },
  {
    id: 'facebook',
    label: 'Facebook pesantren',
    url: 'https://www.facebook.com/ponpes.nu.ijtihadul.mu.minin',
  },
] as const;

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${SCHOOL.name}, ${CONTACT.address}`,
)}`;

export const WHATSAPP_MESSAGES = {
  inquiry: `Assalamu'alaikum, saya ingin bertanya soal penerimaan santri baru ${SCHOOL.name}.`,
  registered: (parentName: string, studentName: string) =>
    `Assalamu'alaikum, saya ${parentName} sudah mengisi formulir pendaftaran santri ${SCHOOL.shortName} atas nama ${studentName}.`,
} as const;

export const PPDB = {
  label: 'Penerimaan santri baru',
  headline: 'Titipkan putra-putri Anda untuk belajar dan menghafal Al-Qur’an.',
  lead: 'Isi formulir atau hubungi admin lewat WhatsApp. Kami sampaikan informasi jenjang, rincian biaya, dan jadwal seleksi.',
} as const;

export const PROFILE = {
  title: 'Pondok yang tumbuh dari kecintaan pada Al-Qur’an.',
  intro: [
    `Pondok Pesantren NU Ijtihadul Mu'minin Kuripan, yang akrab disebut IMK, berdiri pada tahun ${SCHOOL.foundedYear} di Dusun Perengge Dalem, Desa Kuripan Utara, Kecamatan Kuripan, Lombok Barat. Pesantren ini dipimpin oleh TGH. Sahibudin, S.HI., M.H. sebagai Mudirul 'Am.`,
    "Fokus utamanya mencetak penghafal Al-Qur'an, memperkuat kajian kitab kuning, dan membekali santri dengan dua bahasa: Arab dan Inggris. Di bawah naungan yayasan, pesantren juga mengelola pendidikan formal MI, MTs, dan MA, serta lembaga sosial untuk anak dan lansia.",
  ],
  quote: "Mencetak generasi penghafal Al-Qur'an yang berakhlak mulia.",
} as const;

export const FACTS: readonly { label: string; value: string }[] = [
  { label: 'Berdiri', value: `${SCHOOL.foundedYear} (SK Menkumham 11 Desember 2015)` },
  { label: "Mudirul 'Am", value: 'TGH. Sahibudin, S.HI., M.H.' },
  { label: 'Pendidikan formal', value: 'MI, MTs, dan MA' },
  { label: 'Afiliasi', value: 'Nahdlatul Ulama' },
  { label: 'Lokasi', value: 'Perengge Dalem, Kuripan Utara, Lombok Barat' },
];

export interface Highlight {
  icon: LucideIcon;
  title: string;
  text: string;
}

export const HIGHLIGHTS: readonly Highlight[] = [
  {
    icon: BookOpenCheck,
    title: "Tahfizul Qur'an",
    text: "Program unggulan hafalan Al-Qur'an dengan setoran harian.",
  },
  {
    icon: ScrollText,
    title: 'Kitab kuning',
    text: 'Kajian kitab klasik secara bertahap dan terbimbing.',
  },
  { icon: Languages, title: 'Bahasa Arab & Inggris', text: 'Pembiasaan dua bahasa dalam kegiatan harian.' },
  {
    icon: Medal,
    title: 'Berprestasi',
    text: 'Juara tingkat kabupaten hingga provinsi di berbagai lomba.',
  },
];

export const GUIDANCE = {
  title: 'Arah pembinaan santri',
  lead: 'Pembinaan di IMK berjalan setiap hari, dari subuh sampai malam, dengan perhatian khusus bagi santri yang perlu dikejar.',
  points: [
    {
      title: "Fondasi Al-Qur'an",
      text: "Tahsin, muroja'ah, dan setoran hafalan menjadi kegiatan inti, termasuk bimbingan khusus bagi santri yang hafalannya masih lemah.",
    },
    {
      title: 'Penguatan kitab kuning',
      text: 'Santri belajar kitab setelah Zuhur dan Ashar. Kelas akhir MTs mendapat pengajian lanjutan untuk mempercepat pemahaman.',
    },
    {
      title: 'Dua bahasa',
      text: 'Bahasa Arab dan Inggris dilatih rutin sehingga santri berani berkomunikasi dan siap berlomba.',
    },
    {
      title: 'Karakter dan kebersamaan',
      text: 'Pencak silat PSHT, kegiatan sosial, serta pembinaan oleh kakak kelas menumbuhkan disiplin dan kepedulian.',
    },
  ],
} as const;

export interface Program {
  icon: LucideIcon;
  title: string;
  text: string;
}

export const PROGRAMS: readonly Program[] = [
  {
    icon: BookOpenCheck,
    title: "Tahfizul Qur'an",
    text: "Program unggulan pesantren: menghafal, muroja'ah, dan setoran hafalan setelah Ashar. Santri dibimbing hingga wisuda tahfiz dan khotmul Qur'an.",
  },
  {
    icon: ScrollText,
    title: 'Kitab Kuning & Diniyah',
    text: 'Kajian kitab kuning, TPQ Diniyah Assyafiiyah, dan Majelis Taklim Ijtihadul Mu’minin untuk memperdalam ilmu agama.',
  },
  {
    icon: Languages,
    title: 'Bahasa Arab & Inggris',
    text: 'Pendalaman dua bahasa setelah Ashar agar santri terbiasa membaca, berbicara, dan mengikuti perlombaan bahasa.',
  },
  {
    icon: Shield,
    title: 'Pencak Silat PSHT',
    text: 'Latihan silat dan kenaikan sabuk bagi santri. Pesantren meraih juara umum cabang silat PSHT tingkat provinsi.',
  },
];

export interface Institution {
  icon: LucideIcon;
  title: string;
  text: string;
}

export const INSTITUTIONS: readonly Institution[] = [
  {
    icon: GraduationCap,
    title: 'MI (Madrasah Ibtidaiyah)',
    text: 'Jenjang dasar yang menanamkan bacaan Al-Qur’an, adab, dan kebiasaan belajar sejak dini.',
  },
  {
    icon: GraduationCap,
    title: "MTs Al-Mu'min Perengge",
    text: 'Madrasah Tsanawiyah swasta di bawah yayasan, memadukan kurikulum madrasah dengan pembinaan pesantren.',
  },
  {
    icon: GraduationCap,
    title: "MA Al-Mu'min Perengge",
    text: 'Madrasah Aliyah swasta di Kuripan, melanjutkan pembinaan tahfiz, kitab, dan bahasa bagi santri tingkat atas.',
  },
  {
    icon: Baby,
    title: "PAUD Islam Ijtihadul Mu'minin",
    text: 'Pendidikan anak usia dini berbasis nilai Islam di Dusun Perengge Dalem.',
  },
  {
    icon: BookMarked,
    title: 'TPQ Diniyah Assyafiiyah',
    text: "Tempat pendidikan Al-Qur'an dan diniyah untuk anak-anak sekitar pondok.",
  },
  {
    icon: Users,
    title: 'Majelis Taklim',
    text: 'Pengajian rutin untuk masyarakat Kuripan dan sekitarnya.',
  },
  {
    icon: HandHeart,
    title: 'LKSA & LKSLU',
    text: 'Lembaga Kesejahteraan Sosial Anak dan Lanjut Usia sebagai wujud kepedulian sosial yayasan.',
  },
];

export interface DayStep {
  icon: LucideIcon;
  time: string;
  title: string;
  text: string;
}

export const DAILY_RHYTHM: readonly DayStep[] = [
  { icon: Sunrise, time: 'Pagi', title: 'Mengaji lalu sekolah', text: 'Hari dibuka dengan mengaji, dilanjutkan pendidikan formal di madrasah.' },
  { icon: Sun, time: 'Zuhur', title: "Berjamaah dan muroja'ah", text: "Santri penghafal mengulang hafalan, santri kitab belajar kitab kuning." },
  { icon: Sunset, time: 'Ashar', title: 'Setoran dan pendalaman', text: 'Setoran hafalan, pengajian kitab kuning, dan pendalaman dua bahasa.' },
  { icon: MoonStar, time: 'Magrib–Isya', title: 'Tahsin lalu istirahat', text: "Setelah Magrib santri memperkuat tahsin Al-Qur'an, lalu beristirahat selepas Isya." },
];

export interface Achievement {
  title: string;
  text: string;
  level: string;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    level: 'Provinsi',
    title: 'Juara I Silat PSHT',
    text: 'Santri meraih medali emas di tingkat provinsi NTB, sekaligus juara umum karena juga merebut juara II dan III.',
  },
  {
    level: 'Kabupaten',
    title: 'Juara Tahfidz',
    text: "Santri meraih juara pada lomba hafalan Al-Qur'an tingkat Kabupaten Lombok Barat.",
  },
  {
    level: 'Kabupaten',
    title: 'Juara II Bahasa Arab',
    text: 'Jurusan bahasa yang baru dirintis sudah bersaing dengan pondok pesantren se-Lombok Barat.',
  },
  {
    level: 'Kabupaten',
    title: 'Juara II Pidato Moderasi Beragama',
    text: 'Santri MA mewakili pesantren pada lomba antar pondok pesantren dan madrasah aliyah se-Lombok Barat.',
  },
];

export const MILESTONES = {
  graduates: 50,
  khatam: 5,
  note: "Pada Harlah ke-7, 50 santri dan santriwati diwisuda tahfiz dan 5 peserta khotmul Qur'an.",
} as const;

export const ACADEMICS = {
  title: 'Belajar sepanjang hari, dibina sepenuh hati.',
  lead: "Pendidikan formal MI, MTs, dan MA berjalan beriringan dengan program pesantren: tahfiz, kitab kuning, dan dua bahasa.",
  curriculum:
    "Santri menempuh pendidikan formal di MI, MTs, atau MA pada pagi hari, lalu melanjutkan program pesantren: muroja'ah, setoran hafalan, kitab kuning, dan pendalaman bahasa Arab serta Inggris. Santri yang masih lemah dibimbing khusus, sebagian oleh kakak kelasnya.",
} as const;

export const ADMISSION_STEPS = [
  {
    title: 'Isi formulir',
    text: 'Pilih jenjang MI, MTs, atau MA, lalu isi data singkat calon santri dan wali.',
  },
  {
    title: 'Konfirmasi dan seleksi',
    text: 'Admin menghubungi lewat WhatsApp yang didaftarkan untuk mengatur jadwal seleksi.',
  },
  {
    title: 'Pengumuman dan daftar ulang',
    text: 'Hasil dan rincian biaya disampaikan langsung kepada orang tua.',
  },
] as const;

export const FAQ = [
  {
    question: 'Bagaimana cara mendaftar?',
    answer:
      'Isi formulir pendaftaran di beranda, atau hubungi admin lewat WhatsApp. Admin akan menghubungi Anda untuk jadwal seleksi.',
  },
  {
    question: 'Apa saja program unggulan pesantren?',
    answer:
      "Tahfizul Qur'an, kajian kitab kuning, serta pengembangan bahasa Arab dan Inggris. Santri juga bisa mengikuti latihan pencak silat PSHT.",
  },
  {
    question: 'Jenjang pendidikan formal apa yang tersedia?',
    answer:
      "Tersedia MI, MTs, dan MA. Pilih jenjang saat mengisi formulir; admin menyampaikan informasi kelas yang dibuka pada tahun ajaran berjalan.",
  },
  {
    question: 'Bagaimana kegiatan santri sehari-hari?',
    answer: ACADEMICS.curriculum,
  },
  {
    question: 'Berapa biaya masuknya?',
    answer:
      'Rincian biaya disampaikan langsung oleh admin agar sesuai dengan ketentuan tahun ajaran yang berjalan. Silakan hubungi kami lewat WhatsApp.',
  },
] as const;

export const ARTICLE_CATEGORIES = ['Umum', 'Akademik', 'Prestasi', 'Kegiatan', 'PPDB'] as const;

export interface LevelInfo {
  code: 'MI' | 'MTs' | 'MA';
  name: string;
  age: string;
  text: string;
  tone: 'leaf' | 'gold' | 'teal';
}

export const LEVEL_INFO: readonly LevelInfo[] = [
  {
    code: 'MI',
    name: 'Madrasah Ibtidaiyah',
    age: 'Jenjang dasar',
    text: 'Dasar membaca Al-Qur’an, adab sehari-hari, dan kebiasaan belajar yang menyenangkan.',
    tone: 'leaf',
  },
  {
    code: 'MTs',
    name: 'Madrasah Tsanawiyah',
    age: 'Jenjang menengah pertama',
    text: 'Hafalan mulai dikuatkan, kitab kuning dikenalkan, dan dua bahasa dilatih rutin.',
    tone: 'gold',
  },
  {
    code: 'MA',
    name: 'Madrasah Aliyah',
    age: 'Jenjang menengah atas',
    text: 'Pendalaman tahfiz, kajian kitab, dan bekal berorganisasi serta berpidato.',
    tone: 'teal',
  },
];

/** Isi rekening/QRIS di sini bila sudah ada. Selama kosong, donatur diarahkan konfirmasi lewat WhatsApp. */
export const DONATION = {
  label: 'Open donasi',
  headline: 'Ikut menjaga ilmu tetap menyala di Kuripan.',
  lead: 'Donasi Anda membantu kebutuhan belajar santri, pembangunan sarana pesantren, dan santunan bagi anak yatim dan lansia di bawah yayasan.',
  channels: [] as readonly { name: string; accountNumber: string; accountName: string }[],
  qrisUrl: '',
  causes: [
    { title: 'Wakaf & pembangunan', text: 'Ruang belajar, asrama, dan sarana ibadah.' },
    { title: 'Beasiswa santri', text: 'Biaya belajar bagi santri yang kurang mampu.' },
    { title: 'Santunan sosial', text: 'Anak yatim dan lansia di LKSA dan LKSLU.' },
    { title: "Mushaf & kitab", text: "Al-Qur'an dan kitab untuk setoran dan kajian." },
  ],
  whatsappMessage: `Assalamu'alaikum, saya ingin berdonasi untuk ${SCHOOL.name}. Mohon informasi rekening dan jenis donasinya.`,
} as const;
