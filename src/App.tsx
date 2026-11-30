/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Layers,
  Loader2,
  LogOut,
  Moon,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AccountProfileScreen } from './components/AccountProfileScreen';
import { EstablishmentsModal } from './components/EstablishmentsModal';
import {
  AssistantDrawer,
  AssistantExpenseInput,
  AssistantUpdateExpenseInput,
} from './components/AssistantDrawer';
import { AuthScreen } from './components/AuthScreen';
import { DailyExpensesChart } from './components/DailyExpensesChart';
import { FinancialSummary } from './components/FinancialSummary';
import { MovementDetailScreen } from './components/MovementDetailScreen';
import { MovementsScreen } from './components/MovementsScreen';
import { RecentMovements } from './components/RecentMovements';
import { RegisterExpenseScreen } from './components/RegisterExpenseScreen';
import { RegisterIncomeScreen } from './components/RegisterIncomeScreen';
import {
  buildDailySeries,
  createExpenseRecordForMonth,
  createIncomeRecordForMonth,
  ExpenseCategory,
  ExpenseRecord,
  formatCOP,
  IncomeCategory,
  MONTH_DATASETS,
  MonthDataset,
  PaymentMethod,
} from './data/budgetData';
import { auth } from './firebase';
import {
  addUserMovement,
  deleteUserMovement,
  ensureUserProfile,
  saveUserMonthlyBudget,
  subscribeToMonthBudget,
  subscribeToMonthMovements,
  updateUserMovement,
} from './services/budgetSync';

type AppView =
  | 'dashboard'
  | 'register-expense'
  | 'edit-expense'
  | 'register-income'
  | 'detail'
  | 'profile';

function SavoLogoMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      className="w-8 h-8 shrink-0"
    >
      <circle
        cx="18"
        cy="18"
        r="18"
        className="fill-[#13593E] dark:fill-emerald-600"
      />
      <path
        d="M11.5 14.5C11.5 11.7386 13.7386 9.5 16.5 9.5C19.2614 9.5 21.5 11.7386 21.5 14.5V18.5C21.5 21.2614 19.2614 23.5 16.5 23.5C13.7386 23.5 11.5 21.2614 11.5 18.5V14.5Z"
        stroke="white"
        strokeWidth="2.3"
        transform="rotate(-25 16.5 16.5)"
      />
      <path
        d="M14.5 17.5C14.5 14.7386 16.7386 12.5 19.5 12.5C22.2614 12.5 24.5 14.7386 24.5 17.5V21.5C24.5 24.2614 22.2614 26.5 19.5 26.5C16.7386 26.5 14.5 24.2614 14.5 21.5V17.5Z"
        stroke="white"
        strokeWidth="2.3"
        strokeOpacity="0.9"
        transform="rotate(-25 19.5 19.5)"
      />
    </svg>
  );
}

const THEME_STORAGE_KEY = 'savo-theme';

