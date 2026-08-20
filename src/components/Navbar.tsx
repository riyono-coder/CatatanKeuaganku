import React from 'react';
import {
  Wallet,
  Plus,
  Download,
  Target,
  Calendar,
  BarChart2,
  List,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { ViewTab } from '../types';
import { getMonthYearLabel, getShiftedMonthKey } from '../utils/formatters';
import { PWAInstallBanner } from './PWAInstallBanner';

interface NavbarProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  availableMonths: string[];
  activeTab: ViewTab;
  onChangeTab: (tab: ViewTab) => void;
  onOpenTransactionModal: () => void;
  onOpenBudgetModal: () => void;
  onOpenExportModal: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  userEmail?: string | null;
  isGuest?: boolean;
  onSignIn?: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  selectedMonth,
  onChangeMonth,
  availableMonths,
  activeTab,
  onChangeTab,
  onOpenTransactionModal,
  onOpenBudgetModal,
  onOpenExportModal,
  theme,
  onToggleTheme,
  userEmail,
  isGuest = false,
  onSignIn,
  onLogout,
}) => {
  const handlePrevMonth = () => {
    const prevKey = getShiftedMonthKey(selectedMonth, -1);
    onChangeMonth(prevKey);
  };

  const handleNextMonth = () => {
    const nextKey = getShiftedMonthKey(selectedMonth, 1);
    onChangeMonth(nextKey);
  };

  return (
    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-30 transition-colors duration-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Main Navbar Row */}
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          {/* Logo & App Name */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 dark:text-emerald-300" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                Catatan Keuangan
              </h1>
              <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Pencatatan Keuangan Pribadi
              </span>
            </div>
          </div>

          {/* Month Navigator (Mobile & Desktop) */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800/90 rounded-xl p-0.5 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs">
            <button
              onClick={handlePrevMonth}
              className="p-1 sm:p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors"
              title="Bulan Sebelumnya"
              aria-label="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="relative flex items-center px-1.5 sm:px-2">
              <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 mr-1.5 shrink-0 hidden xs:inline" />
              <select
                value={selectedMonth}
                onChange={(e) => onChangeMonth(e.target.value)}
                className="bg-transparent border-none outline-none cursor-pointer font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 py-0.5 appearance-none text-center"
              >
                {/* Always include current selected month in dropdown */}
                {!availableMonths.includes(selectedMonth) && (
                  <option value={selectedMonth} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    {getMonthYearLabel(selectedMonth)}
                  </option>
                )}
                {availableMonths.map((m) => (
                  <option key={m} value={m} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    {getMonthYearLabel(m)}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleNextMonth}
              className="p-1 sm:p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors"
              title="Bulan Berikutnya"
              aria-label="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Actions (Right side) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Install PWA Button */}
            <PWAInstallBanner variant="minimal" />

            {/* Dark Mode Toggle */}
            <button
              onClick={onToggleTheme}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Export & Backup (Mobile & Desktop) */}
            <button
              onClick={onOpenExportModal}
              title="Ekspor & Backup Data"
              aria-label="Ekspor & Backup"
              className="w-8 h-8 sm:w-auto sm:px-3 sm:py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors"
            >
              <Download className="w-4 h-4" />
              <span className="hidden lg:inline">Ekspor</span>
            </button>

            {/* Desktop Add Transaction Button */}
            <button
              onClick={onOpenTransactionModal}
              className="hidden md:flex px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4 text-emerald-400 dark:text-emerald-300" />
              <span>Catat Transaksi</span>
            </button>

            {/* User Profile / Logout / Guest Sync */}
            {isGuest ? (
              <div className="flex items-center gap-1">
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold text-[10px]">
                  Mode Tamu
                </span>
                {onSignIn && (
                  <button
                    onClick={onSignIn}
                    className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center gap-1 text-xs font-semibold transition-colors"
                    title="Masuk dengan Google untuk sinkronisasi cloud"
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-[11px]">Masuk</span>
                  </button>
                )}
                <button
                  onClick={onLogout}
                  className="w-8 h-8 sm:w-auto sm:px-2 sm:py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/30 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center gap-1 text-xs font-semibold transition-colors"
                  title="Kembali ke Halaman Masuk"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onLogout}
                className="w-8 h-8 sm:w-auto sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/30 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center gap-1 text-xs font-semibold transition-colors"
                title={`Keluar (${userEmail || ''})`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden xl:inline text-[11px]">Keluar</span>
              </button>
            )}
          </div>
        </div>

        {/* Desktop Tab Navigation (Hidden on Mobile, replaced by BottomNav) */}
        <div className="hidden md:flex items-center space-x-1.5 py-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => onChangeTab('ringkasan')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'ringkasan'
                ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" /> Ringkasan Utama
          </button>

          <button
            onClick={() => onChangeTab('transaksi')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'transaksi'
                ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <List className="w-3.5 h-3.5" /> Daftar Transaksi
          </button>

          <button
            onClick={() => onChangeTab('grafik')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'grafik'
                ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" /> Grafik & Analisis
          </button>

          <button
            onClick={() => onChangeTab('anggaran')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
              activeTab === 'anggaran'
                ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Target className="w-3.5 h-3.5" /> Batas Anggaran
          </button>

          <div className="ml-auto flex items-center">
            <button
              onClick={onOpenBudgetModal}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Target className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Atur Anggaran</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
