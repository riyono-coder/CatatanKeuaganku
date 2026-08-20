import { Transaction, Category } from '../types';

export const formatRupiah = (value: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatShortRupiah = (value: number): string => {
  if (Math.abs(value) >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)}Jt`;
  }
  if (Math.abs(value) >= 1_000) {
    return `Rp ${(value / 1_000).toFixed(0)}Rb`;
  }
  return `Rp ${value}`;
};

export const formatTanggalIndo = (dateStr: string): string => {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  if (!year || !month || !day) return dateStr;

  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

export const getMonthYearLabel = (yearMonthKey: string): string => {
  // yearMonthKey: YYYY-MM
  const [year, month] = yearMonthKey.split('-');
  if (!year || !month) return yearMonthKey;
  const date = new Date(parseInt(year), parseInt(month) - 1, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
};

export const getCurrentYearMonthKey = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

export const getShiftedMonthKey = (yearMonthKey: string, delta: number): string => {
  const [yearStr, monthStr] = yearMonthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const d = new Date(year, month + delta, 1);
  const nextYear = d.getFullYear();
  const nextMonth = String(d.getMonth() + 1).padStart(2, '0');
  return `${nextYear}-${nextMonth}`;
};

export const getAvailableMonths = (transactions: Transaction[]): string[] => {
  const set = new Set<string>();
  set.add(getCurrentYearMonthKey());

  transactions.forEach((tx) => {
    if (tx.date && tx.date.length >= 7) {
      set.add(tx.date.substring(0, 7));
    }
  });

  return Array.from(set).sort().reverse();
};

export const exportToCSV = (
  transactions: Transaction[],
  categories: Category[],
  monthKey?: string
): { success: boolean; count: number; filename: string } => {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const targetTxs = monthKey
    ? transactions.filter((t) => t.date && t.date.startsWith(monthKey))
    : transactions;

  // Sort chronologically by date
  const sorted = [...targetTxs].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const headers = ['No', 'Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Nominal (Rp)', 'Format Rupiah'];
  const rows = sorted.map((t, index) => [
    index + 1,
    t.date,
    t.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran',
    `"${(catMap.get(t.categoryId) || t.categoryId || '').replace(/"/g, '""')}"`,
    `"${(t.description || '').replace(/"/g, '""')}"`,
    t.amount,
    `"${formatRupiah(t.amount)}"`,
  ]);

  const filename = monthKey
    ? `catatan_keuangan_${monthKey}.csv`
    : `catatan_keuangan_semua_${getCurrentYearMonthKey()}.csv`;

  // Prepend UTF-8 BOM (\uFEFF) so Excel opens Indonesian accents & UTF-8 characters correctly
  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { success: true, count: sorted.length, filename };
};
