import React, { useState } from 'react';
import { X, Save, Target } from 'lucide-react';
import { Category, CategoryBudget } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  budgets: CategoryBudget[];
  onSaveBudgets: (updatedBudgets: CategoryBudget[]) => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  categories,
  budgets,
  onSaveBudgets,
}) => {
  const expenseCategories = categories.filter((c) => c.type === 'pengeluaran');
  
  const budgetMap = new Map<string, number>(budgets.map((b) => [b.categoryId, b.monthlyLimit]));

  const [limits, setLimits] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    expenseCategories.forEach((c) => {
      initial[c.id] = (budgetMap.get(c.id) || 0).toString();
    });
    return initial;
  });

  if (!isOpen) return null;

  const handleLimitChange = (catId: string, val: string) => {
    setLimits((prev) => ({ ...prev, [catId]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CategoryBudget[] = Object.entries(limits).map(([catId, valStr]) => ({
      categoryId: catId,
      monthlyLimit: parseFloat(String(valStr)) || 0,
    }));
    onSaveBudgets(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] sm:max-h-[85vh] flex flex-col shadow-2xl border border-slate-200/80 dark:border-slate-800 relative">
        {/* Mobile Drag Indicator Handle */}
        <div className="pt-2.5 pb-1 sm:hidden flex justify-center">
          <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Batas Anggaran Bulanan
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tetapkan batas pengeluaran per kategori
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {expenseCategories.map((cat) => (
            <div
              key={cat.id}
              className="p-3 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}20` }}
                >
                  <CategoryIcon name={cat.icon} color={cat.color} className="w-4 h-4 shrink-0" />
                </div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {cat.name}
                </span>
              </div>
              <div className="relative w-32 sm:w-36 shrink-0">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                  Rp
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  placeholder="0"
                  value={limits[cat.id] ?? ''}
                  onChange={(e) => handleLimitChange(cat.id, e.target.value)}
                  className="w-full pl-8 pr-2 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          ))}

          {/* Sticky Actions */}
          <div className="pt-3 sticky bottom-0 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 mt-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-2 py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Anggaran</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
