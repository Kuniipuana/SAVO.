import { useMemo, useState } from 'react';
import {
  BarChart2,
  Bus,
  Calendar,
  Gamepad2,
  LayoutGrid,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  DailyExpenseSummary,
  ExpenseCategory,
  formatCOP,
  formatShortCOP,
} from '../data/budgetData';

interface DailyExpensesChartProps {
  dailySeries: DailyExpenseSummary[];
  shortMonth: string;
  daysInMonth: number;
  selectedCategory: ExpenseCategory | 'Todas';
  onSelectCategory: (category: ExpenseCategory | 'Todas') => void;
  selectedDay: number;
  onSelectDay: (day: number) => void;
}

const FILTER_OPTIONS: Array<ExpenseCategory | 'Todas'> = [
  'Todas',
  ...CATEGORY_LIST,
];

const SHORT_CATEGORY_LABELS: Record<ExpenseCategory | 'Todas', string> = {
  Todas: 'Todas',
  [ExpenseCategory.Alimentacion]: 'Alimentación',
  [ExpenseCategory.Transporte]: 'Transporte',
  [ExpenseCategory.ServiciosPublicos]: 'Servicios',
  [ExpenseCategory.Salud]: 'Salud',
  [ExpenseCategory.Entretenimiento]: 'Entretenimiento',
  [ExpenseCategory.RopaCompras]: 'Ropa y compras',
  [ExpenseCategory.Educacion]: 'Educación',
  [ExpenseCategory.Vivienda]: 'Vivienda',
  [ExpenseCategory.Otros]: 'Otros',
};

function FilterCategoryIcon({
  category,
}: {
  category: ExpenseCategory | 'Todas';
}) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (category) {
    case 'Todas':
      return null;
    case ExpenseCategory.Alimentacion:
      return <Utensils className={cls} aria-hidden="true" />;
    case ExpenseCategory.Transporte:
      return <Bus className={cls} aria-hidden="true" />;
    case ExpenseCategory.ServiciosPublicos:
      return <LayoutGrid className={cls} aria-hidden="true" />;
    case ExpenseCategory.RopaCompras:
      return <ShoppingBag className={cls} aria-hidden="true" />;
    case ExpenseCategory.Entretenimiento:
      return <Gamepad2 className={cls} aria-hidden="true" />;
  }
}

