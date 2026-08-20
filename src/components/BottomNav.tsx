import React from 'react';
import { LayoutDashboard, List, BarChart2, Target, Plus } from 'lucide-react';
import { ViewTab } from '../types';

interface BottomNavProps {
  activeTab: ViewTab;
  onChangeTab: (tab: ViewTab) => void;
  onOpenTransactionModal: () => void;
  transactionCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  onOpenTransactionModal,
  transactionCount,
}) => {
  const tabs = [
    {
      id: 'ringkasan' as ViewTab,
      label: 'Ringkasan',
      icon: LayoutDashboard,
    },
    {
      id: 'transaksi' as ViewTab,
      label: 'Transaksi',
      icon: List,
      badge: transactionCount,
    },
    {
      id: 'grafik' as ViewTab,
      label: 'Grafik',
      icon: BarChart2,
    },
    {
      id: 'anggaran' as ViewTab,
      label: 'Anggaran',
      icon: Target,
    },
  ];

  return (
    <>
      {/* Mobile Floating Action Button (FAB) for Quick Transaction */}
      <div className="fixed bottom-20 right-4 z-40 md:hidden">
        <button
          onClick={onOpenTransactionModal}
          className="w-14 h-14 rounded-full bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white shadow-lg shadow-indigo-600/40 flex items-center justify-center transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-indigo-300 dark:focus:ring-indigo-900"
          aria-label="Tambah Transaksi"
          title="Tambah Transaksi Baru"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      </div>

      {/* Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 transition-colors duration-200"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 8px)' }}
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-1 transition-colors ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
                }`}
              >
                {/* Active Indicator Top Pill */}
                {isActive && (
                  <span className="absolute top-0 w-8 h-1 bg-indigo-600 dark:bg-indigo-400 rounded-full" />
                )}

                <div className="relative mt-1">
                  <Icon
                    className={`w-5 h-5 transition-transform ${
                      isActive ? 'scale-110' : 'scale-100'
                    }`}
                  />
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 tracking-tight leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
