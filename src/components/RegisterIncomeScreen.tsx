import { FormEvent, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Landmark,
  Tag,
} from 'lucide-react';
import {
  formatCOP,
  INCOME_CATEGORY_LIST,
  IncomeCategory,
  MonthDataset,
  PAYMENT_METHOD_LIST,
  PaymentMethod,
  TODAY_ISO_DATE,
} from '../data/budgetData';

interface RegisterIncomeScreenProps {
  dataset: MonthDataset;
  availableBalance: number;
  onBack: () => void;
  onSaveIncome: (data: {
    amount: number;
    description: string;
    category: IncomeCategory;
    dateISO: string;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => void;
}

const QUICK_INCOME_AMOUNTS = [250000, 500000, 850000, 2500000];

export function RegisterIncomeScreen({
  dataset,
  availableBalance,
  onBack,
  onSaveIncome,
}: RegisterIncomeScreenProps) {
  const defaultDate =
    dataset.id === 'nov-2026' ? TODAY_ISO_DATE : '2026-10-31';

  const [amountRaw, setAmountRaw] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncomeCategory>(
    IncomeCategory.Salario
  );
  const [dateISO, setDateISO] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    PaymentMethod.Transferencia
  );
  const [notes, setNotes] = useState('');
  const [isSavedAnimation, setIsSavedAnimation] = useState(false);
  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    category?: string;
    dateISO?: string;
    paymentMethod?: string;
  }>({});

  const parsedAmount = Number(amountRaw.replace(/[^\d]/g, ''));
  const hasValidPreview = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const projectedBalance = hasValidPreview
    ? availableBalance + parsedAmount
    : availableBalance;

  function handleAmountChange(value: string) {
    if (value.includes('-')) {
      setErrors((prev) => ({
        ...prev,
        amount: 'No se permiten valores negativos.',
      }));
      return;
    }
    const digitsOnly = value.replace(/[^\d]/g, '').slice(0, 9);
    setAmountRaw(digitsOnly);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSavedAnimation) return;

    const nextErrors: {
      amount?: string;
      description?: string;
      category?: string;
      dateISO?: string;
      paymentMethod?: string;
    } = {};

