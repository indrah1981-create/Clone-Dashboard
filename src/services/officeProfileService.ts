import { JabatanStrukturNode, ProfilKantorData, ProfilKantorInstansi } from '../types/dlh';

const STORAGE_KEY_OFFICE_PROFILE = 'dlh_katingan_profil_kantor_v1';

export const DEFAULT_INSTANSI: ProfilKantorInstansi = {
  namaInstansi: 'Dinas Lingkungan Hidup Kabupaten Katingan',
  pemerintahDaerah: 'Pemerintah Kabupaten Katingan',
  singkatan: 'DLH Kab. Katingan',
  tipePerangkatDaerah: 'Dinas Daerah Tipe B (Urusan Wajib Non-Pelayanan Dasar Lingkungan Hidup)',
  alamat: 'Jl. Tjilik Riwut Km. 2,5, Komplek Perkantoran Kereng Humbang, Kasongan Baru',
  kecamatanKota: 'Kecamatan Katingan Hilir, Kabupaten Katingan',
  provinsi: 'Kalimantan Tengah',
  kodePos: '74411',
  telepon: '(0536) 4041234',
  email: 'dlh@katingankab.go.id',
  website: 'https://dlh.katingankab.go.id',
  jamPelayanan: 'Senin – Kamis: 07.30 – 16.00 WIB · Jumat: 07.30 – 11.30 WIB',
  dasarHukum:
    'Peraturan Bupati Katingan tentang Kedudukan, Susunan Organisasi, Tugas dan Fungsi serta Tata Kerja Dinas Lingkungan Hidup Kabupaten Katingan.',
  visi:
    'Terwujudnya Lingkungan Hidup Kabupaten Katingan yang Bersih, Lestari, Berketahanan Iklim, dan Mendukung Pembangunan Berkelanjutan.',
  misi: [
    'Meningkatkan kualitas udara, air, dan tutupan lahan melalui pemantauan dan pengendalian pencemaran berkelanjutan.',
    'Mengoptimalkan pengelolaan persampahan, kebersihan kota, dan pengawasan pengelolaan Limbah B3.',
    'Memperkuat tata kelola perizinan lingkungan hidup, dokumen UKL-UPL/AMDAL/SPPL, dan konservasi kehutanan.',
    'Meningkatkan penaatan hukum lingkungan serta kapasitas kelembagaan, kemitraan dunia usaha, dan partisipasi masyarakat.'
  ],
  tugasPokok:
    'Membantu Bupati Katingan dalam melaksanakan urusan pemerintahan bidang lingkungan hidup dan sub-urusan terkait yang menjadi kewenangan daerah serta tugas pembantuan.',
  fungsiUtama: [
    'Perumusan kebijakan teknis di bidang tata lingkungan, pengelolaan persampahan dan B3, pengendalian pencemaran, serta penaatan hukum lingkungan.',
    'Pelaksanaan kebijakan teknis perlindungan dan pengelolaan lingkungan hidup di Kabupaten Katingan.',
    'Pelaksanaan evaluasi, pelaporan Indeks Kualitas Lingkungan Hidup (IKLH), serta pelayanan rekomendasi dan persetujuan teknis lingkungan.',
    'Pelaksanaan administrasi kesekretariatan dinas meliputi urusan umum, kepegawaian, perencanaan keuangan, dan pelaporan kinerja.'
  ],
  mottoPelayanan: 'Bersih, Lestari, Responsif, dan Akuntabel untuk Katingan Hijau.'
};

