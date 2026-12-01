import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, Download, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ExcelTemplateConfig, downloadExcelTemplate, parseUploadedExcel } from '../../utils/excelTemplateHelpers';

interface ExcelTemplateActionsProps<T> {
  config: ExcelTemplateConfig<T>;
  onDataLoaded?: (newItems: T[], mode: 'replace' | 'append') => void;
  onDataUploaded?: (newItems: T[], mode: 'replace' | 'append') => void;
  currentData?: any[];
  formName?: string;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
  variant?: 'compact' | 'standard';
  appendByDefault?: boolean;
}

export function ExcelTemplateActions<T>({
  config,
  onDataLoaded,
  onDataUploaded,
  currentData,
  formName,
  isAdmin = false,
  onOpenLogin,
  variant = 'compact',
  appendByDefault = true
}: ExcelTemplateActionsProps<T>) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleDownload = () => {
    downloadExcelTemplate(config);
  };

  const handleUploadClick = () => {
    if (!isAdmin) {
      if (onOpenLogin) {
        onOpenLogin();
      } else {
        alert('Fitur upload template Excel hanya dapat dilakukan oleh Administrator DLH. Silakan login terlebih dahulu.');
      }
      return;
    }
    setFeedback(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setFeedback(null);

    const result = await parseUploadedExcel(file, config);
    setIsUploading(false);

    // Reset input value so same file can be uploaded again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    if (result.success && result.items.length > 0) {
      // Prompt user whether to append or replace if there's already existing data
      const replace = window.confirm(
        `${result.message}\n\nKlik "OK" untuk MENAMBAH (append) data baru ke data yang ada.\nKlik "BATAL" untuk MENGGANTI (replace) seluruh data sebelumnya dengan isi file Excel ini.`
      );
      const callback = onDataLoaded || onDataUploaded;
      if (callback) {
        callback(result.items, replace ? 'append' : 'replace');
      }
      setFeedback({ type: 'success', message: result.message });
      setTimeout(() => setFeedback(null), 5000);
    } else {
      setFeedback({ type: 'error', message: result.message });
      alert(result.message);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 relative">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx, .xls, .csv"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Download Template Button */}
      <button
        type="button"
        onClick={handleDownload}
        title={`Unduh Template Excel resmi untuk ${config.sheetName}`}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg shadow-2xs transition-all cursor-pointer hover:shadow-xs active:scale-98"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span className="whitespace-nowrap">Download Template Excel</span>
      </button>

      {/* Upload Template Button */}
      <button
        type="button"
        disabled={isUploading}
        onClick={handleUploadClick}
        title={isAdmin ? `Unggah & impor data Excel untuk ${config.sheetName}` : 'Login Admin untuk upload data Excel'}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg shadow-2xs transition-all cursor-pointer active:scale-98 ${
          isAdmin
            ? 'text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 hover:border-emerald-500'
            : 'text-slate-500 bg-slate-100 border border-slate-200 hover:bg-slate-200'
        }`}
      >
        {isUploading ? (
          <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin shrink-0" />
        ) : (
          <Upload className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        )}
        <span className="whitespace-nowrap">
          {isUploading ? 'Memproses...' : 'Upload Template Excel'}
        </span>
      </button>

      {/* Floating toast notification for upload results */}
      {feedback && (
        <div
          className={`absolute top-full left-0 mt-1 z-30 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-md border animate-in fade-in whitespace-nowrap ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
}
