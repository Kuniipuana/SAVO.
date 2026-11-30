import { useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Bus,
  Layers,
  LayoutGrid,
  Pencil,
  ShoppingBag,
  Ticket,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  CATEGORY_SHORT_LABELS,
  ExpenseCategory,
  ExpenseRecord,
  formatCOP,
} from '../data/budgetData';

interface RecentMovementsProps {
  movements: ExpenseRecord[];
  selectedDay: number;
  onSelectMovement: (record: ExpenseRecord) => void;
  onEditMovement?: (record: ExpenseRecord) => void;
  onDeleteMovement?: (record: ExpenseRecord) => void;
  onViewAll: () => void;
}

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

export function RecentMovements({
  movements,
  selectedDay,
  onSelectMovement,
  onEditMovement,
  onDeleteMovement,
  onViewAll,
}: RecentMovementsProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <section
      aria-labelledby="ultimos-movimientos-heading"
      className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-7 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-none flex flex-col justify-between h-full transition-colors duration-200"
    >
      <div>
        <div className="pb-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 text-[#176B4D] dark:text-emerald-400 shrink-0">
              <Layers className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="ultimos-movimientos-heading"
                className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-snug"
              >
                Últimos movimientos
              </h2>
              <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
                Los 5 movimientos más recientes del mes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-semibold text-[#176B4D] dark:text-emerald-400 hover:text-[#13593E] dark:hover:text-emerald-300 inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ver todo</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <ul className="space-y-3">
          {movements.map((item) => {
            const isIncome = item.type === 'income';
            const isHighlighted = !isIncome && item.day === selectedDay;
            const titleText = isIncome
              ? item.description
              : CATEGORY_SHORT_LABELS[item.category as ExpenseCategory] ??
                item.category;

            const isConfirming = confirmDeleteId === item.id;

            return (
              <li
                key={item.id}
                className={`rounded-xl border transition-colors duration-150 ${
                  isHighlighted
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/50'
                    : 'border-[#E8EBE9]/75 dark:border-emerald-950/60 bg-white dark:bg-[#13201B] hover:border-emerald-200 dark:hover:border-emerald-800 hover:bg-slate-50/70 dark:hover:bg-emerald-950/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectMovement(item)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left py-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg"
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
                        {titleText}
                      </p>
                      <p className="mt-0.5 text-xs text-[#69756E] dark:text-slate-400 flex items-center gap-1.5 truncate">
                        <span className="tabular-nums shrink-0">
                          {item.dateLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`truncate ${
                            isIncome
                              ? 'text-[#176B4D] dark:text-emerald-400 font-medium'
                              : ''
                          }`}
                        >
                          {isIncome ? 'Ingreso' : item.shortDescription}
                        </span>
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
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
                      <div className="flex items-center gap-0.5 ml-1">
                        {isConfirming && onDeleteMovement ? (
                          <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 rounded-lg px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteMovement(item);
                                setConfirmDeleteId(null);
                              }}
                              className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                            >
                              Borrar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-0.5 rounded text-[11px] font-medium text-[#69756E] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-emerald-900 cursor-pointer"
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
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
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
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
