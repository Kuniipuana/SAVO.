import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  Check,
  CheckCircle2,
  Pencil,
  Wallet,
  X,
} from 'lucide-react';
import { formatCOP, formatPercentEs } from '../data/budgetData';

interface FinancialSummaryProps {
  monthlyBudget: number;
  totalIncome: number;
  totalSpent: number;
  availableBalance: number;
  cutoffLabel: string;
  onUpdateMonthlyBudget: (newBudget: number) => void;
}

export function FinancialSummary({
  monthlyBudget,
  totalIncome,
  totalSpent,
  availableBalance,
  cutoffLabel,
  onUpdateMonthlyBudget,
}: FinancialSummaryProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInputRaw, setBudgetInputRaw] = useState(String(monthlyBudget));
  const [budgetError, setBudgetError] = useState<string | null>(null);

  useEffect(() => {
    setBudgetInputRaw(String(monthlyBudget));
    setIsEditingBudget(false);
    setBudgetError(null);
  }, [monthlyBudget]);

  const effectiveBudget = monthlyBudget + totalIncome;
  const isNegativeBalance = availableBalance < 0;
  const rawSpentPercent =
    effectiveBudget > 0 ? (totalSpent / effectiveBudget) * 100 : 0;
  const barSpentPercent = Math.min(100, Math.max(0, rawSpentPercent));
  const availablePercent = Math.max(0, 100 - rawSpentPercent);

  const absFormattedBalance = Math.abs(Math.round(availableBalance))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  function startEditing() {
    setBudgetInputRaw(String(monthlyBudget));
    setBudgetError(null);
    setIsEditingBudget(true);
  }

  function cancelEditing() {
    setBudgetInputRaw(String(monthlyBudget));
    setBudgetError(null);
    setIsEditingBudget(false);
  }

  function handleBudgetInputChange(value: string) {
    const digitsOnly = value.replace(/[^\d]/g, '').slice(0, 9);
    setBudgetInputRaw(digitsOnly);
    if (budgetError) {
      setBudgetError(null);
    }
  }

  function handleSaveBudget(event: FormEvent) {
    event.preventDefault();
    const parsed = Number(budgetInputRaw);

    if (!budgetInputRaw || !Number.isFinite(parsed) || parsed <= 0) {
      setBudgetError('Ingresa un presupuesto mayor a $0 COP.');
      return;
    }

    onUpdateMonthlyBudget(Math.round(parsed));
    setIsEditingBudget(false);
    setBudgetError(null);
  }

  return (
    <section
      aria-labelledby="resumen-financiero-heading"
      className="relative overflow-hidden bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-4px_rgba(6,78,56,0.06)] dark:shadow-none transition-colors duration-200"
    >
      {/* Detalle decorativo sutil de ondas verdes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 150"
        fill="none"
        className="pointer-events-none select-none absolute -top-2 right-0 w-64 sm:w-80 h-auto opacity-75 dark:opacity-20"
      >
        <defs>
          <linearGradient id="savo-wave-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop
              offset="0%"
              stopColor={isNegativeBalance ? '#FECDD3' : '#E5F5EC'}
              stopOpacity="0.8"
            />
            <stop
              offset="100%"
              stopColor={isNegativeBalance ? '#E11D48' : '#A8E6C3'}
              stopOpacity="0.4"
            />
          </linearGradient>
          <linearGradient id="savo-wave-2" x1="20%" y1="0%" x2="100%" y2="100%">
            <stop
              offset="0%"
              stopColor={isNegativeBalance ? '#FDA4AF' : '#A8E6C3'}
              stopOpacity="0.5"
            />
            <stop
              offset="100%"
              stopColor={isNegativeBalance ? '#BE123C' : '#176B4D'}
              stopOpacity="0.25"
            />
          </linearGradient>
        </defs>
        <path
          d="M45 0C110 22 145 78 228 84C286 88 328 112 360 140V0H45Z"
          fill="url(#savo-wave-1)"
        />
        <path
          d="M135 0C185 32 222 52 282 54C320 55 344 74 360 95V0H135Z"
          fill="url(#savo-wave-2)"
        />
      </svg>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center pb-6 border-b border-[#E8EBE9] dark:border-[#263D33]/60">
        {/* Columna 1: Saldo disponible + Estado de cuenta */}
        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id="resumen-financiero-heading"
              className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#69756E] dark:text-[#A8E6C3]"
            >
              Saldo disponible del mes
            </h2>

            <span
              role="status"
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                isNegativeBalance
                  ? 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300'
                  : 'bg-[#E5F5EC] dark:bg-[#182620] border-[#A8E6C3]/60 dark:border-[#064E38] text-[#064E38] dark:text-[#A8E6C3]'
              }`}
            >
              {isNegativeBalance ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#176B4D] dark:text-[#A8E6C3]" aria-hidden="true" />
              )}
              <span>
                {isNegativeBalance ? 'Balance negativo' : 'Balance positivo'}
              </span>
            </span>
          </div>

          <p
            className={`mt-2.5 tabular-nums tracking-tight leading-none flex items-baseline gap-2 flex-wrap ${
              isNegativeBalance
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-[#176B4D] dark:text-[#A8E6C3]'
            }`}
          >
            <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              {isNegativeBalance ? '-' : ''}${absFormattedBalance}
            </span>
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#064E38] dark:text-[#A8E6C3]">
              COP
            </span>
          </p>

          <p className="mt-3 text-xs sm:text-sm text-[#69756E] dark:text-slate-400">
            Presupuesto disponible menos gastos registrados hasta el {cutoffLabel}
          </p>
        </div>

        {/* Columna 2: Presupuesto disponible editable + ingresos */}
        <div className="lg:col-span-4 lg:border-l lg:border-[#E8EBE9] dark:lg:border-[#263D33] lg:pl-8">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-[#176B4D] dark:text-[#A8E6C3]">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>

            {!isEditingBudget && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#064E38] dark:text-[#A8E6C3] bg-[#E5F5EC] dark:bg-[#182620] hover:bg-[#A8E6C3]/40 border border-[#A8E6C3]/50 dark:border-[#263D33] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Editar base</span>
              </button>
            )}
          </div>

          <span className="block text-xs font-semibold uppercase tracking-wider text-[#69756E] dark:text-slate-400">
            Presupuesto mensual
          </span>

          {!isEditingBudget ? (
            <>
              <button
                type="button"
                onClick={startEditing}
                title="Haz clic para editar el presupuesto base mensual"
                className="mt-1 text-left font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#17231D] dark:text-white hover:text-[#176B4D] dark:hover:text-[#A8E6C3] transition-colors cursor-pointer"
              >
                {formatCOP(effectiveBudget)}
              </button>
              {totalIncome > 0 && (
                <p className="mt-1 text-xs text-[#69756E] dark:text-slate-400 tabular-nums">
                  Base {formatCOP(monthlyBudget)}{' '}
                  <span className="text-[#176B4D] dark:text-[#A8E6C3] font-semibold">
                    +{formatCOP(totalIncome)} ingresos
                  </span>
                </p>
              )}
            </>
          ) : (
            <form onSubmit={handleSaveBudget} className="mt-1.5 space-y-2">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#69756E] select-none"
                  >
                    $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    aria-label="Nuevo presupuesto base mensual en COP"
                    value={
                      budgetInputRaw
                        ? Number(budgetInputRaw)
                            .toString()
                            .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                        : ''
                    }
                    onChange={(e) => handleBudgetInputChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        cancelEditing();
                      }
                    }}
                    className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-[#176B4D] bg-[#F5F6F5] dark:bg-[#0D1613] font-display tabular-nums text-base font-bold text-[#17231D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#176B4D]/25"
                  />
                </div>

                <button
                  type="submit"
                  aria-label="Guardar presupuesto mensual"
                  className="p-2 rounded-lg bg-[#064E38] hover:bg-[#053F2E] text-white transition-colors cursor-pointer shrink-0"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={cancelEditing}
                  aria-label="Cancelar edición de presupuesto"
                  className="p-2 rounded-lg bg-[#E8EBE9] dark:bg-[#182620] hover:bg-[#E8EBE9]/80 dark:hover:bg-[#263D33] text-[#69756E] dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {budgetError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  {budgetError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Columna 3: Total gastado */}
        <div className="lg:col-span-3 lg:border-l lg:border-[#E8EBE9] dark:lg:border-[#263D33] lg:pl-8">
          <div className="text-[#176B4D] dark:text-[#A8E6C3] mb-2">
            <BarChart2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#69756E] dark:text-slate-400">
            Total gastado
          </span>
          <span className="mt-1 block font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#17231D] dark:text-white">
            {formatCOP(totalSpent)}
          </span>
        </div>
      </div>

      {/* Barra de progreso y porcentajes con tonalidades verdes */}
      <div className="relative z-10 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm mb-3">
          <div className="flex items-center gap-2 text-[#17231D] dark:text-[#E8EBE9]">
            <span
              aria-hidden="true"
              className={`inline-block w-3 h-3 rounded-[3px] shrink-0 ${
                isNegativeBalance
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : 'bg-[#064E38] dark:bg-[#A8E6C3]'
              }`}
            />
            <span>
              Gastado:{' '}
              <strong
                className={`tabular-nums font-bold ${
                  isNegativeBalance
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-[#17231D] dark:text-white'
                }`}
              >
                {formatPercentEs(rawSpentPercent)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 text-[#17231D] dark:text-[#E8EBE9]">
            <span
              aria-hidden="true"
              className={`inline-block w-3 h-3 rounded-[3px] shrink-0 ${
                isNegativeBalance
                  ? 'bg-rose-200 dark:bg-rose-950'
                  : 'bg-[#A8E6C3] dark:bg-[#176B4D]'
              }`}
            />
            <span>
              Disponible:{' '}
              <strong className="tabular-nums font-bold text-[#17231D] dark:text-white">
                {formatPercentEs(availablePercent)}
              </strong>
            </span>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Distribución del presupuesto mensual"
          aria-valuenow={Math.round(barSpentPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
          className={`h-3.5 w-full rounded-full overflow-hidden flex border border-[#E8EBE9]/60 dark:border-[#263D33] ${
            isNegativeBalance
              ? 'bg-rose-100 dark:bg-rose-950'
              : 'bg-[#E5F5EC] dark:bg-[#182620]'
          }`}
        >
          <div
            style={{ width: `${barSpentPercent}%` }}
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              isNegativeBalance
                ? 'bg-rose-600 dark:bg-rose-500'
                : 'bg-gradient-to-r from-[#064E38] to-[#176B4D] dark:from-[#176B4D] dark:to-[#A8E6C3]'
            }`}
          />
        </div>
      </div>
    </section>
  );
}
