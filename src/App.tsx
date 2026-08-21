import React, { useState, useEffect } from 'react';
import { Transaction, CategoryBudget, ViewTab } from './types';
import { DEFAULT_CATEGORIES, INITIAL_BUDGETS } from './data/defaultCategories';
import { getSampleTransactions } from './data/sampleTransactions';
import {
  getCurrentYearMonthKey,
  getAvailableMonths,
  getMonthYearLabel,
} from './utils/formatters';

import { auth, db, googleProvider, githubProvider } from './lib/firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, addDoc, updateDoc, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from './lib/firestoreErrorHandler';

import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { SummaryCards } from './components/SummaryCards';
import { FinancialInsights } from './components/FinancialInsights';
import { TransactionList } from './components/TransactionList';
import { ChartsSection } from './components/ChartsSection';
import { TransactionFormModal } from './components/TransactionFormModal';
import { BudgetModal } from './components/BudgetModal';
import { ExportImportModal } from './components/ExportImportModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Wallet, LogIn, Sun, Moon, Github, Sparkles, AlertCircle, X, Smartphone } from 'lucide-react';

const LOCAL_TX_KEY = 'catatan_keuangan_guest_transactions';
const LOCAL_BUDGET_KEY = 'catatan_keuangan_guest_budgets';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('catatan_keuangan_mode');
    // Default to Guest Mode unless explicitly set to 'auth' (i.e. user deliberately logged out to see login screen)
    return saved !== 'auth';
  });
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // 1. Transactions State
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // 2. Budgets State
  const [budgets, setBudgets] = useState<CategoryBudget[]>([]);

  // 3. UI Navigation State
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentYearMonthKey());
  const [activeTab, setActiveTab] = useState<ViewTab>('ringkasan');

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState<boolean>(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  // Handle PWA shortcut actions on launch (?action=expense or ?action=income)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      if (action === 'expense' || action === 'income') {
        setEditingTx(null);
        setIsTxModalOpen(true);
        // Clean URL query without reload
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setIsGuestMode(false);
        localStorage.removeItem('catatan_keuangan_mode');
      }
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Data (Firestore for logged in user, LocalStorage for Guest Mode)
  useEffect(() => {
    if (user) {
      // 1. Transactions Firestore listener
      const txPath = 'transactions';
      const txQuery = query(collection(db, txPath), where('userId', '==', user.uid));
      const unsubscribeTx = onSnapshot(
        txQuery,
        (snapshot) => {
          const txData: Transaction[] = [];
          snapshot.forEach((docSnap) => {
            txData.push({ id: docSnap.id, ...docSnap.data() } as Transaction);
          });
          setTransactions(txData);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, txPath);
        }
      );

      // 2. Budgets Firestore listener
      const budgetPath = 'budgets';
      const budgetQuery = query(collection(db, budgetPath), where('userId', '==', user.uid));
      const unsubscribeBudget = onSnapshot(
        budgetQuery,
        (snapshot) => {
          const budgetData: CategoryBudget[] = [];
          snapshot.forEach((docSnap) => {
            budgetData.push(docSnap.data() as CategoryBudget);
          });
          if (budgetData.length === 0) {
            const init = Object.entries(INITIAL_BUDGETS).map(([catId, limit]) => ({
              categoryId: catId,
              monthlyLimit: limit,
            }));
            setBudgets(init);
          } else {
            setBudgets(budgetData);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, budgetPath);
        }
      );

      return () => {
        unsubscribeTx();
        unsubscribeBudget();
      };
    } else if (isGuestMode) {
      // Load Guest Mode from localStorage or initialize with sample data
      try {
        const savedTx = localStorage.getItem(LOCAL_TX_KEY);
        if (savedTx) {
          setTransactions(JSON.parse(savedTx));
        } else {
          const samples = getSampleTransactions();
          setTransactions(samples);
          localStorage.setItem(LOCAL_TX_KEY, JSON.stringify(samples));
        }

        const savedBudgets = localStorage.getItem(LOCAL_BUDGET_KEY);
        if (savedBudgets) {
          setBudgets(JSON.parse(savedBudgets));
        } else {
          const init = Object.entries(INITIAL_BUDGETS).map(([catId, limit]) => ({
            categoryId: catId,
            monthlyLimit: limit,
          }));
          setBudgets(init);
          localStorage.setItem(LOCAL_BUDGET_KEY, JSON.stringify(init));
        }
      } catch (err) {
        console.warn('Error reading local guest data:', err);
      }
    } else {
      setTransactions([]);
      setBudgets([]);
    }
  }, [user, isGuestMode]);

  // Sync Guest Data to LocalStorage on changes
  useEffect(() => {
    if (!user && isGuestMode && transactions.length > 0) {
      try {
        localStorage.setItem(LOCAL_TX_KEY, JSON.stringify(transactions));
      } catch (e) {
        console.warn('Failed saving local tx:', e);
      }
    }
  }, [transactions, user, isGuestMode]);

  useEffect(() => {
    if (!user && isGuestMode && budgets.length > 0) {
      try {
        localStorage.setItem(LOCAL_BUDGET_KEY, JSON.stringify(budgets));
      } catch (e) {
        console.warn('Failed saving local budgets:', e);
      }
    }
  }, [budgets, user, isGuestMode]);

  const handleLogin = async () => {
    if (isAuthenticating) return;
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      const code = error?.code || '';
      // Normal cancellations by user do not throw uncaught errors or alarms
      if (
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/user-cancelled'
      ) {
        // User closed or dismissed the popup safely
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Jendela popup login diblokir oleh browser. Harap izinkan popup untuk situs ini atau coba buka di tab baru.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'Domain saat ini belum diotorisasi di Firebase Authentication. Anda dapat menggunakan Mode Demo / Tamu.'
        );
      } else {
        setAuthError(
          error?.message || 'Gagal masuk dengan Google. Silakan coba lagi atau gunakan Mode Tamu.'
        );
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleGithubLogin = async () => {
    if (isAuthenticating) return;
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, githubProvider);
    } catch (error: any) {
      const code = error?.code || '';
      if (
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/user-cancelled'
      ) {
        // User closed or dismissed the popup safely
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Jendela popup login diblokir oleh browser. Harap izinkan popup untuk situs ini.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Metode login GitHub belum diaktifkan pada konsol Firebase. Silakan gunakan Akun Google atau Mode Tamu.'
        );
      } else {
        setAuthError(
          error?.message || 'Gagal masuk dengan GitHub. Silakan gunakan Akun Google atau Mode Tamu.'
        );
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleEnterGuestMode = () => {
    setIsGuestMode(true);
    localStorage.setItem('catatan_keuangan_mode', 'guest');
    setAuthError(null);
  };

  const handleLogout = async () => {
    try {
      if (user) {
        await signOut(auth);
      }
      setIsGuestMode(false);
      localStorage.setItem('catatan_keuangan_mode', 'auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 dark:border-indigo-400"></div>
      </div>
    );
  }

  // Not signed in and not in guest mode -> Show modern login screen
  if (!user && !isGuestMode) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors relative">
        <OfflineIndicator />
        {/* Top Dark mode toggle on login page */}
        <div className="absolute top-4 right-4">
          <button
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shadow-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-sm sm:max-w-md w-full shadow-xl border border-slate-100 dark:border-slate-800 text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center mx-auto mb-5 shadow-xs">
            <Wallet className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-400 dark:text-emerald-300" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Catatan Keuangan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-6 sm:mb-7 leading-relaxed">
            Kelola transaksi, pantau anggaran bulanan, dan cadangkan data keuangan pribadi Anda secara aman.
          </p>

          {/* Auth Error Banner if applicable */}
          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-left flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs text-rose-800 dark:text-rose-300 leading-relaxed font-medium">
                {authError}
              </div>
              <button
                onClick={() => setAuthError(null)}
                className="text-rose-400 hover:text-rose-600 dark:hover:text-rose-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleLogin}
              disabled={isAuthenticating}
              className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 active:scale-98 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {isAuthenticating ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <LogIn className="w-4 h-4 text-emerald-400 dark:text-emerald-300" />
              )}
              <span>{isAuthenticating ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}</span>
            </button>

            <button
              onClick={handleGithubLogin}
              disabled={isAuthenticating}
              className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 active:scale-98 text-slate-800 dark:text-slate-200 font-semibold rounded-xl text-xs sm:text-sm border border-slate-200/80 dark:border-slate-700 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Github className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <span>Lanjutkan dengan GitHub</span>
            </button>

            <div className="relative py-2 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <span className="relative px-3 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-400">
                atau
              </span>
            </div>

            <button
              onClick={handleEnterGuestMode}
              className="w-full py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 active:scale-98 text-indigo-700 dark:text-indigo-300 font-semibold rounded-xl text-xs border border-indigo-200/60 dark:border-indigo-800/60 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Coba Langsung (Mode Tamu / Demo)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Derived Months
  const availableMonths = getAvailableMonths(transactions);

  // Summary Math for Selected Month
  const currentMonthTxs = transactions.filter((t) => t.date && t.date.startsWith(selectedMonth));
  
  let totalIncome = 0;
  let totalExpense = 0;

  currentMonthTxs.forEach((t) => {
    if (t.type === 'pemasukan') totalIncome += t.amount;
    if (t.type === 'pengeluaran') totalExpense += t.amount;
  });

  const netBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

  // Transaction Actions
  const handleSaveTransaction = async (
    txData: Omit<Transaction, 'id' | 'createdAt'>,
    id?: string
  ) => {
    if (user) {
      try {
        if (id) {
          await updateDoc(doc(db, 'transactions', id), txData as any);
        } else {
          await addDoc(collection(db, 'transactions'), {
            ...txData,
            userId: user.uid,
            createdAt: Date.now(),
          });
        }
      } catch (e) {
        handleFirestoreError(e, id ? OperationType.UPDATE : OperationType.CREATE, 'transactions');
      }
    } else {
      // Guest mode local mutation
      if (id) {
        setTransactions((prev) =>
          prev.map((t) => (t.id === id ? { ...t, ...txData } : t))
        );
      } else {
        const newTx: Transaction = {
          ...txData,
          id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          createdAt: Date.now(),
        };
        setTransactions((prev) => [newTx, ...prev]);
      }
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus catatan transaksi ini?')) {
      if (user) {
        try {
          await deleteDoc(doc(db, 'transactions', id));
        } catch (e) {
          handleFirestoreError(e, OperationType.DELETE, `transactions/${id}`);
        }
      } else {
        setTransactions((prev) => prev.filter((t) => t.id !== id));
      }
    }
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setIsTxModalOpen(true);
  };

  const handleOpenNewTxModal = () => {
    setEditingTx(null);
    setIsTxModalOpen(true);
  };

  const handleSaveBudgets = async (updatedBudgets: CategoryBudget[]) => {
    if (user) {
      try {
        for (const b of updatedBudgets) {
          const budgetDocId = `${user.uid}_${b.categoryId}`;
          await setDoc(doc(db, 'budgets', budgetDocId), {
            userId: user.uid,
            categoryId: b.categoryId,
            monthlyLimit: b.monthlyLimit,
          });
        }
        setBudgets(updatedBudgets);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, 'budgets');
      }
    } else {
      setBudgets(updatedBudgets);
    }
  };

  const handleRestoreData = async (importedTransactions: Transaction[]) => {
    if (user) {
      if (confirm('Apakah Anda yakin ingin mengimpor data ini ke database cloud Anda?')) {
        for (const tx of importedTransactions) {
          try {
            await addDoc(collection(db, 'transactions'), {
              type: tx.type,
              amount: tx.amount,
              categoryId: tx.categoryId,
              date: tx.date,
              description: tx.description,
              createdAt: tx.createdAt || Date.now(),
              userId: user.uid,
            });
          } catch (e) {
            handleFirestoreError(e, OperationType.CREATE, 'transactions');
          }
        }
      }
    } else {
      setTransactions(importedTransactions);
    }
  };

  const handleResetSampleData = async () => {
    const samples = getSampleTransactions();
    if (user) {
      for (const tx of samples) {
        try {
          await addDoc(collection(db, 'transactions'), {
            type: tx.type,
            amount: tx.amount,
            categoryId: tx.categoryId,
            date: tx.date,
            description: tx.description,
            createdAt: tx.createdAt || Date.now(),
            userId: user.uid,
          });
        } catch (e) {
          handleFirestoreError(e, OperationType.CREATE, 'transactions');
        }
      }
    } else {
      setTransactions(samples);
      const initBudgets = Object.entries(INITIAL_BUDGETS).map(([catId, limit]) => ({
        categoryId: catId,
        monthlyLimit: limit,
      }));
      setBudgets(initBudgets);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 pb-28 md:pb-12 transition-colors duration-200">
      <OfflineIndicator />
      {/* Header / Navbar */}
      <Navbar
        selectedMonth={selectedMonth}
        onChangeMonth={setSelectedMonth}
        availableMonths={availableMonths}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenTransactionModal={handleOpenNewTxModal}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
        userEmail={user?.email}
        isGuest={!user && isGuestMode}
        onSignIn={() => {
          setIsGuestMode(false);
          localStorage.setItem('catatan_keuangan_mode', 'auth');
        }}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        {/* Ringkasan View */}
        {activeTab === 'ringkasan' && (
          <div>
            <SummaryCards
              totalIncome={totalIncome}
              totalExpense={totalExpense}
              netBalance={netBalance}
              savingsRate={savingsRate}
              monthLabel={getMonthYearLabel(selectedMonth)}
            />
            <FinancialInsights
              transactions={transactions}
              categories={DEFAULT_CATEGORIES}
              budgets={budgets}
              selectedMonth={selectedMonth}
            />
            <ChartsSection
              transactions={transactions}
              categories={DEFAULT_CATEGORIES}
              budgets={budgets}
              selectedMonth={selectedMonth}
              onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
            />
            <TransactionList
              transactions={transactions}
              categories={DEFAULT_CATEGORIES}
              onEdit={handleEditTransaction}
              onDelete={handleDeleteTransaction}
              onAddNew={handleOpenNewTxModal}
              selectedMonth={selectedMonth}
            />
          </div>
        )}

        {/* Transaksi View */}
        {activeTab === 'transaksi' && (
          <div>
            <TransactionList
              transactions={transactions}
              categories={DEFAULT_CATEGORIES}
              onEdit={handleEditTransaction}
              onDelete={handleDeleteTransaction}
              onAddNew={handleOpenNewTxModal}
              selectedMonth={selectedMonth}
            />
          </div>
        )}

        {/* Grafik View */}
        {activeTab === 'grafik' && (
          <div>
            <ChartsSection
              transactions={transactions}
              categories={DEFAULT_CATEGORIES}
              budgets={budgets}
              selectedMonth={selectedMonth}
              onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
            />
          </div>
        )}

        {/* Anggaran View */}
        {activeTab === 'anggaran' && (
          <div>
            <SummaryCards
              totalIncome={totalIncome}
              totalExpense={totalExpense}
              netBalance={netBalance}
              savingsRate={savingsRate}
              monthLabel={getMonthYearLabel(selectedMonth)}
            />
            <ChartsSection
              transactions={transactions}
              categories={DEFAULT_CATEGORIES}
              budgets={budgets}
              selectedMonth={selectedMonth}
              onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar & FAB */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onOpenTransactionModal={handleOpenNewTxModal}
        transactionCount={currentMonthTxs.length}
      />

      {/* Modals with Mobile Bottom-Sheet Behavior */}
      <TransactionFormModal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        onSave={handleSaveTransaction}
        categories={DEFAULT_CATEGORIES}
        editingTransaction={editingTx}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        categories={DEFAULT_CATEGORIES}
        budgets={budgets}
        onSaveBudgets={handleSaveBudgets}
      />

      <ExportImportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        transactions={transactions}
        categories={DEFAULT_CATEGORIES}
        selectedMonth={selectedMonth}
        onRestoreData={handleRestoreData}
        onResetSampleData={handleResetSampleData}
      />

      {/* PWA Floating Install Banner for mobile & desktop */}
      <PWAInstallBanner variant="floating" />
    </div>
  );
}

