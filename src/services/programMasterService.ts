import { ProgramKegiatan } from '../types/dlh';

export interface ProgramMasterItem {
  id: string;
  namaProgram: string;
  inputProgram: string;
}

export interface KegiatanMasterItem {
  id: string;
  programId: string;
  namaProgram: string;
  namaKegiatan: string;
  outputKegiatan: string;
}

export interface SubKegiatanMasterItem {
  id: string;
  programId: string;
  namaProgram: string;
  kegiatanId: string;
  namaKegiatan: string;
  subKegiatan: string;
  outcomeSubKegiatan: string;
}

export interface ProgramMasterCatalog {
  programs: ProgramMasterItem[];
  kegiatan: KegiatanMasterItem[];
  subKegiatan: SubKegiatanMasterItem[];
}

const getStorageKey = (year: number) => `dlh_program_master_catalog_v1_${year}`;

const normalizeText = (val?: string | null): string =>
  (val || '').trim().replace(/\s+/g, ' ').toLowerCase();

const generateMasterId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

export const buildCatalogFromItems = (
  items: ProgramKegiatan[],
  existing?: ProgramMasterCatalog
): ProgramMasterCatalog => {
  const programs: ProgramMasterItem[] = existing ? [...existing.programs] : [];
  const kegiatan: KegiatanMasterItem[] = existing ? [...existing.kegiatan] : [];
  const subKegiatan: SubKegiatanMasterItem[] = existing ? [...existing.subKegiatan] : [];

  items.forEach((item) => {
    const progName = (item.namaProgram || '').trim();
    if (!progName) return;

    let progEntry = programs.find((p) => normalizeText(p.namaProgram) === normalizeText(progName));
    if (!progEntry) {
      progEntry = {
        id: generateMasterId('mprog'),
        namaProgram: progName,
        inputProgram: (item.inputProgram || '').trim()
      };
      programs.push(progEntry);
    } else if (!progEntry.inputProgram && item.inputProgram?.trim()) {
      progEntry.inputProgram = item.inputProgram.trim();
    }

    const kegName = (item.namaKegiatan || '').trim();
    if (!kegName) return;

    let kegEntry = kegiatan.find(
      (k) =>
        normalizeText(k.namaProgram) === normalizeText(progName) &&
        normalizeText(k.namaKegiatan) === normalizeText(kegName)
    );
    if (!kegEntry) {
      kegEntry = {
        id: generateMasterId('mkeg'),
        programId: progEntry.id,
        namaProgram: progEntry.namaProgram,
        namaKegiatan: kegName,
        outputKegiatan: (item.outputKegiatan || '').trim()
      };
      kegiatan.push(kegEntry);
    } else if (!kegEntry.outputKegiatan && item.outputKegiatan?.trim()) {
      kegEntry.outputKegiatan = item.outputKegiatan.trim();
    }

    const subName = (item.subKegiatan || '').trim();
    if (!subName) return;

    const existingSub = subKegiatan.find(
      (s) =>
        normalizeText(s.namaProgram) === normalizeText(progName) &&
        normalizeText(s.namaKegiatan) === normalizeText(kegName) &&
        normalizeText(s.subKegiatan) === normalizeText(subName)
    );
    if (!existingSub) {
      subKegiatan.push({
        id: generateMasterId('msub'),
        programId: progEntry.id,
        namaProgram: progEntry.namaProgram,
        kegiatanId: kegEntry.id,
        namaKegiatan: kegEntry.namaKegiatan,
        subKegiatan: subName,
        outcomeSubKegiatan: (item.outcomeSubKegiatan || '').trim()
      });
    } else if (!existingSub.outcomeSubKegiatan && item.outcomeSubKegiatan?.trim()) {
      existingSub.outcomeSubKegiatan = item.outcomeSubKegiatan.trim();
    }
  });

  return { programs, kegiatan, subKegiatan };
};

export const loadProgramMasterCatalog = (
  year: number,
  items: ProgramKegiatan[]
): ProgramMasterCatalog => {
  try {
    const raw = localStorage.getItem(getStorageKey(year));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProgramMasterCatalog>;
      const catalog: ProgramMasterCatalog = {
        programs: Array.isArray(parsed.programs) ? parsed.programs : [],
        kegiatan: Array.isArray(parsed.kegiatan) ? parsed.kegiatan : [],
        subKegiatan: Array.isArray(parsed.subKegiatan) ? parsed.subKegiatan : []
      };
      // Ensure any items present when catalog is completely empty get seeded
      if (
        catalog.programs.length === 0 &&
        catalog.kegiatan.length === 0 &&
        catalog.subKegiatan.length === 0 &&
        items.length > 0
      ) {
        const seeded = buildCatalogFromItems(items);
        saveProgramMasterCatalog(year, seeded);
        return seeded;
      }
      return catalog;
    }
  } catch {
    // ignore storage errors
  }

  const seeded = buildCatalogFromItems(items);
  saveProgramMasterCatalog(year, seeded);
  return seeded;
};

export const saveProgramMasterCatalog = (year: number, catalog: ProgramMasterCatalog): void => {
  try {
    localStorage.setItem(getStorageKey(year), JSON.stringify(catalog));
  } catch {
    // ignore storage quota errors
  }
};