    if (!amountRaw) {
      nextErrors.amount = 'Ingresa el valor del ingreso recibido.';
    } else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'El valor del ingreso debe ser mayor que cero ($0).';
    }

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      nextErrors.description = 'Escribe una descripción para identificar este ingreso.';
    } else if (trimmedDesc.length < 2) {
      nextErrors.description =
        'La descripción debe tener al menos 2 caracteres.';
    }

    if (!category) {
      nextErrors.category = 'Selecciona una categoría.';
    }

    if (!dateISO) {
      nextErrors.dateISO = 'Selecciona la fecha del ingreso.';
    }

    if (!paymentMethod) {
      nextErrors.paymentMethod = 'Selecciona un medio de pago.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSavedAnimation(true);
    setTimeout(() => {
      onSaveIncome({
        amount: parsedAmount,
        description: trimmedDesc,
        category,
        dateISO,
        paymentMethod,
        notes: notes.trim(),
      });
    }, 650);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 -ml-3 rounded-xl text-sm font-medium text-[#69756E] dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al dashboard</span>
        </button>

        <span className="text-xs font-medium text-[#69756E] dark:text-slate-400">
          {dataset.label}
        </span>
      </div>

      <section
        aria-labelledby="registrar-ingreso-heading"
        className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-none"
      >
        <div className="pb-5 border-b border-slate-100 dark:border-emerald-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#176B4D]/10 dark:bg-[#176B4D]/20 text-[#176B4D] dark:text-[#A8E6C3] flex items-center justify-center shrink-0">
              <CircleDollarSign className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="registrar-ingreso-heading"
                className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight"
              >
                Registrar Nuevo Ingreso
              </h2>
              <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
                Registra un ingreso del mes para aumentar automáticamente tu saldo disponible
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <span className="block text-[11px] font-medium text-[#69756E] dark:text-slate-400">
              Nuevo saldo disponible
            </span>
            <span className="tabular-nums text-sm font-bold text-[#176B4D] dark:text-emerald-400">
              {formatCOP(projectedBalance)}
            </span>
          </div>
        </div>

        {isSavedAnimation ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            role="status"
            className="py-12 text-center space-y-3"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-[#176B4D] dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Ingreso registrado correctamente.
            </p>
            <p className="text-sm text-[#69756E] dark:text-slate-400">
              Actualizando tu presupuesto y volviendo al Dashboard...
            </p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {/* Valor del ingreso (obligatorio) */}
            <div>
              <label
                htmlFor="income-amount"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Valor del ingreso <span className="text-[#176B4D]">*</span>
              </label>
              <div className="mt-2 relative flex items-center">
                <span
                  aria-hidden="true"
                  className="absolute left-4 font-display text-xl font-bold text-slate-400 dark:text-[#69756E] select-none"
                >
                  $
                </span>
                <input
                  id="income-amount"
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  placeholder="850.000"
                  value={
                    amountRaw
                      ? Number(amountRaw)
                          .toString()
                          .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                      : ''
                  }
                  onChange={(e) => handleAmountChange(e.target.value)}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? 'income-amount-error' : undefined}
                  className={`w-full pl-9 pr-16 py-3.5 rounded-xl border text-2xl font-display font-bold tabular-nums bg-slate-50/70 dark:bg-[#0D1613] text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 transition-colors ${
                    errors.amount
                      ? 'border-rose-400 focus:ring-rose-500/30'
                      : 'border-[#E8EBE9] dark:border-emerald-900/70 focus:border-[#176B4D] focus:ring-[#176B4D]/20'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="absolute right-4 text-xs font-bold tracking-wide text-slate-400 dark:text-[#69756E] select-none"
                >
                  COP
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {QUICK_INCOME_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAmountChange(String(preset))}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium tabular-nums bg-slate-100 dark:bg-emerald-950/60 text-[#69756E] dark:text-slate-300 hover:bg-[#176B4D]/10 hover:text-[#176B4D] dark:hover:text-[#A8E6C3] transition-colors cursor-pointer"
                  >
                    {formatCOP(preset)}
                  </button>
                ))}
              </div>

              {errors.amount && (
                <p
                  id="income-amount-error"
                  role="alert"
                  className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.amount}</span>
                </p>
              )}
            </div>

            {/* Descripción (obligatorio) */}
            <div>
              <label
                htmlFor="income-description"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Descripción <span className="text-[#176B4D]">*</span>
              </label>
              <input
                id="income-description"
                type="text"
                maxLength={70}
                placeholder="Ej. Salario, Freelance, Venta de computador, Bonificación..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? 'income-description-error' : undefined
                }
                className={`mt-2 w-full px-3.5 py-2.5 rounded-xl border text-sm bg-slate-50/70 dark:bg-[#0D1613] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 transition-colors ${
                  errors.description
                    ? 'border-rose-400 focus:ring-rose-500/30'
                    : 'border-[#E8EBE9] dark:border-emerald-900/70 focus:border-[#176B4D] focus:ring-[#176B4D]/20'
                }`}
              />
              {errors.description && (
                <p
                  id="income-description-error"
                  role="alert"
                  className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.description}</span>
                </p>
              )}
            </div>

            {/* Categoría y Fecha del ingreso */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="income-category"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Categoría <span className="text-[#176B4D]">*</span>
                </label>
                <div className="mt-2 relative">
                  <Tag
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    id="income-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as IncomeCategory)
                    }
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-[#176B4D]/20 cursor-pointer"
                  >
                    {INCOME_CATEGORY_LIST.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="income-date"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Fecha del ingreso <span className="text-[#176B4D]">*</span>
                </label>
                <div className="mt-2 relative">
                  <Calendar
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="income-date"
                    type="date"
                    value={dateISO}
                    onChange={(e) => {
                      setDateISO(e.target.value);
                      if (errors.dateISO) {
                        setErrors((prev) => ({ ...prev, dateISO: undefined }));
                      }
                    }}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm font-medium tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-[#176B4D]/20 cursor-pointer"
                  />
                </div>
                {errors.dateISO && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    {errors.dateISO}
                  </p>
                )}
              </div>
            </div>

            {/* Medio de pago */}
            <div>
              <label
                htmlFor="income-payment-method"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Medio de pago <span className="text-[#176B4D]">*</span>
              </label>
              <div className="mt-2 relative">
                <Landmark
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="income-payment-method"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-[#176B4D]/20 cursor-pointer"
                >
                  {PAYMENT_METHOD_LIST.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Observaciones (opcional) */}
            <div>
              <label
                htmlFor="income-notes"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Observaciones{' '}
                <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <textarea
                id="income-notes"
                rows={3}
                maxLength={240}
                placeholder="Notas adicionales sobre este ingreso..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-2 w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-[#176B4D]/20 resize-y"
              />
            </div>

            {/* Botones */}
            <div className="pt-4 border-t border-slate-100 dark:border-emerald-950/60 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3">
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4D]"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Guardar ingreso</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </motion.div>
  );
}
