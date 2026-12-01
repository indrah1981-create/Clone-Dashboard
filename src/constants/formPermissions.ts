import { UserRole } from '../types/dlh';

export interface FormAuthorityItem {
  id: string;
  label: string;
  description: string;
}

export interface BidangAuthorityGroup {
  bidang: string;
  shortLabel: string;
  forms: FormAuthorityItem[];
}

export const BIDANG_DLH_LIST: string[] = [
  'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)',
  'Bidang Tata Lingkungan dan Kehutanan',
  'Bidang Pengelolaan Sampah, Kebersihan & Limbah B3',
  'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan',
  'Bidang Penaatan dan Peningkatan Kapasitas Lingkungan'
];

export const FORM_BIDANG_GROUPS: BidangAuthorityGroup[] = [
  {
    bidang: 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)',
    shortLabel: 'Sekretariat',
    forms: [
      {
        id: 'profil-kantor',
        label: 'Profil Kantor DLH',
        description: 'Identitas instansi & bagan struktur organisasi'
      },
      {
        id: 'program',
        label: 'Program & Kegiatan',
        description: 'Daftar program, sub-kegiatan DPA & dokumen PDF'
      },
      {
        id: 'realisasi-pendapatan',
        label: 'Realisasi Anggaran Pendapatan',
        description: 'Input jenis pendapatan, anggaran, realisasi keuangan (PAD) & persentase'
      },
      {
        id: 'realisasi-anggaran',
        label: 'Realisasi Anggaran Pertahun',
        description: 'Serapan keuangan & fisik bulanan DPA'
      },
      {
        id: 'evaluasi',
        label: 'Laporan Evaluasi',
        description: 'Laporan komprehensif kinerja & pengesahan Kepala Dinas'
      }
    ]
  },
  {
    bidang: 'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan',
    shortLabel: 'Pengendalian Pencemaran',
    forms: [
      {
        id: 'iklh',
        label: 'IKLH',
        description: 'Rekapitulasi & pembobotan Indeks Kualitas Lingkungan Hidup'
      },
      {
        id: 'ika',
        label: 'Kualitas Air (IKA)',
        description: 'Titik pantau sungai & hasil uji laboratorium air'
      },
      {
        id: 'iku',
        label: 'Kualitas Udara (IKU & ISPU)',
        description: 'Indeks kualitas udara tahunan, ISPU harian & SIAPI Katingan'
      },
      {
        id: 'peta',
        label: 'Peta Spasial',
        description: 'Titik pantau air, hotspot karhutla & rute sampah'
      }
    ]
  },
  {
    bidang: 'Bidang Tata Lingkungan dan Kehutanan',
    shortLabel: 'Tata Lingkungan & Kehutanan',
    forms: [
      {
        id: 'iktl',
        label: 'Tutupan Lahan (IKTL)',
        description: 'Pemantauan tutupan vegetasi hutan & lahan gambut'
      },
      {
        id: 'tata-lingkungan',
        label: 'Tata Lingkungan & Kehutanan',
        description: 'Dokumen izin lingkungan AMDAL, UKL-UPL, SPPL & Pertek'
      },
      {
        id: 'dokumen-pemkab',
        label: 'Dokumen Pemkab Katingan',
        description: 'Dokumen izin lingkungan diterbitkan Pemkab Katingan'
      }
    ]
  },
  {
    bidang: 'Bidang Pengelolaan Sampah, Kebersihan & Limbah B3',
    shortLabel: 'Persampahan & Limbah B3',
    forms: [
      {
        id: 'ikps',
        label: 'Persampahan (IKPS)',
        description: 'Target & realisasi pengurangan/penanganan sampah'
      },
      {
        id: 'lb3',
        label: 'Limbah B3',
        description: 'Daftar usaha berizin TPS B3 & laporan triwulan manifest'
      }
    ]
  },
  {
    bidang: 'Bidang Penaatan dan Peningkatan Kapasitas Lingkungan',
    shortLabel: 'Penaatan & Kapasitas',
    forms: [
      {
        id: 'pengawasan',
        label: 'Pengawasan Usaha',
        description: 'Rasio ketaatan dan ketidaktaatan penanggung jawab usaha'
      },
      {
        id: 'pengaduan',
        label: 'Pengaduan Masyarakat',
        description: 'Registrasi aduan lingkungan & berita acara tindak lanjut'
      }
    ]
  }
];

export const ALL_CONTROLLABLE_FORM_IDS: string[] = FORM_BIDANG_GROUPS.flatMap((g) =>
  g.forms.map((f) => f.id)
);

export function buildAllOpenPermissions(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const id of ALL_CONTROLLABLE_FORM_IDS) {
    map[id] = true;
  }
  return map;
}

export function buildAllClosedPermissions(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const id of ALL_CONTROLLABLE_FORM_IDS) {
    map[id] = false;
  }
  return map;
}

export function buildPermissionsForBidang(namaBidang: string): Record<string, boolean> {
  const normalized = (namaBidang || '').trim().toLowerCase();
  if (!normalized) {
    return buildAllOpenPermissions();
  }

  const matchedGroup = FORM_BIDANG_GROUPS.find(
    (g) =>
      g.bidang.toLowerCase() === normalized ||
      g.shortLabel.toLowerCase() === normalized ||
      normalized.includes(g.shortLabel.toLowerCase())
  );

  if (!matchedGroup) {
    return buildAllOpenPermissions();
  }

  const map = buildAllClosedPermissions();
  for (const form of matchedGroup.forms) {
    map[form.id] = true;
  }
  return map;
}

export function normalizeFormPermissions(
  raw?: Record<string, boolean> | null
): Record<string, boolean> {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) {
    return buildAllOpenPermissions();
  }
  const map: Record<string, boolean> = {};
  for (const id of ALL_CONTROLLABLE_FORM_IDS) {
    if (raw[id] === undefined && id === 'realisasi-pendapatan') {
      map[id] = Boolean(raw['program']);
    } else {
      map[id] = Boolean(raw[id]);
    }
  }
  return map;
}

export function countOpenForms(raw?: Record<string, boolean> | null): {
  open: number;
  total: number;
} {
  const normalized = normalizeFormPermissions(raw);
  const total = ALL_CONTROLLABLE_FORM_IDS.length;
  const open = ALL_CONTROLLABLE_FORM_IDS.filter((id) => normalized[id]).length;
  return { open, total };
}

export function canUserAccessForm(
  formId: string,
  isLoggedIn: boolean,
  userRole: UserRole,
  formPermissions?: Record<string, boolean> | null
): boolean {
  if (formId === 'home' || formId === 'login-admin') return true;
  if (formId === 'users') {
    return isLoggedIn && (userRole === 'admin' || userRole === 'superadmin');
  }
  if (formId === 'supabase-db') {
    return isLoggedIn && userRole === 'superadmin';
  }
  if (!isLoggedIn) {
    return true;
  }
  if (userRole === 'superadmin' || userRole === 'admin') {
    return true;
  }
  if (!formPermissions || Object.keys(formPermissions).length === 0) {
    return true;
  }
  return Boolean(formPermissions[formId]);
}
