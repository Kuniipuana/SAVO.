import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Bus,
  ChevronRight,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Ticket,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  CATEGORY_SHORT_LABELS,
  ExpenseCategory,
  ExpenseRecord,
  formatCOP,
  MonthDataset,
} from '../data/budgetData';

interface MovementsModalProps {
  dataset: MonthDataset;
  records: ExpenseRecord[];
  onClose: () => void;
  onSelectMovement: (record: ExpenseRecord) => void;
  onEditMovement?: (record: ExpenseRecord) => void;
  onDeleteMovement?: (record: ExpenseRecord) => void;
  onOpenRegisterExpense: () => void;
  onOpenRegisterIncome: () => void;
}

type ModalFilter = 'Todas' | 'Ingresos' | ExpenseCategory;

const FILTER_OPTIONS: ModalFilter[] = [
  'Todas',
  'Ingresos',
  ...CATEGORY_LIST,
];

function MovementIcon({ record }: { record: ExpenseRecord }) {
  const iconClass = 'w-4 h-4';
  if (record.type === 'income') {
    return <Banknote className={iconClass} aria-hidden="true" />;
  }
  switch (record.category) {
    case ExpenseCategory.Alimentacion:
      return <Utensils className={iconClass} aria-hidden="true" />;
    case ExpenseCategory.Transporte:
      return <Bus className={iconClass} aria-hidden="true" />;
    case ExpenseCategory.ServiciosPublicos:
      return <LayoutGrid className={iconClass} aria-hidden="true" />;
    case ExpenseCategory.RopaCompras:
      return <ShoppingBag className={iconClass} aria-hidden="true" />;
    case ExpenseCategory.Entretenimiento:
      return <Ticket className={iconClass} aria-hidden="true" />;
    default:
      return <Banknote className={iconClass} aria-hidden="true" />;
  }
}

