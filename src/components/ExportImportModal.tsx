import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
  Database,
  Calendar,
} from 'lucide-react';
import { Transaction, Category } from '../types';
import { exportToCSV, getMonthYearLabel, getCurrentYearMonthKey } from '../utils/formatters';

interface ExportImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  categories: Category[];
  selectedMonth?: string;
  onRestoreData: (transactions: Transaction[]) => void;
  onResetSampleData: () => void;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  isOpen,
  onClose,
  transactions,
  categories,
  selectedMonth = getCurrentYearMonthKey(),
  onRestoreData,
  onResetSampleData,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentMonthTransactions = transactions.filter(
    (t) => t.date && t.date.startsWith(selectedMonth)
  );
  const monthLabel = getMonthYearLabel(selectedMonth);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3500);
  };

  /**
   * Function to download current month's transactions as a formatted CSV file
   */
  const handleExportCurrentMonthCSV = () => {
    if (currentMonthTransactions.length === 0) {
      showFeedback('error', `Tidak ada transaksi pada bulan ${monthLabel} untuk diekspor.`);
      return;
    }

    try {
      const result = exportToCSV(transactions, categories, selectedMonth);
      showFeedback(
        'success',
        `CSV bulan ${monthLabel} (${result.count} transaksi) berhasil diunduh!`
      );
    } catch (error) {
      console.error('Error exporting current month CSV:', error);
      showFeedback('error', 'Gagal mengekspor file CSV.');
    }
  };

  /**
   * Function to download all transactions as a formatted CSV file
   */
  const handleExportAllCSV = () => {
    if (transactions.length === 0) {
      showFeedback('error', 'Tidak ada data transaksi yang tersimpan.');
      return;
    }

    try {
      const result = exportToCSV(transactions, categories);
      showFeedback(
        'success',
        `CSV seluruh data (${result.count} transaksi) berhasil diunduh!`
      );
    } catch (error) {
      console.error('Error exporting all CSV:', error);
      showFeedback('error', 'Gagal mengekspor file CSV.');
    }
  };

  const handleExportJSON = () => {
    try {
      const dataStr = JSON.stringify(transactions, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup_catatan_keuangan_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      showFeedback('success', `Backup lengkap JSON (${transactions.length} transaksi) berhasil diunduh!`);
    } catch (error) {
      console.error('Error exporting JSON:', error);
      showFeedback('error', 'Gagal mengunduh file backup JSON.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onRestoreData(parsed);
          showFeedback('success', `${parsed.length} transaksi berhasil dipulihkan!`);
        } else {
          showFeedback('error', 'Format file cadangan tidak valid (harus array JSON).');
        }
      } catch (err) {
        showFeedback('error', 'Gagal membaca atau menguraikan file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200/80 dark:border-slate-800 relative max-h-[92vh] overflow-y-auto">
        {/* Mobile Drag Handle */}
        <div className="pt-0 pb-2 sm:hidden flex justify-center">
          <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Cadangan & Ekspor Data
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              Unduh CSV Excel atau cadangkan data Anda
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`mt-3.5 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-900/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Selected Month Info Pill */}
        <div className="mt-3.5 px-3 py-2 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-indigo-900 dark:text-indigo-200 font-medium">
            <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Bulan Aktif: <strong>{monthLabel}</strong></span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-indigo-200/80 dark:bg-indigo-900/80 text-indigo-900 dark:text-indigo-200 font-bold text-[10px]">
            {currentMonthTransactions.length} Transaksi
          </span>
        </div>

        <div className="mt-3.5 space-y-2.5">
          {/* Primary Action: Export Current Month CSV */}
          <button
            onClick={handleExportCurrentMonthCSV}
            className="w-full p-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-98 text-white rounded-2xl shadow-sm flex items-center justify-between transition-all text-left group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">
                  Ekspor CSV Bulan Ini ({monthLabel})
                </p>
                <p className="text-[11px] text-emerald-100 truncate">
                  {currentMonthTransactions.length > 0
                    ? `Format Excel (${currentMonthTransactions.length} data)`
                    : 'Belum ada transaksi di bulan ini'}
                </p>
              </div>
            </div>
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0 group-hover:bg-white/30 transition-colors ml-2">
              <Download className="w-4 h-4 text-white" />
            </div>
          </button>

          {/* Export All Transactions CSV */}
          <button
            onClick={handleExportAllCSV}
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-98 rounded-2xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between transition-all text-left group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  Ekspor Semua Riwayat ke CSV
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Seluruh {transactions.length} transaksi dari awal pencatatan
                </p>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-800 dark:group-hover:text-slate-300 transition-colors shrink-0 ml-2" />
          </button>

          {/* Export JSON */}
          <button
            onClick={handleExportJSON}
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-98 rounded-2xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between transition-all text-left group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  Unduh Cadangan JSON (Backup)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Salinan arsip data untuk pemulihan nanti
                </p>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-800 dark:group-hover:text-slate-300 transition-colors shrink-0 ml-2" />
          </button>

          {/* Import JSON */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-98 rounded-2xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between transition-all text-left group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  Pulihkan dari File JSON
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Unggah file backup untuk mengembalikan catatan
                </p>
              </div>
            </div>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json"
            className="hidden"
          />

          {/* Reset Sample Data */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => {
                if (confirm('Apakah Anda yakin ingin memuat ulang data contoh?')) {
                  onResetSampleData();
                  onClose();
                }
              }}
              className="w-full py-2.5 px-3 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 active:scale-98 rounded-xl transition-all flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang Data Contoh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