function getInitialTheme(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialTheme);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);

  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [isMovementsModalOpen, setIsMovementsModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [detailOriginView, setDetailOriginView] = useState<
    'dashboard' | 'movements-modal'
  >('dashboard');
  const [activeMonthId, setActiveMonthId] =
    useState<MonthDataset['id']>('nov-2026');
  const [recordsByMonth, setRecordsByMonth] = useState<
    Record<MonthDataset['id'], ExpenseRecord[]>
  >(() => ({
    'nov-2026': [],
    'oct-2026': [],
  }));
  const [budgetsByMonth, setBudgetsByMonth] = useState<
    Record<MonthDataset['id'], number>
  >(() => ({
    'nov-2026': MONTH_DATASETS[0].monthlyBudget,
    'oct-2026': MONTH_DATASETS[1].monthlyBudget,
  }));
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(
    null
  );
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [isEstablishmentsModalOpen, setIsEstablishmentsModalOpen] = useState(false);
  const [presetEstablishment, setPresetEstablishment] = useState('');
  const [editOriginView, setEditOriginView] = useState<
    'dashboard' | 'detail' | 'movements-modal'
  >('dashboard');
  const [savedBanner, setSavedBanner] = useState<{
    message: string;
    detail: string;
  } | null>(null);

  const [isMonthMenuOpen, setIsMonthMenuOpen] = useState(false);
  const [isAccountInfoOpen, setIsAccountInfoOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    ExpenseCategory | 'Todas'
  >('Todas');
  const [selectedDay, setSelectedDay] = useState<number>(30);

  const monthMenuRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors
    }
  }, [isDark]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setCurrentUser(firebaseUser);
      setIsAuthReady(true);

      if (!firebaseUser) {
        setRecordsByMonth({
          'nov-2026': [],
          'oct-2026': [],
        });
        setBudgetsByMonth({
          'nov-2026': MONTH_DATASETS[0].monthlyBudget,
          'oct-2026': MONTH_DATASETS[1].monthlyBudget,
        });
        setSelectedMovementId(null);
        setEditingExpenseId(null);
        setSavedBanner(null);
        setCurrentView('dashboard');
        setIsMovementsModalOpen(false);
        setIsAssistantOpen(false);
        setIsAccountInfoOpen(false);
      } else if (firebaseUser.emailVerified) {
        void ensureUserProfile(firebaseUser, true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        monthMenuRef.current &&
        !monthMenuRef.current.contains(event.target as Node)
      ) {
        setIsMonthMenuOpen(false);
      }
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setIsAccountInfoOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeDataset = useMemo(
    () =>
      MONTH_DATASETS.find((m) => m.id === activeMonthId) ?? MONTH_DATASETS[0],
    [activeMonthId]
  );

  const isAuthenticatedAndVerified = Boolean(
    isAuthReady && currentUser && currentUser.emailVerified
  );

  useEffect(() => {
    if (!isAuthenticatedAndVerified || !currentUser) return;

    const unsubBudget = subscribeToMonthBudget(
      currentUser.uid,
      activeDataset.id,
      (savedBudget) => {
        if (savedBudget !== null) {
          setBudgetsByMonth((prev) => ({
            ...prev,
            [activeDataset.id]: savedBudget,
          }));
        }
      }
    );

    const unsubMovements = subscribeToMonthMovements(
      currentUser.uid,
      activeDataset.id,
      (records) => {
        setRecordsByMonth((prev) => ({
          ...prev,
          [activeDataset.id]: records,
        }));
      }
    );

    return () => {
      unsubBudget();
      unsubMovements();
    };
  }, [isAuthenticatedAndVerified, currentUser, activeDataset.id, authRefreshTick]);

  const activeRecords = recordsByMonth[activeDataset.id];
  const activeMonthlyBudget = budgetsByMonth[activeDataset.id];

  const hasExpenses = useMemo(
    () => activeRecords.some((record) => record.type === 'expense'),
    [activeRecords]
  );

  const totalSpent = useMemo(
    () =>
      activeRecords
        .filter((record) => record.type === 'expense')
        .reduce((sum, record) => sum + record.amount, 0),
    [activeRecords]
  );

  const totalIncome = useMemo(
    () =>
      activeRecords
        .filter((record) => record.type === 'income')
        .reduce((sum, record) => sum + record.amount, 0),
    [activeRecords]
  );

  const effectiveBudget = activeMonthlyBudget + totalIncome;
  const availableBalance = effectiveBudget - totalSpent;

  const recentFiveMovements = useMemo(
    () => [...activeRecords].reverse().slice(0, 5),
    [activeRecords]
  );

  const dailySeries = useMemo(
    () => buildDailySeries(activeDataset, activeRecords, selectedCategory),
    [activeDataset, activeRecords, selectedCategory]
  );

  const selectedMovement = useMemo(
    () => activeRecords.find((r) => r.id === selectedMovementId) ?? null,
    [activeRecords, selectedMovementId]
  );

  const editingExpense = useMemo(
    () =>
      activeRecords.find(
        (r) => r.id === editingExpenseId && r.type === 'expense'
      ) ?? null,
    [activeRecords, editingExpenseId]
  );

  function handleSelectMonth(month: MonthDataset) {
    setActiveMonthId(month.id);
    setSelectedDay(month.daysInMonth);
    setSelectedCategory('Todas');
    setSelectedMovementId(null);
    setEditingExpenseId(null);
    setSavedBanner(null);
    setIsMonthMenuOpen(false);
    if (currentView === 'detail' || currentView === 'edit-expense') {
      setCurrentView('dashboard');
    }
  }

  function handleOpenDetail(
    record: ExpenseRecord,
    origin: 'dashboard' | 'movements-modal'
  ) {
    setIsMovementsModalOpen(false);
    setSelectedMovementId(record.id);
    setDetailOriginView(origin);
    setCurrentView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenRegisterExpense() {
    setIsMovementsModalOpen(false);
    setSavedBanner(null);
    setCurrentView('register-expense');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenRegisterIncome() {
    setIsMovementsModalOpen(false);
    setSavedBanner(null);
    setCurrentView('register-income');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function insertRecordChronologically(
    newRecord: ExpenseRecord,
    targetMonthId: MonthDataset['id'] = activeDataset.id
  ) {
    setRecordsByMonth((prev) => {
      const existing = prev[targetMonthId];
      const insertIndex = existing.reduce((lastIdx, item, idx) => {
        return item.day <= newRecord.day ? idx + 1 : lastIdx;
      }, 0);

      const updated = [
        ...existing.slice(0, insertIndex),
        newRecord,
        ...existing.slice(insertIndex),
      ];

      return {
        ...prev,
        [targetMonthId]: updated,
      };
    });
  }

  function handleSaveExpense(input: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    day: number;
    establishment: string;
    time: string;
    paymentMethod: PaymentMethod | string;
    notes: string;
    receiptBase64?: string;
  }) {
    const newRecord = createExpenseRecordForMonth(activeDataset, input);
    insertRecordChronologically(newRecord, activeDataset.id);
    if (currentUser?.emailVerified) {
      void addUserMovement(currentUser, activeDataset.id, newRecord);
    }

    setSelectedCategory('Todas');
    setSelectedDay(newRecord.day);
    setPresetEstablishment('');
    setSavedBanner({
      message: 'Gasto guardado correctamente.',
      detail: `${formatCOP(newRecord.amount)} en ${newRecord.establishment || newRecord.category} (${newRecord.description})`,
    });
    setCurrentView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAssistantRegisterExpense(input: AssistantExpenseInput) {
    const targetDataset = input.date.startsWith('2026-10-')
      ? MONTH_DATASETS[1]
      : input.date.startsWith('2026-11-')
        ? MONTH_DATASETS[0]
        : activeDataset;

    const rawDay = Number(input.date.split('-')[2]);
    const validDay =
      Number.isInteger(rawDay) &&
      rawDay >= 1 &&
      rawDay <= targetDataset.daysInMonth
        ? rawDay
        : targetDataset.daysInMonth;

    const newRecord: ExpenseRecord = {
      ...createExpenseRecordForMonth(targetDataset, {
        amount: input.amount,
        category: input.category,
        description: input.description,
        day: validDay,
      }),
      dateISO: input.date,
    };

    insertRecordChronologically(newRecord, targetDataset.id);
    if (currentUser?.emailVerified) {
      void addUserMovement(currentUser, targetDataset.id, newRecord);
    }

    if (targetDataset.id !== activeDataset.id) {
      setActiveMonthId(targetDataset.id);
    }

    const userFirstName =
      (currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Usuario')
        .trim()
        .split(/\s+/)[0] || 'Usuario';

    setSelectedCategory('Todas');
    setSelectedDay(newRecord.day);
    setSavedBanner({
      message: `¡Listo, ${userFirstName}! Gasto guardado desde el asistente.`,
      detail: `${formatCOP(newRecord.amount)} en ${newRecord.category} (${newRecord.description})`,
    });
  }

  function handleAssistantUpdateExpense(input: AssistantUpdateExpenseInput) {
    const target = activeRecords.find(
      (r) => r.id === input.expenseId && r.type === 'expense'
    );
    if (!target) return;

    const rawDay = input.date ? Number(input.date.split('-')[2]) : target.day;
    const validDay =
      Number.isInteger(rawDay) &&
      rawDay >= 1 &&
      rawDay <= activeDataset.daysInMonth
        ? rawDay
        : target.day;

    const computed = createExpenseRecordForMonth(activeDataset, {
      amount: input.amount,
      category: input.category,
      description: input.description,
      day: validDay,
    });
    const monthPrefix = activeDataset.id === 'nov-2026' ? '2026-11' : '2026-10';
    const updatedRecord: ExpenseRecord = {
      ...target,
      day: computed.day,
      dateLabel: computed.dateLabel,
      fullDateLabel: computed.fullDateLabel,
      category: computed.category,
      description: computed.description,
      shortDescription: computed.shortDescription,
      amount: computed.amount,
      dateISO:
        input.date ?? `${monthPrefix}-${String(computed.day).padStart(2, '0')}`,
    };

    setRecordsByMonth((prev) => {
      const filtered = prev[activeDataset.id].filter(
        (item) => item.id !== updatedRecord.id
      );
      const insertIndex = filtered.reduce((lastIdx, item, idx) => {
        return item.day <= updatedRecord.day ? idx + 1 : lastIdx;
      }, 0);
      return {
        ...prev,
        [activeDataset.id]: [
          ...filtered.slice(0, insertIndex),
          updatedRecord,
          ...filtered.slice(insertIndex),
        ],
      };
    });

    if (currentUser?.emailVerified) {
      void updateUserMovement(currentUser, activeDataset.id, updatedRecord);
    }

    const userFirstName =
      (currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Usuario')
        .trim()
        .split(/\s+/)[0] || 'Usuario';

    setSelectedCategory('Todas');
    setSelectedDay(updatedRecord.day);
    setSavedBanner({
      message: `¡Listo, ${userFirstName}! Gasto actualizado desde el asistente.`,
      detail: `${formatCOP(updatedRecord.amount)} en ${updatedRecord.category} (${updatedRecord.description})`,
    });
  }

  function handleAssistantDeleteExpense(expenseId: string) {
    const target = activeRecords.find(
      (r) => r.id === expenseId && r.type === 'expense'
    );
    if (!target) return;
    handleDeleteExpense(target);
  }

  function handleSaveIncome(input: {
    amount: number;
    description: string;
    category: IncomeCategory;
    dateISO: string;
    paymentMethod: PaymentMethod;
    notes: string;
  }) {
    const newRecord = createIncomeRecordForMonth(activeDataset, input);
    insertRecordChronologically(newRecord);
    if (currentUser?.emailVerified) {
      void addUserMovement(currentUser, activeDataset.id, newRecord);
    }

    setSavedBanner({
      message: 'Ingreso registrado correctamente.',
      detail: `+${formatCOP(newRecord.amount)} · ${newRecord.description} (${newRecord.category})`,
    });
    setCurrentView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenEditExpense(
    record: ExpenseRecord,
    origin: 'dashboard' | 'detail' | 'movements-modal'
  ) {
    if (record.type !== 'expense') return;
    setIsMovementsModalOpen(false);
    setEditingExpenseId(record.id);
    setEditOriginView(origin);
    setSavedBanner(null);
    setCurrentView('edit-expense');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSaveEditedExpense(input: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    day: number;
    establishment: string;
    time: string;
    paymentMethod: PaymentMethod | string;
    notes: string;
    receiptBase64?: string;
  }) {
    if (!editingExpense) return;

    const computed = createExpenseRecordForMonth(activeDataset, input);
    const monthPrefix = activeDataset.id === 'nov-2026' ? '2026-11' : '2026-10';
    const updatedRecord: ExpenseRecord = {
      ...editingExpense,
      day: computed.day,
      dateLabel: computed.dateLabel,
      fullDateLabel: computed.fullDateLabel,
      category: computed.category,
      description: computed.description,
      shortDescription: computed.shortDescription,
      amount: computed.amount,
      establishment: input.establishment,
      time: input.time,
      paymentMethod: input.paymentMethod,
      notes: input.notes,
      receiptBase64: input.receiptBase64,
      dateISO: `${monthPrefix}-${String(computed.day).padStart(2, '0')}`,
    };

    setRecordsByMonth((prev) => {
      const filtered = prev[activeDataset.id].filter(
        (item) => item.id !== updatedRecord.id
      );
      const insertIndex = filtered.reduce((lastIdx, item, idx) => {
        return item.day <= updatedRecord.day ? idx + 1 : lastIdx;
      }, 0);

      const updatedList = [
        ...filtered.slice(0, insertIndex),
        updatedRecord,
        ...filtered.slice(insertIndex),
      ];

      return {
        ...prev,
        [activeDataset.id]: updatedList,
      };
    });

    if (currentUser?.emailVerified) {
      void updateUserMovement(currentUser, activeDataset.id, updatedRecord);
    }

    setSelectedCategory('Todas');
    setSelectedDay(updatedRecord.day);
    setEditingExpenseId(null);
    setSavedBanner({
      message: 'Gasto actualizado correctamente.',
      detail: `${formatCOP(updatedRecord.amount)} en ${updatedRecord.category} (${updatedRecord.description})`,
    });

    if (editOriginView === 'detail') {
      setSelectedMovementId(updatedRecord.id);
      setCurrentView('detail');
    } else {
      setCurrentView('dashboard');
      if (editOriginView === 'movements-modal') {
        setIsMovementsModalOpen(true);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDeleteExpense(record: ExpenseRecord) {
    if (record.type !== 'expense') return;

    setRecordsByMonth((prev) => ({
      ...prev,
      [activeDataset.id]: prev[activeDataset.id].filter(
        (item) => item.id !== record.id
      ),
    }));

    if (currentUser?.emailVerified) {
      void deleteUserMovement(currentUser, activeDataset.id, record.id);
    }

    if (selectedMovementId === record.id) {
      setSelectedMovementId(null);
    }
    if (editingExpenseId === record.id) {
      setEditingExpenseId(null);
    }

    setSavedBanner({
      message: 'Gasto eliminado correctamente.',
      detail: `${formatCOP(record.amount)} en ${record.category} (${record.description})`,
    });

    if (currentView === 'detail' || currentView === 'edit-expense') {
      setCurrentView('dashboard');
      if (
        (currentView === 'detail' && detailOriginView === 'movements-modal') ||
        (currentView === 'edit-expense' && editOriginView === 'movements-modal')
      ) {
        setIsMovementsModalOpen(true);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function handleUserVerified() {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setCurrentUser(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        await ensureUserProfile(auth.currentUser, true);
        setAuthRefreshTick((t) => t + 1);
      }
    }
  }

  async function handleSignOut() {
    setIsAccountInfoOpen(false);
    await signOut(auth);
  }

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#F5F6F5] dark:bg-[#111C18] flex flex-col items-center justify-center p-4">
        <div className="flex items-center gap-2.5">
          <SavoLogoMark />
          <span className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            SAVO
            <span className="text-[#176B4D] dark:text-emerald-400">.</span>
          </span>
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-[#69756E] dark:text-slate-400">
          <Loader2
            className="w-4 h-4 animate-spin text-[#176B4D] dark:text-emerald-400"
            aria-hidden="true"
          />
          <span>Verificando tu sesión...</span>
        </div>
      </div>
    );
  }

  if (!currentUser || !currentUser.emailVerified) {
    return (
      <AuthScreen
        unverifiedUser={
          currentUser && !currentUser.emailVerified ? currentUser : null
        }
        onUserVerified={handleUserVerified}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F5] dark:bg-[#111C18] text-[#17231D] dark:text-[#E8EBE9] transition-colors duration-200">
      <header className="border-b border-[#E8EBE9] dark:border-[#263D33] bg-white dark:bg-[#111C18] transition-colors duration-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => {
              setIsMovementsModalOpen(false);
              setCurrentView('dashboard');
            }}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D] rounded-lg"
          >
            <SavoLogoMark />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#17231D] dark:text-white whitespace-nowrap shrink-0">
              SAVO
              <span className="text-[#176B4D] dark:text-[#A8E6C3]">.</span>
            </h1>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsEstablishmentsModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5F6F5] dark:bg-[#182620] border border-[#E8EBE9] dark:border-[#263D33] text-xs sm:text-sm font-semibold text-[#17231D] dark:text-[#E8EBE9] hover:bg-[#E8EBE9]/70 dark:hover:bg-[#263D33] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Ver mis establecimientos"
            >
              <Building2 className="w-4 h-4 text-[#176B4D] dark:text-[#A8E6C3] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Establecimientos</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={
                isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              title={
                isDark ? 'Modo oscuro (cambiar a claro)' : 'Modo claro (cambiar a oscuro)'
              }
              aria-pressed={isDark}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D] cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-[#182620] border-[#263D33] text-[#A8E6C3] hover:bg-[#263D33]'
                  : 'bg-[#F5F6F5] border-[#E8EBE9] text-[#176B4D] hover:bg-[#E8EBE9]'
              }`}
            >
              {isDark ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <div ref={monthMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsMonthMenuOpen((prev) => !prev)}
                aria-expanded={isMonthMenuOpen}
                aria-haspopup="listbox"
                className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F5F6F5] dark:bg-[#182620] border border-[#E8EBE9] dark:border-[#263D33] text-xs sm:text-sm font-semibold text-[#17231D] dark:text-[#E8EBE9] hover:bg-[#E8EBE9]/70 dark:hover:bg-[#263D33] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D] cursor-pointer"
              >
                <Calendar
                  className="w-4 h-4 text-[#176B4D] dark:text-[#A8E6C3] shrink-0"
                  aria-hidden="true"
                />
                <span>{activeDataset.label}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#69756E] transition-transform duration-150 ${
                    isMonthMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isMonthMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Seleccionar mes"
                  className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-[#182620] border border-[#E8EBE9] dark:border-[#263D33] shadow-lg py-1.5 z-30"
                >
                  {MONTH_DATASETS.map((month) => {
                    const isSelected = month.id === activeDataset.id;
                    return (
                      <button
                        key={month.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectMonth(month)}
                        className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E5F5EC] dark:bg-[#111C18] text-[#064E38] dark:text-[#A8E6C3] font-bold'
                            : 'text-[#17231D] dark:text-[#E8EBE9] hover:bg-[#F5F6F5] dark:hover:bg-[#263D33]/60'
                        }`}
                      >
                        <span>{month.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsAccountInfoOpen((prev) => !prev)}
                aria-label="Cuenta de usuario y cierre de sesión"
                aria-expanded={isAccountInfoOpen}
                className="w-9 h-9 rounded-full bg-[#F5F6F5] dark:bg-[#182620] border border-[#E8EBE9] dark:border-[#263D33] flex items-center justify-center text-[#69756E] dark:text-[#A8E6C3] hover:bg-[#E8EBE9] dark:hover:bg-[#263D33] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D] shrink-0"
              >
                <UserIcon className="w-4 h-4" aria-hidden="true" />
              </button>

              {isAccountInfoOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#182620] border border-[#E8EBE9] dark:border-[#263D33] shadow-lg p-3.5 z-30">
                  <div className="pb-2.5 border-b border-[#E8EBE9] dark:border-[#263D33]/60">
                    <p className="text-xs font-bold text-[#17231D] dark:text-white truncate">
                      {currentUser.displayName || 'Usuario SAVO'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#69756E] dark:text-[#A8E6C3] truncate flex items-center gap-1">
                      <ShieldCheck
                        className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#A8E6C3] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{currentUser.email}</span>
                    </p>
                  </div>

                  <p className="mt-2.5 text-[11px] text-[#69756E] dark:text-[#E8EBE9]/70">
                    Moneda activa: Pesos colombianos (COP)
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountInfoOpen(false);
                      setCurrentView('profile');
                    }}
                    className="mt-2.5 w-full px-3 py-2 rounded-xl bg-[#F5F6F5] dark:bg-[#111C18] hover:bg-[#E8EBE9] dark:hover:bg-[#263D33] text-xs font-semibold text-[#17231D] dark:text-[#E8EBE9] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#A8E6C3]" />
                    <span>Mi cuenta y perfil</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1.5 w-full px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentView === 'dashboard' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Mi Presupuesto Mensual
              </h2>
              <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
                Visualiza tu saldo disponible y registra tus ingresos o pagos al instante
              </p>
            </div>

            {savedBanner && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                role="status"
                className="mt-6 flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 text-sm text-emerald-950 dark:text-emerald-200"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2
                    className="w-4 h-4 text-[#176B4D] dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="truncate">
                    <strong className="font-semibold">{savedBanner.message}</strong>{' '}
                    <span className="tabular-nums text-emerald-800 dark:text-emerald-300">
                      {savedBanner.detail}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSavedBanner(null)}
                  aria-label="Cerrar aviso"
                  className="p-1 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}

            <div className="mt-6">
              <FinancialSummary
                monthlyBudget={activeMonthlyBudget}
                totalIncome={totalIncome}
                totalSpent={totalSpent}
                availableBalance={availableBalance}
                cutoffLabel={activeDataset.summaryCutoffLabel}
                onUpdateMonthlyBudget={(newBudget) => {
                  setBudgetsByMonth((prev) => ({
                    ...prev,
                    [activeDataset.id]: newBudget,
                  }));
                  if (currentUser?.emailVerified) {
                    void saveUserMonthlyBudget(
                      currentUser,
                      activeDataset.id,
                      newBudget
                    );
                  }
                }}
              />
            </div>

            <section
              aria-labelledby="acciones-rapidas-heading"
              className="mt-7 flex justify-center"
            >
              <div className="w-full max-w-2xl bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_-4px_rgba(6,78,56,0.06)] dark:shadow-none transition-colors duration-200">
                <div className="flex items-center justify-center mb-3.5">
                  <h3
                    id="acciones-rapidas-heading"
                    className="text-xs font-bold uppercase tracking-wider text-[#69756E] dark:text-[#A8E6C3]"
                  >
                    Acciones rápidas
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={handleOpenRegisterIncome}
                    className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#064E38] hover:bg-[#053F2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E38]"
                  >
                    <CircleDollarSign className="w-5 h-5 text-[#A8E6C3] shrink-0" aria-hidden="true" />
                    <span>Registrar nuevo ingreso</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenRegisterExpense}
                    className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#A8E6C3] hover:bg-[#96DCB3] text-[#064E38] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D]"
                  >
                    <Plus className="w-5 h-5 text-[#064E38] shrink-0" aria-hidden="true" />
                    <span>Registrar nuevo gasto</span>
                  </button>
                </div>
              </div>
            </section>

            {hasExpenses ? (
              <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
                  <DailyExpensesChart
                    dailySeries={dailySeries}
                    shortMonth={activeDataset.shortMonth}
                    daysInMonth={activeDataset.daysInMonth}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                    selectedDay={selectedDay}
                    onSelectDay={setSelectedDay}
                  />
                </div>

                <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
                  <RecentMovements
                    movements={recentFiveMovements}
                    selectedDay={selectedDay}
                    onSelectMovement={(record) =>
                      handleOpenDetail(record, 'dashboard')
                    }
                    onEditMovement={(record) =>
                      handleOpenEditExpense(record, 'dashboard')
                    }
                    onDeleteMovement={handleDeleteExpense}
                    onViewAll={() => setIsMovementsModalOpen(true)}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Dashboard vacío */}
                <section
                  aria-labelledby="dashboard-vacio-heading"
                  className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-8 sm:p-12 shadow-[0_4px_20px_-4px_rgba(6,78,56,0.06)] dark:shadow-none flex flex-col items-center justify-center text-center min-h-[340px] transition-colors duration-200"
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#E5F5EC] dark:bg-[#182620] border border-[#A8E6C3]/60 dark:border-[#263D33] text-[#176B4D] dark:text-[#A8E6C3] flex items-center justify-center mb-4 shadow-xs">
                    <Receipt className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <h3
                    id="dashboard-vacio-heading"
                    className="font-display text-xl sm:text-2xl font-bold text-[#17231D] dark:text-white tracking-tight"
                  >
                    Aún no hay gastos este mes
                  </h3>
                  <p className="mt-2 text-sm text-[#69756E] dark:text-slate-400 max-w-md">
                    Registra el primero y empieza a ver en qué se va la plata
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenRegisterExpense}
                    className="mt-6 min-h-[48px] px-6 py-3 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D]"
                  >
                    <Plus className="w-4 h-4 text-[#A8E6C3] shrink-0" aria-hidden="true" />
                    <span>Registrar tu primer gasto</span>
                  </button>
                </section>

                {/* Movimientos vacío + Detalle vacío */}
                <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-6">
                  <section
                    aria-labelledby="movimientos-vacio-heading"
                    className="bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(6,78,56,0.06)] dark:shadow-none flex-1 flex flex-col justify-between transition-colors duration-200"
                  >
                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E8EBE9] dark:border-[#263D33]/60">
                      <div className="flex items-center gap-2 text-[#17231D] dark:text-white">
                        <Layers
                          className="w-4 h-4 text-[#176B4D] dark:text-[#A8E6C3] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-bold tracking-tight">
                          Movimientos
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsMovementsModalOpen(true)}
                        className="text-xs font-semibold text-[#176B4D] dark:text-[#A8E6C3] hover:text-[#064E38] inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Ver todo</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="py-5 flex flex-col items-center justify-center text-center flex-1">
                      <h3
                        id="movimientos-vacio-heading"
                        className="font-display text-base font-bold text-[#17231D] dark:text-white tracking-tight"
                      >
                        Tus gastos van a vivir aquí
                      </h3>
                      <p className="mt-1.5 text-sm text-[#69756E] dark:text-slate-400 max-w-xs">
                        Cada vez que pagues algo, lo registras y aparece en esta lista
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenRegisterExpense}
                        className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E38] hover:bg-[#053F2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E38]"
                      >
                        <Plus className="w-4 h-4 text-[#A8E6C3] shrink-0" aria-hidden="true" />
                        <span>Registrar gasto</span>
                      </button>
                    </div>
                  </section>

                  <section
                    aria-labelledby="detalle-vacio-heading"
                    className="bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(6,78,56,0.06)] dark:shadow-none transition-colors duration-200"
                  >
                    <h3
                      id="detalle-vacio-heading"
                      className="text-xs font-bold uppercase tracking-wider text-[#064E38] dark:text-[#A8E6C3]"
                    >
                      Detalle
                    </h3>
                    <p className="mt-2 text-sm text-[#69756E] dark:text-slate-400">
                      Selecciona un gasto en Movimientos para ver el detalle
                    </p>
                  </section>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {currentView === 'register-expense' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <RegisterExpenseScreen
              dataset={activeDataset}
              availableBalance={availableBalance}
              initialEstablishment={presetEstablishment}
              existingRecords={activeRecords}
              onOpenEstablishmentsDirectory={() => setIsEstablishmentsModalOpen(true)}
              onBack={() => {
                setPresetEstablishment('');
                setCurrentView('dashboard');
              }}
              onSaveExpense={handleSaveExpense}
            />
          </motion.div>
        )}

        {currentView === 'edit-expense' && editingExpense && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <RegisterExpenseScreen
              key={editingExpense.id}
              dataset={activeDataset}
              availableBalance={availableBalance}
              initialRecord={editingExpense}
              existingRecords={activeRecords}
              onOpenEstablishmentsDirectory={() => setIsEstablishmentsModalOpen(true)}
              backLabel={
                editOriginView === 'detail'
                  ? 'Volver al detalle'
                  : editOriginView === 'movements-modal'
                    ? 'Volver al historial'
                    : 'Volver al dashboard'
              }
              onBack={() => {
                setEditingExpenseId(null);
                if (editOriginView === 'detail') {
                  setCurrentView('detail');
                } else {
                  setCurrentView('dashboard');
                  if (editOriginView === 'movements-modal') {
                    setIsMovementsModalOpen(true);
                  }
                }
              }}
              onSaveExpense={handleSaveEditedExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          </motion.div>
        )}

        {currentView === 'register-income' && (
          <RegisterIncomeScreen
            dataset={activeDataset}
            availableBalance={availableBalance}
            onBack={() => setCurrentView('dashboard')}
            onSaveIncome={handleSaveIncome}
          />
        )}

        {currentView === 'detail' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <MovementDetailScreen
              record={selectedMovement}
              monthlyBudget={effectiveBudget}
              backLabel={
                detailOriginView === 'movements-modal'
                  ? 'Volver al historial'
                  : 'Volver al dashboard'
              }
              onBack={() => {
                setCurrentView('dashboard');
                if (detailOriginView === 'movements-modal') {
                  setIsMovementsModalOpen(true);
                }
              }}
              onEditExpense={(record) =>
                handleOpenEditExpense(record, 'detail')
              }
              onDeleteExpense={handleDeleteExpense}
            />
          </motion.div>
        )}

        {currentView === 'profile' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <AccountProfileScreen
              currentUser={currentUser}
              dataset={activeDataset}
              records={activeRecords}
              isDark={isDark}
              onToggleTheme={() => setIsDark((prev) => !prev)}
              onBack={() => setCurrentView('dashboard')}
              onSignOut={handleSignOut}
            />
          </motion.div>
        )}
      </main>

      {isMovementsModalOpen && currentView === 'dashboard' && (
        <MovementsScreen
          dataset={activeDataset}
          records={activeRecords}
          onClose={() => setIsMovementsModalOpen(false)}
          onSelectMovement={(record) =>
            handleOpenDetail(record, 'movements-modal')
          }
          onEditMovement={(record) =>
            handleOpenEditExpense(record, 'movements-modal')
          }
          onDeleteMovement={handleDeleteExpense}
          onOpenRegisterExpense={handleOpenRegisterExpense}
          onOpenRegisterIncome={handleOpenRegisterIncome}
        />
      )}

      {isEstablishmentsModalOpen && (
        <EstablishmentsModal
          dataset={activeDataset}
          records={activeRecords}
          onClose={() => setIsEstablishmentsModalOpen(false)}
          onSelectEstablishmentForExpense={(estabName) => {
            setPresetEstablishment(estabName);
            handleOpenRegisterExpense();
          }}
        />
      )}

      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => setIsAssistantOpen(true)}
          aria-label="Abrir asistente inteligente"
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 h-12 px-5 rounded-2xl bg-[#064E38] hover:bg-[#053F2E] text-white text-sm font-semibold inline-flex items-center gap-2.5 shadow-[0_8px_20px_-4px_rgba(6,78,56,0.35)] transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E38]"
        >
          <Sparkles className="w-4 h-4 shrink-0 text-white" aria-hidden="true" />
          <span className="text-white">Asistente</span>
        </button>
      )}

      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        userName={
          currentUser.displayName?.trim() ||
          currentUser.email?.split('@')[0] ||
          'Usuario'
        }
        dataset={activeDataset}
        monthlyBudget={activeMonthlyBudget}
        totalIncome={totalIncome}
        effectiveBudget={effectiveBudget}
        totalSpent={totalSpent}
        availableBalance={availableBalance}
        recentExpenses={activeRecords}
        onRegisterExpense={handleAssistantRegisterExpense}
        onUpdateExpense={handleAssistantUpdateExpense}
        onDeleteExpense={handleAssistantDeleteExpense}
      />
    </div>
  );
}