export const DEFAULT_STRUKTUR: JabatanStrukturNode[] = [
  {
    id: 'kepala-dinas',
    jabatan: 'Kepala Dinas',
    eselon: 'Eselon II.b',
    level: 'kepala_dinas',
    namaPejabat: 'Drs. Yobie Sandra, M.Si.',
    nip: '19740512 199403 1 004',
    pangkatGolongan: 'Pembina Utama Muda (IV/c)',
    tugasSingkat: 'Memimpin, mengoordinasikan, dan mengendalikan seluruh pelaksanaan tugas pokok dan fungsi Dinas Lingkungan Hidup.'
  },
  {
    id: 'sekretaris',
    jabatan: 'Sekretaris',
    eselon: 'Eselon III.a',
    level: 'sekretaris',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Sekretaris Dinas',
    nip: '19780314 200312 1 005',
    pangkatGolongan: 'Pembina Tingkat I (IV/b)',
    tugasSingkat: 'Mengoordinasikan pelayanan administrasi umum, kepegawaian, perencanaan program, keuangan, dan pelaporan kinerja.'
  },
  {
    id: 'kasubbag-umum',
    jabatan: 'Kasubbag. Umum & Kepegawaian',
    eselon: 'Eselon IV.a',
    level: 'kasubbag',
    parentId: 'sekretaris',
    namaPejabat: 'Pejabat Kasubbag. Umum & Kepegawaian',
    nip: '19820619 200801 2 007',
    pangkatGolongan: 'Penata Tingkat I (III/d)',
    tugasSingkat: 'Menyelenggarakan ketatausahaan, kearsipan, perlengkapan aset kantor, rumah tangga, dan administrasi kepegawaian.'
  },
  {
    id: 'kasubbag-keuangan',
    jabatan: 'Kasubbag. Keuangan & Pelaporan',
    eselon: 'Eselon IV.a',
    level: 'kasubbag',
    parentId: 'sekretaris',
    namaPejabat: 'Pejabat Kasubbag. Keuangan & Pelaporan',
    nip: '19840922 200903 1 004',
    pangkatGolongan: 'Penata Tingkat I (III/d)',
    tugasSingkat: 'Menyusun rencana anggaran DPA, penatausahaan perbendaharaan, verifikasi SPJ, serta pelaporan LKjIP/LPPD.'
  },
  {
    id: 'kabid-tata-lingkungan',
    jabatan: 'Kepala Bidang Tata Lingkungan dan Kehutanan',
    eselon: 'Eselon III.b',
    level: 'kabid',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Kabid. Tata Lingkungan & Kehutanan',
    nip: '19791108 200501 1 006',
    pangkatGolongan: 'Pembina (IV/a)',
    tugasSingkat: 'Penilaian dokumen AMDAL/UKL-UPL/SPPL, RPPLH, KLHS, tutupan lahan, dan pembinaan konservasi kehutanan.'
  },
  {
    id: 'kabid-persampahan-lb3',
    jabatan: 'Kepala Bidang Pengelolaan Sampah, Kebersihan & Limbah B3',
    eselon: 'Eselon III.b',
    level: 'kabid',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Kabid. Pengelolaan Sampah & LB3',
    nip: '19800417 200604 1 009',
    pangkatGolongan: 'Pembina (IV/a)',
    tugasSingkat: 'Pengurangan dan penanganan persampahan, operasional TPA/TPS3R, kebersihan wilayah, dan perizinan TPS Limbah B3.'
  },
  {
    id: 'kabid-pengendalian-pencemaran',
    jabatan: 'Kepala Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan',
    eselon: 'Eselon III.b',
    level: 'kabid',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Kabid. Pengendalian Pencemaran',
    nip: '19810225 200604 2 011',
    pangkatGolongan: 'Pembina (IV/a)',
    tugasSingkat: 'Pemantauan kualitas air sungai (IKA), udara ambien & ISPU harian, dan pengendalian kerusakan lahan/karhutla.'
  },
  {
    id: 'kabid-penaatan-kapasitas',
    jabatan: 'Kepala Bidang Penaatan dan Peningkatan Kapasitas Lingkungan',
    eselon: 'Eselon III.b',
    level: 'kabid',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Kabid. Penaatan & Kapasitas',
    nip: '19830711 200701 1 003',
    pangkatGolongan: 'Pembina (IV/a)',
    tugasSingkat: 'Pengawasan ketaatan izin usaha, penanganan pengaduan lingkungan, penegakan hukum PPLH, dan Adiwiyata/Proklim.'
  },
  {
    id: 'jft-pengendali-dampak',
    jabatan: 'Pejabat Fungsional Pengendali Dampak Lingkungan',
    eselon: 'Jabatan Fungsional Tertentu',
    level: 'jft',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Fungsional Pengendali Dampak Lingkungan',
    nip: '19850410 201001 1 008',
    pangkatGolongan: 'Penata Tingkat I (III/d)',
    tugasSingkat: 'Melaksanakan pengendalian dampak lingkungan, pemantauan kualitas lingkungan, dan kajian teknis dampak.'
  },
  {
    id: 'jft-pengawas-lingkungan',
    jabatan: 'Pejabat Fungsional Pengawas Lingkungan Hidup',
    eselon: 'Jabatan Fungsional Tertentu',
    level: 'jft',
    parentId: 'kepala-dinas',
    namaPejabat: 'Pejabat Fungsional Pengawas Lingkungan Hidup',
    nip: '19860815 201101 2 012',
    pangkatGolongan: 'Penata (III/c)',
    tugasSingkat: 'Melaksanakan pengawasan ketaatan penanggung jawab usaha/kegiatan terhadap izin lingkungan dan peraturan PPLH.'
  }
];