export function MovementsScreen({
  dataset,
  records,
  onClose,
  onSelectMovement,
  onEditMovement,
  onDeleteMovement,
  onOpenRegisterExpense,
  onOpenRegisterIncome,
}: MovementsModalProps) {
  const [filter, setFilter] = useState<ModalFilter>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const hasExpenses = useMemo(
    () => records.some((item) => item.type === 'expense'),
    [records]
  );

  const chronologicalRecords = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return [...records]
      .reverse()
      .filter((item) => {
        const matchesFilter =
          filter === 'Todas'
            ? true
            : filter === 'Ingresos'
              ? item.type === 'income'
              : item.type === 'expense' && item.category === filter;

        const matchesSearch =
          !normalizedQuery ||
          item.description.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          item.dateLabel.toLowerCase().includes(normalizedQuery);

        return matchesFilter && matchesSearch;
      });
  }, [records, filter, searchQuery]);

  const { filteredExpensesTotal, filteredIncomesTotal } = useMemo(() => {
    let expenses = 0;
    let incomes = 0;
    for (const item of chronologicalRecords) {
      if (item.type === 'income') {
        incomes += item.amount;
      } else {
        expenses += item.amount;
      }
    }
    return { filteredExpensesTotal: expenses, filteredIncomesTotal: incomes };
  }, [chronologicalRecords]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/45 dark:bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="movimientos-modal-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-emerald-950/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-100 dark:border-emerald-950/60 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 text-[#176B4D] dark:text-emerald-400 shrink-0">
              <Layers className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="movimientos-modal-heading"
                className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight"
              >
                Historial de {dataset.label}
              </h2>
              <p className="mt-0.5 text-sm text-[#69756E] dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
                <span>
                  <span className="tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                    {chronologicalRecords.length}
                  </span>{' '}
                  {chronologicalRecords.length === 1 ? 'registro' : 'registros'}
                </span>
                {filteredExpensesTotal > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                      Gastos: {formatCOP(filteredExpensesTotal)}
                    </span>
                  </>
                )}
                {filteredIncomesTotal > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-semibold text-[#176B4D] dark:text-emerald-400">
                      Ingresos: +{formatCOP(filteredIncomesTotal)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="p-2 -mr-2 -mt-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {hasExpenses && (
          <div className="px-6 py-4 border-b border-slate-100 dark:border-emerald-950/60 space-y-3.5 shrink-0 bg-slate-50/50 dark:bg-[#0E1714]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por concepto, categoría o fecha..."
                  aria-label="Buscar en el historial"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#111C18] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenRegisterIncome}
                  className="px-3.5 py-2 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Nuevo ingreso</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenRegisterExpense}
                  className="px-3.5 py-2 rounded-xl bg-[#A8E6C3] hover:bg-[#96DCB3] text-[#064E38] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 text-[#064E38]" aria-hidden="true" />
                  <span>Nuevo gasto</span>
                </button>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filtrar historial por tipo o categoría"
              className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1"
            >
              {FILTER_OPTIONS.map((opt) => {
                const isActive = filter === opt;
                const label =
                  opt === 'Todas' || opt === 'Ingresos'
                    ? opt
                    : CATEGORY_SHORT_LABELS[opt];

                return (
                  <button
                    key={opt}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(opt)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#176B4D] text-white'
                        : 'bg-white dark:bg-emerald-950/60 border border-[#E8EBE9]/80 dark:border-emerald-900/60 text-[#69756E] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-emerald-900/60'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="px-6 py-4 overflow-y-auto flex-1">
          {!hasExpenses ? (
            <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E5F5EC] dark:bg-[#182620] text-[#176B4D] dark:text-[#A8E6C3] border border-[#A8E6C3]/50 dark:border-[#263D33] flex items-center justify-center mb-4">
                <Layers className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#17231D] dark:text-white tracking-tight">
                Tus gastos van a vivir aquí
              </h3>
              <p className="mt-2 text-sm text-[#69756E] dark:text-slate-400 max-w-sm">
                Cada vez que pagues algo, lo registras y aparece en esta lista
              </p>
              <button
                type="button"
                onClick={onOpenRegisterExpense}
                className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#064E38] hover:bg-[#053F2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E38]"
              >
                <Plus className="w-4 h-4 text-[#A8E6C3] shrink-0" aria-hidden="true" />
                <span>Registrar gasto</span>
              </button>
            </div>
          ) : chronologicalRecords.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No se encontraron movimientos con ese criterio.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('Todas');
                  setSearchQuery('');
                }}
                className="mt-3 px-4 py-2 rounded-lg text-xs font-semibold text-[#176B4D] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 transition-colors cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {chronologicalRecords.map((item) => {
                const isIncome = item.type === 'income';
                const isConfirming = confirmDeleteId === item.id;
                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[#E8EBE9]/75 dark:border-emerald-950/60 bg-white dark:bg-[#13201B] hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/40 transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectMovement(item)}
                        className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                            isIncome
                              ? 'bg-emerald-100 dark:bg-emerald-900/70 text-[#176B4D] dark:text-emerald-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/80 text-[#176B4D] dark:text-emerald-400'
                          }`}
                        >
                          <MovementIcon record={item} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.description}
                          </p>
                          <p className="mt-0.5 text-xs text-[#69756E] dark:text-slate-400 flex items-center gap-1.5 truncate">
                            <span className="tabular-nums shrink-0">
                              {isIncome ? `${item.dateLabel} · Ingreso` : item.fullDateLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.category}</span>
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`tabular-nums text-sm font-bold whitespace-nowrap ${
                            isIncome
                              ? 'text-[#176B4D] dark:text-emerald-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {isIncome ? `+${formatCOP(item.amount)}` : formatCOP(item.amount)}
                        </span>

                        {!isIncome && (onEditMovement || onDeleteMovement) && (
                          <div className="flex items-center gap-1">
                            {isConfirming && onDeleteMovement ? (
                              <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 rounded-lg px-2 py-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteMovement(item);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                                >
                                  Eliminar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-0.5 rounded text-xs font-medium text-[#69756E] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-emerald-900 cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <>
                                {onEditMovement && (
                                  <button
                                    type="button"
                                    onClick={() => onEditMovement(item)}
                                    aria-label={`Editar gasto ${item.description}`}
                                    title="Editar gasto"
                                    className="p-1.5 rounded-lg text-[#69756E] hover:text-[#176B4D] dark:hover:text-[#A8E6C3] hover:bg-[#E5F5EC] dark:hover:bg-[#182620] transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                                {onDeleteMovement && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    aria-label={`Eliminar gasto ${item.description}`}
                                    title="Eliminar gasto"
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectMovement(item)}
                          aria-label={`Ver detalle de ${item.description}`}
                          className="p-1 rounded-lg text-slate-400 group-hover:text-[#176B4D] dark:group-hover:text-emerald-400 transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
