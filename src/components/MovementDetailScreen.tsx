import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Bus,
  Calendar,
  FileText,
  Hash,
  Landmark,
  LayoutGrid,
  MessageSquareText,
  Pencil,
  PieChart,
  ShoppingBag,
  Tag,
  Ticket,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseRecord,
  formatCOP,
  formatPercentEs,
} from '../data/budgetData';

interface MovementDetailScreenProps {
  record: ExpenseRecord | null;
  monthlyBudget: number;
  backLabel: string;
  onBack: () => void;
  onEditExpense?: (record: ExpenseRecord) => void;
  onDeleteExpense?: (record: ExpenseRecord) => void;
}

function MovementIcon({ record }: { record: ExpenseRecord }) {
  const iconClass = 'w-5 h-5';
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

export function MovementDetailScreen({
  record,
  monthlyBudget,
  backLabel,
  onBack,
  onEditExpense,
  onDeleteExpense,
}: MovementDetailScreenProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
  }, [record?.id]);

  if (!record) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3 py-2 -ml-3 rounded-xl text-sm font-medium text-[#69756E] dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
        </div>

        <section
          aria-label="Detalle del movimiento vacío"
          className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-8 sm:p-12 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-none text-center"
        >
          <p className="text-sm text-slate-400 dark:text-slate-400">
            Selecciona un gasto en Movimientos para ver el detalle
          </p>
        </section>
      </div>
    );
  }

  const isIncome = record.type === 'income';
  const budgetSharePercent =
    monthlyBudget > 0 ? (record.amount / monthlyBudget) * 100 : 0;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 -ml-3 rounded-xl text-sm font-medium text-[#69756E] dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>
      </div>

      <section
        aria-labelledby="detalle-gasto-heading"
        className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-none"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-emerald-950/60">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                isIncome
                  ? 'bg-emerald-100 dark:bg-emerald-900/70 text-[#176B4D] dark:text-emerald-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/80 text-[#176B4D] dark:text-emerald-400'
              }`}
            >
              <MovementIcon record={record} />
            </div>
            <div>
              <span className="text-xs font-medium text-[#69756E] dark:text-slate-400">
                {isIncome ? 'Detalle del ingreso' : 'Detalle del movimiento'}
              </span>
              <h2
                id="detalle-gasto-heading"
                className="mt-0.5 text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight"
              >
                {record.description}
              </h2>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="block text-xs font-medium text-[#69756E] dark:text-slate-400">
              {isIncome ? 'Monto recibido' : 'Monto registrado'}
            </span>
            <span className="mt-0.5 block font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#176B4D] dark:text-emerald-400">
              {isIncome ? `+${formatCOP(record.amount)}` : formatCOP(record.amount)}
            </span>
          </div>
        </div>

        <dl className="divide-y divide-slate-100 dark:divide-emerald-950/60 mt-2">
          <div className="py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2">
              <Tag className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
              <span>Categoría</span>
            </dt>
            <dd className="text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
              {record.category}
            </dd>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
              <span>Descripción</span>
            </dt>
            <dd className="text-sm font-medium text-slate-800 dark:text-slate-200 text-right">
              {record.description}
            </dd>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
              <span>Fecha</span>
            </dt>
            <dd className="text-sm font-medium text-slate-800 dark:text-slate-200 text-right">
              {record.fullDateLabel} de 2026
            </dd>
          </div>

          {record.paymentMethod && (
            <div className="py-4 flex items-center justify-between gap-4">
              <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2">
                <Landmark className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
                <span>Medio de pago</span>
              </dt>
              <dd className="text-sm font-medium text-slate-800 dark:text-slate-200 text-right">
                {record.paymentMethod}
              </dd>
            </div>
          )}

          {record.notes && (
            <div className="py-4 flex items-start justify-between gap-4">
              <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2 shrink-0">
                <MessageSquareText className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
                <span>Observaciones</span>
              </dt>
              <dd className="text-sm text-slate-700 dark:text-slate-300 text-right max-w-sm">
                {record.notes}
              </dd>
            </div>
          )}

          <div className="py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
              <span>
                {isIncome
                  ? 'Aporte al presupuesto disponible'
                  : 'Peso en el presupuesto mensual'}
              </span>
            </dt>
            <dd className="tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
              {formatPercentEs(budgetSharePercent)}
            </dd>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <dt className="text-sm text-[#69756E] dark:text-slate-400 flex items-center gap-2">
              <Hash className="w-4 h-4 text-slate-400 dark:text-[#69756E]" aria-hidden="true" />
              <span>Referencia del movimiento</span>
            </dt>
            <dd className="font-mono tabular-nums text-xs font-medium text-[#69756E] dark:text-slate-400 text-right">
              {record.id.toUpperCase()}
            </dd>
          </div>
        </dl>

        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-emerald-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-emerald-950/60 hover:bg-slate-200/80 dark:hover:bg-emerald-900/60 text-sm font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Volver
          </button>

          {!isIncome && (
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {onDeleteExpense &&
                (confirmingDelete ? (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800">
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      ¿Eliminar gasto?
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(record)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Sí, eliminar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-emerald-950 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-900 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-sm font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                ))}

              {onEditExpense && (
                <button
                  type="button"
                  onClick={() => onEditExpense(record)}
                  className="px-5 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <Pencil className="w-4 h-4" aria-hidden="true" />
                  <span>Editar gasto</span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