export function DailyExpensesChart({
  dailySeries,
  shortMonth,
  daysInMonth,
  selectedCategory,
  onSelectCategory,
  selectedDay,
  onSelectDay,
}: DailyExpensesChartProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const { maxAmount, yTicks, filteredTotal, activeDaysCount } = useMemo(() => {
    const rawMax = Math.max(...dailySeries.map((d) => d.totalAmount), 0);
    const step = rawMax > 80000 ? 50000 : 25000;
    const ceiling = Math.max(step * 3, Math.ceil(rawMax / step) * step);
    const ticks = [0, ceiling / 3, (ceiling * 2) / 3, ceiling].map((v) =>
      Math.round(v)
    );
    const total = dailySeries.reduce((sum, d) => sum + d.totalAmount, 0);
    const activeCount = dailySeries.filter((d) => d.totalAmount > 0).length;

    return {
      maxAmount: ceiling,
      yTicks: ticks,
      filteredTotal: total,
      activeDaysCount: activeCount,
    };
  }, [dailySeries]);

  const activeDaySummary =
    dailySeries.find((d) => d.day === selectedDay) ??
    dailySeries[dailySeries.length - 1];

  const monthFullName = shortMonth === 'nov' ? 'noviembre' : 'octubre';
  const keyTickDays = new Set([1, 5, 10, 15, 20, 25, daysInMonth]);

  return (
    <section
      aria-labelledby="grafico-diario-heading"
      className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-7 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-none flex flex-col justify-between h-full transition-colors duration-200"
    >
      <div>
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 text-[#176B4D] dark:text-emerald-400 shrink-0">
            <BarChart2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="grafico-diario-heading"
              className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-snug"
            >
              Gastos diarios del mes
            </h2>
            <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
              <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {formatCOP(filteredTotal)}
              </span>{' '}
              <span aria-hidden="true">·</span> {activeDaysCount}{' '}
              {activeDaysCount === 1
                ? 'día con movimientos'
                : 'días con movimientos'}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar gastos diarios por categoría"
          className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {FILTER_OPTIONS.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onSelectCategory(category)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 cursor-pointer ${
                  isActive
                    ? 'bg-[#176B4D] text-white'
                    : 'bg-slate-100/90 dark:bg-emerald-950/60 text-[#69756E] dark:text-slate-300 hover:bg-slate-200/75 dark:hover:bg-emerald-900/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FilterCategoryIcon category={category} />
                <span>{SHORT_CATEGORY_LABELS[category]}</span>
              </button>
            );
          })}
        </div>

        {/* Gráfico de barras interactivo */}
        <div className="mt-8 relative">
          <div className="flex gap-3">
            {/* Eje Y */}
            <div className="flex flex-col-reverse justify-between h-52 sm:h-60 text-right pr-1 select-none shrink-0">
              {yTicks.map((tick) => (
                <span
                  key={tick}
                  className="tabular-nums text-[11px] font-medium text-[#69756E] dark:text-slate-400 leading-none"
                >
                  {formatShortCOP(tick)}
                </span>
              ))}
            </div>

            {/* Área de barras, líneas guía punteadas y eje X */}
            <div className="flex-1 min-w-0">
              <div className="relative">
                {/* Líneas guía horizontales */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex flex-col justify-between pointer-events-none"
                >
                  {yTicks.map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-full border-t ${
                        idx === yTicks.length - 1
                          ? 'border-[#E8EBE9] dark:border-emerald-900/80'
                          : 'border-dashed border-[#E8EBE9]/80 dark:border-emerald-950/50'
                      }`}
                    />
                  ))}
                </div>

                {/* Barras del mes con tooltip al pasar el mouse */}
                <div
                  role="listbox"
                  aria-label="Gasto por día del mes"
                  onMouseLeave={() => setHoveredDay(null)}
                  className="relative z-10 h-52 sm:h-60 flex items-end gap-[3px] sm:gap-1.5"
                >
                  {dailySeries.map((item) => {
                    const heightPercent =
                      maxAmount > 0 ? (item.totalAmount / maxAmount) * 100 : 0;
                    const isSelected = item.day === selectedDay;
                    const isHovered = item.day === hoveredDay;
                    const hasExpense = item.totalAmount > 0;

                    // Alineación inteligente para no cortar tooltips en los bordes
                    const tooltipPositionClass =
                      item.day <= 4
                        ? 'left-0'
                        : item.day >= daysInMonth - 3
                          ? 'right-0'
                          : 'left-1/2 -translate-x-1/2';

                    return (
                      <button
                        key={item.day}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        aria-label={`${item.fullDateLabel}: ${formatCOP(
                          item.totalAmount
                        )}`}
                        onMouseEnter={() => {
                          setHoveredDay(item.day);
                          onSelectDay(item.day);
                        }}
                        onFocus={() => {
                          setHoveredDay(item.day);
                          onSelectDay(item.day);
                        }}
                        onBlur={() => setHoveredDay(null)}
                        onClick={() => onSelectDay(item.day)}
                        className="group relative flex-1 h-full flex flex-col justify-end items-center focus-visible:outline-none cursor-pointer"
                      >
                        {/* Tooltip flotante con fecha y monto */}
                        {isHovered && (
                          <div
                            role="tooltip"
                            className={`pointer-events-none absolute bottom-full mb-2.5 z-30 px-3 py-2 rounded-xl bg-slate-900 dark:bg-emerald-950 border border-slate-800 dark:border-emerald-800 text-white shadow-lg whitespace-nowrap ${tooltipPositionClass}`}
                          >
                            <span className="block text-[11px] font-medium text-slate-300 dark:text-emerald-300">
                              {item.fullDateLabel}
                            </span>
                            <span className="mt-0.5 block tabular-nums text-xs font-bold text-white">
                              {formatCOP(item.totalAmount)}
                            </span>
                          </div>
                        )}

                        <span
                          className={`w-full rounded-t-[4px] transition-all duration-150 ${
                            !hasExpense
                              ? isSelected || isHovered
                                ? 'h-[4px] bg-emerald-500'
                                : 'h-[2px] bg-slate-200 dark:bg-emerald-950/60'
                              : isSelected || isHovered
                                ? 'bg-[#176B4D] dark:bg-emerald-400'
                                : 'bg-[#B4D8C4] dark:bg-emerald-800/75 group-hover:bg-[#6EB590] dark:group-hover:bg-emerald-600'
                          }`}
                          style={
                            hasExpense
                              ? { height: `${Math.max(heightPercent, 4)}%` }
                              : undefined
                          }
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Etiquetas alineadas por barra en el eje X */}
              <div
                aria-hidden="true"
                className="mt-2.5 flex items-center gap-[3px] sm:gap-1.5 select-none"
              >
                {dailySeries.map((item) => {
                  const isKeyTick = keyTickDays.has(item.day);
                  const isSecondaryTick =
                    item.day === 5 || item.day === 15 || item.day === 25;
                  const isActiveTick =
                    item.day === hoveredDay || item.day === selectedDay;

                  const displayClass = isActiveTick
                    ? 'inline-block font-bold text-[#176B4D] dark:text-emerald-400'
                    : isSecondaryTick
                      ? 'hidden sm:inline-block font-medium text-[#69756E] dark:text-slate-400'
                      : isKeyTick
                        ? 'inline-block font-medium text-[#69756E] dark:text-slate-300'
                        : 'hidden';

                  return (
                    <div
                      key={item.day}
                      className="flex-1 text-center min-w-0"
                    >
                      <span
                        className={`tabular-nums text-[11px] leading-none whitespace-nowrap ${displayClass}`}
                      >
                        {item.day}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Título explícito y visible del eje X */}
              <p className="mt-2 text-center text-xs font-semibold text-[#69756E] dark:text-slate-400">
                Días del mes ({monthFullName})
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detalle del día seleccionado */}
      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-emerald-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-h-[64px]">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#69756E] dark:text-slate-400 flex items-center gap-1.5">
            <Calendar
              className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-[#69756E]"
              aria-hidden="true"
            />
            <span>{activeDaySummary.fullDateLabel}</span>
          </p>
          {activeDaySummary.records.length > 0 ? (
            <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
              {activeDaySummary.records
                .map((r) => `${r.description} (${r.category})`)
                .join(' · ')}
            </p>
          ) : (
            <p className="mt-1.5 text-sm text-slate-400 dark:text-slate-400">
              Sin gastos registrados en esta fecha
              {selectedCategory !== 'Todas' ? ` para ${selectedCategory}` : ''}
            </p>
          )}
        </div>

        <div className="shrink-0 sm:border-l sm:border-slate-100 dark:sm:border-emerald-950/60 sm:pl-5 sm:text-right">
          <span className="block text-[11px] font-medium text-[#69756E] dark:text-slate-400 mb-1">
            Total del día
          </span>
          <span
            className={`inline-block tabular-nums text-sm font-bold px-3 py-1 rounded-lg ${
              activeDaySummary.totalAmount > 0
                ? 'bg-emerald-100/80 dark:bg-emerald-900/60 text-emerald-950 dark:text-emerald-200'
                : 'bg-slate-100 dark:bg-emerald-950/40 text-slate-400 dark:text-slate-400'
            }`}
          >
            {formatCOP(activeDaySummary.totalAmount)}
          </span>
        </div>
      </div>
    </section>
  );
}
