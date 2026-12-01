import * as XLSX from 'xlsx';

/**
 * Common column configuration for an Excel Template
 */
export interface ExcelColumnDef {
  header?: string; // Indonesian column header name in row 1
  label?: string;  // Alias for header
  key: string;     // Data object key
  example: string | number; // Guidance/example value in row 2
  type?: 'string' | 'number';
  required?: boolean;
  width?: number;
}

export interface ExcelTemplateConfig<T> {
  templateName?: string;  // e.g. "Template_Kualitas_Air_IKA"
  filenamePrefix?: string; // Alias for templateName
  sheetName: string;     // e.g. "Data_IKA"
  columns: ExcelColumnDef[];
  sampleRows?: Record<string, any>[];
  mapRowToItem?: (row: Record<string, any>, index: number) => T | null;
  transformRow?: (row: Record<string, any>, index: number) => T | null; // Alias for mapRowToItem
}

/**
 * Downloads a pristine .xlsx template file populated with headers, example rows, and guidance.
 */
export function downloadExcelTemplate<T>(config: ExcelTemplateConfig<T>) {
  const templateName = config.templateName || config.filenamePrefix || 'Template_Excel';
  const { sheetName, columns, sampleRows } = config;

  // Prepare header row
  const headers = columns.map((col) => col.header || col.label || col.key);

  // Prepare data rows: either provided sampleRows or generated from column examples
  const rowsData: any[][] = [];

  if (sampleRows && sampleRows.length > 0) {
    sampleRows.forEach((item) => {
      const row = columns.map((col) => item[col.key] ?? '');
      rowsData.push(row);
    });
  } else {
    // Row of example values
    const exampleRow = columns.map((col) => col.example);
    rowsData.push(exampleRow);
  }

  // Combine into sheet data
  const sheetData = [headers, ...rowsData];

  // Create workbook and worksheet
  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Set column widths based on header length and content
  ws['!cols'] = columns.map((col) => {
    const colHeader = col.header || col.label || col.key;
    const maxLen = Math.max(
      colHeader.length,
      String(col.example || '').length,
      col.width || 12
    );
    return { wch: Math.min(Math.max(maxLen + 4, 15), 50) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));

  // Trigger browser download
  const fileName = `${templateName}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * Parses an uploaded Excel (.xlsx, .xls) or CSV file and maps rows to items using config.
 */
export async function parseUploadedExcel<T>(
  file: File,
  config: ExcelTemplateConfig<T>
): Promise<{ success: boolean; items: T[]; message: string }> {
  try {
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: 'array' });

    if (!wb.SheetNames || wb.SheetNames.length === 0) {
      return { success: false, items: [], message: 'Berkas Excel kosong atau tidak memiliki worksheet.' };
    }

    const firstSheetName = wb.SheetNames[0];
    const ws = wb.Sheets[firstSheetName];

    // Convert to JSON with raw values (header: 1 gives array of arrays)
    const rawRows = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, defval: '' });

    if (!rawRows || rawRows.length < 2) {
      return { success: false, items: [], message: 'Berkas Excel tidak memiliki baris data (hanya header atau kosong).' };
    }

    const headerRow = (rawRows[0] || []).map((h: any) => String(h || '').trim().toLowerCase());

    // Build index mapping for each column definition
    const colIndexMap: Record<string, number> = {};
    config.columns.forEach((col) => {
      const headerStr = (col.header || col.label || col.key).trim().toLowerCase();
      // Look for exact match or substring match
      const matchedIdx = headerRow.findIndex(
        (h: string) => h === headerStr || h.includes(headerStr) || headerStr.includes(h)
      );
      if (matchedIdx !== -1) {
        colIndexMap[col.key] = matchedIdx;
      }
    });

    const parsedItems: T[] = [];
    let skippedCount = 0;
    const mapper = config.mapRowToItem || config.transformRow;

    for (let r = 1; r < rawRows.length; r++) {
      const rowArr = rawRows[r];
      if (!rowArr || rowArr.length === 0 || rowArr.every((c: any) => c === '' || c === null || c === undefined)) {
        continue; // skip completely empty rows
      }

      // Construct a key-value row object
      const rowObj: Record<string, any> = {};
      config.columns.forEach((col, cIdx) => {
        const foundIdx = colIndexMap[col.key] !== undefined ? colIndexMap[col.key] : cIdx;
        let val = rowArr[foundIdx];
        if (typeof val === 'string') {
          val = val.trim();
        }
        rowObj[col.key] = val;
      });

      const mapped = mapper ? mapper(rowObj, r) : null;
      if (mapped) {
        parsedItems.push(mapped);
      } else {
        skippedCount++;
      }
    }

    if (parsedItems.length === 0) {
      return {
        success: false,
        items: [],
        message: 'Tidak ada baris data valid yang berhasil dibaca. Pastikan format kolom sesuai dengan template.'
      };
    }

    return {
      success: true,
      items: parsedItems,
      message: `Berhasil mengimpor ${parsedItems.length} baris data dari Excel.${skippedCount > 0 ? ` (${skippedCount} baris tidak lengkap dilewati)` : ''}`
    };
  } catch (err: any) {
    console.error('Error parsing Excel:', err);
    return {
      success: false,
      items: [],
      message: `Gagal membaca berkas Excel: ${err?.message || 'Format tidak dikenali'}`
    };
  }
}