export function getDefaultProfilKantorData(): ProfilKantorData {
  return {
    instansi: { ...DEFAULT_INSTANSI, misi: [...DEFAULT_INSTANSI.misi], fungsiUtama: [...DEFAULT_INSTANSI.fungsiUtama] },
    struktur: DEFAULT_STRUKTUR.map((n) => ({ ...n }))
  };
}

export function loadProfilKantorData(): ProfilKantorData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OFFICE_PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProfilKantorData>;
      const defaults = getDefaultProfilKantorData();
      const instansi: ProfilKantorInstansi = {
        ...defaults.instansi,
        ...(parsed.instansi || {}),
        misi: Array.isArray(parsed.instansi?.misi) && parsed.instansi.misi.length > 0 ? parsed.instansi.misi : defaults.instansi.misi,
        fungsiUtama:
          Array.isArray(parsed.instansi?.fungsiUtama) && parsed.instansi.fungsiUtama.length > 0
            ? parsed.instansi.fungsiUtama
            : defaults.instansi.fungsiUtama
      };

      // Preserve default node list order and merge saved pejabat/foto by id
      const savedMap = new Map<string, JabatanStrukturNode>();
      if (Array.isArray(parsed.struktur)) {
        for (const node of parsed.struktur) {
          if (node && node.id) {
            savedMap.set(node.id, node);
          }
        }
      }

      const defaultIds = new Set(defaults.struktur.map((n) => n.id));
      const baseStruktur = defaults.struktur.map((defNode) => {
        const saved = savedMap.get(defNode.id);
        return saved ? { ...defNode, ...saved } : defNode;
      });
      const extraNodes = Array.isArray(parsed.struktur)
        ? parsed.struktur.filter((n) => n && n.id && !defaultIds.has(n.id))
        : [];
      const struktur = [...baseStruktur, ...extraNodes];

      return { instansi, struktur };
    }
  } catch {
    // ignore storage errors
  }
  return getDefaultProfilKantorData();
}

export function getPptkCandidatesFromProfil(profil: ProfilKantorData): JabatanStrukturNode[] {
  return (profil?.struktur || []).filter((node) => {
    if (!node || !node.namaPejabat?.trim()) return false;
    const isEselonIII =
      node.level === 'sekretaris' ||
      node.level === 'kabid' ||
      /eselon\s*iii\b/i.test(node.eselon || '');
    const isKasubbagUmum =
      node.id === 'kasubbag-umum' ||
      (node.level === 'kasubbag' && /umum/i.test(node.jabatan || ''));
    const isJft =
      node.level === 'jft' ||
      /fungsional|jft/i.test(node.eselon || '') ||
      /fungsional/i.test(node.jabatan || '');

    return isEselonIII || isKasubbagUmum || isJft;
  });
}

export function saveProfilKantorData(data: ProfilKantorData): void {
  try {
    localStorage.setItem(STORAGE_KEY_OFFICE_PROFILE, JSON.stringify(data));
  } catch (err) {
    console.warn('Gagal menyimpan data profil kantor ke localStorage:', err);
  }
}

export function compressImageFileToDataUrl(
  file: File,
  maxWidth = 480,
  maxHeight = 480,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let targetW = img.width;
        let targetH = img.height;

        if (targetW > maxWidth || targetH > maxHeight) {
          const ratio = Math.min(maxWidth / targetW, maxHeight / targetH);
          targetW = Math.max(1, Math.round(targetW * ratio));
          targetH = Math.max(1, Math.round(targetH * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
