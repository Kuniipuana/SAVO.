import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Bus,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  ImagePlus,
  Landmark,
  Layers,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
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
  PAYMENT_METHOD_LIST,
  PaymentMethod,
} from '../data/budgetData';
import {
  CommercialEstablishment,
  ESTABLISHMENT_CAT_TO_EXPENSE,
  getStoredCustomEstablishments,
  INITIAL_ESTABLISHMENTS,
  saveCustomEstablishmentToLocal,
} from '../data/establishmentsData';

interface RegisterExpenseScreenProps {
  dataset: MonthDataset;
  availableBalance: number;
  initialRecord?: ExpenseRecord | null;
  initialEstablishment?: string;
  existingRecords?: ExpenseRecord[];
  backLabel?: string;
  onOpenEstablishmentsDirectory?: () => void;
  onBack: () => void;
  onSaveExpense: (data: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    day: number;
    establishment: string;
    time: string;
    paymentMethod: PaymentMethod | string;
    notes: string;
    receiptBase64?: string;
  }) => void;
  onDeleteExpense?: (record: ExpenseRecord) => void;
}

const QUICK_AMOUNTS = [15000, 25000, 50000, 100000];

const POPULAR_QUICK_ESTABLISHMENTS: {
  name: string;
  cat: ExpenseCategory;
  flag: string;
}[] = [
  { name: 'Tiendas D1', cat: ExpenseCategory.Alimentacion, flag: '🇨🇴' },
  { name: 'Éxito', cat: ExpenseCategory.Alimentacion, flag: '🇨🇴' },
  { name: 'Tiendas Ara', cat: ExpenseCategory.Alimentacion, flag: '🇨🇴' },
  { name: 'Farmatodo', cat: ExpenseCategory.Salud, flag: '🇨🇴' },
  { name: 'Crepes & Waffles', cat: ExpenseCategory.Alimentacion, flag: '🇨🇴' },
  { name: 'TransMilenio / SITP', cat: ExpenseCategory.Transporte, flag: '🇨🇴' },
  { name: 'Rappi', cat: ExpenseCategory.Alimentacion, flag: '🇨🇴' },
  { name: 'Estaciones Terpel', cat: ExpenseCategory.Transporte, flag: '🇨🇴' },
  { name: 'Amazon', cat: ExpenseCategory.RopaCompras, flag: '🌎' },
];

const DESCRIPTION_SUGGESTIONS: Record<ExpenseCategory, string[]> = {
  [ExpenseCategory.Alimentacion]: ['Almuerzo', 'Mercado mensual', 'Café y panadería'],
  [ExpenseCategory.Transporte]: ['Recarga tarjeta', 'Taxi urbano', 'Pasajes'],
  [ExpenseCategory.ServiciosPublicos]: ['Energía eléctrica', 'Internet hogar', 'Acueducto'],
  [ExpenseCategory.Salud]: ['Medicamentos', 'Consulta médica', 'Vitaminas'],
  [ExpenseCategory.Entretenimiento]: ['Cine', 'Salida con amigos', 'Libro'],
  [ExpenseCategory.RopaCompras]: ['Camiseta', 'Cuidado personal', 'Calzado'],
  [ExpenseCategory.Educacion]: ['Libros', 'Curso online', 'Material escolar'],
  [ExpenseCategory.Vivienda]: ['Mantenimiento', 'Artículos de aseo', 'Decoración'],
  [ExpenseCategory.Otros]: ['Imprevistos', 'Donación', 'Varios'],
};

function CategoryIcon({ category }: { category: ExpenseCategory }) {
  const cls = 'w-4 h-4 shrink-0';
  switch (category) {
    case ExpenseCategory.Alimentacion:
      return <Utensils className={cls} aria-hidden="true" />;
    case ExpenseCategory.Transporte:
      return <Bus className={cls} aria-hidden="true" />;
    case ExpenseCategory.ServiciosPublicos:
      return <Layers className={cls} aria-hidden="true" />;
    case ExpenseCategory.Salud:
      return <FileText className={cls} aria-hidden="true" />;
    case ExpenseCategory.Entretenimiento:
      return <Ticket className={cls} aria-hidden="true" />;
    case ExpenseCategory.RopaCompras:
    case ExpenseCategory.Vivienda:
    case ExpenseCategory.Educacion:
    case ExpenseCategory.Otros:
      return <ShoppingBag className={cls} aria-hidden="true" />;
  }
}

export function RegisterExpenseScreen({
  dataset,
  availableBalance,
  initialRecord = null,
  initialEstablishment = '',
  existingRecords = [],
  backLabel = 'Volver al dashboard',
  onOpenEstablishmentsDirectory,
  onBack,
  onSaveExpense,
  onDeleteExpense,
}: RegisterExpenseScreenProps) {
  const isEditing = Boolean(initialRecord);
  const initialCategory =
    initialRecord &&
    CATEGORY_LIST.includes(initialRecord.category as ExpenseCategory)
      ? (initialRecord.category as ExpenseCategory)
      : ExpenseCategory.Alimentacion;

  const [amountRaw, setAmountRaw] = useState(
    initialRecord ? String(Math.round(initialRecord.amount)) : ''
  );
  const [establishment, setEstablishment] = useState(
    initialRecord?.establishment || initialEstablishment || ''
  );
  const [category, setCategory] = useState<ExpenseCategory>(initialCategory);
  const [description, setDescription] = useState(
    initialRecord ? initialRecord.description : ''
  );
  const [day, setDay] = useState<number>(
    initialRecord
      ? Math.min(dataset.daysInMonth, Math.max(1, initialRecord.day))
      : dataset.daysInMonth
  );
  const [time, setTime] = useState(
    initialRecord?.time || new Date().toTimeString().slice(0, 5)
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | string>(
    initialRecord?.paymentMethod || PaymentMethod.TarjetaDebito
  );
  const [notes, setNotes] = useState(initialRecord?.notes || '');
  const [receiptBase64, setReceiptBase64] = useState<string | undefined>(
    initialRecord?.receiptBase64
  );

  // Establishments directory & auto-matching
  const [customEstablishments, setCustomEstablishments] = useState<CommercialEstablishment[]>(() =>
    getStoredCustomEstablishments()
  );
  const [isEstablishmentDropdownOpen, setIsEstablishmentDropdownOpen] = useState(false);
  const [suggestedNotice, setSuggestedNotice] = useState<{
    category: ExpenseCategory;
    establishmentName: string;
  } | null>(null);
  const [customSavedToast, setCustomSavedToast] = useState<string | null>(null);
  const establishmentWrapperRef = useRef<HTMLDivElement>(null);

  // Full merged directory (built-in + user custom)
  const fullDirectory = useMemo<CommercialEstablishment[]>(() => {
    return [...customEstablishments, ...INITIAL_ESTABLISHMENTS];
  }, [customEstablishments]);

  // Handle outside click for establishment dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        establishmentWrapperRef.current &&
        !establishmentWrapperRef.current.contains(event.target as Node)
      ) {
        setIsEstablishmentDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // On mount or when initialEstablishment changes, auto-match category if not editing
  useEffect(() => {
    if (!initialRecord && initialEstablishment) {
      const match = fullDirectory.find(
        (e) => e.name.toLowerCase() === initialEstablishment.trim().toLowerCase()
      );
      if (match) {
        const matchedCategory =
          match.suggestedExpenseCategory ||
          ESTABLISHMENT_CAT_TO_EXPENSE[match.category] ||
          ExpenseCategory.Alimentacion;
        setCategory(matchedCategory);
        setSuggestedNotice({
          category: matchedCategory,
          establishmentName: match.name,
        });
      }
    }
  }, [initialEstablishment, initialRecord, fullDirectory]);

  // Matching establishments for autocomplete dropdown
  const matchingEstablishments = useMemo(() => {
    const query = establishment.trim().toLowerCase();
    if (!query) {
      // Top Colombian establishments when field is focused with no query
      return fullDirectory.filter((e) => e.isColombian).slice(0, 7);
    }
    return fullDirectory
      .filter((item) => {
        const nameMatch = item.name.toLowerCase().includes(query);
        const catMatch = item.category.toLowerCase().includes(query);
        const tagMatch = item.tags?.some((t) => t.toLowerCase().includes(query));
        const cityMatch = item.city?.toLowerCase().includes(query);
        return nameMatch || catMatch || tagMatch || cityMatch;
      })
      .sort((a, b) => {
        const aPrefix = a.name.toLowerCase().startsWith(query);
        const bPrefix = b.name.toLowerCase().startsWith(query);
        if (aPrefix && !bPrefix) return -1;
        if (!aPrefix && bPrefix) return 1;
        if (a.isColombian && !b.isColombian) return -1;
        if (!a.isColombian && b.isColombian) return 1;
        return 0;
      })
      .slice(0, 7);
  }, [fullDirectory, establishment]);

  function handleSelectEstablishment(estabName: string, explicitCategory?: ExpenseCategory) {
    setEstablishment(estabName);
    setIsEstablishmentDropdownOpen(false);
    if (errors.establishment) {
      setErrors((prev) => ({ ...prev, establishment: undefined }));
    }

    if (explicitCategory) {
      setCategory(explicitCategory);
      setSuggestedNotice({ category: explicitCategory, establishmentName: estabName });
      return;
    }

    const match = fullDirectory.find(
      (e) => e.name.toLowerCase() === estabName.trim().toLowerCase()
    );
    if (match) {
      const matchedCategory =
        match.suggestedExpenseCategory ||
        ESTABLISHMENT_CAT_TO_EXPENSE[match.category] ||
        ExpenseCategory.Alimentacion;
      setCategory(matchedCategory);
      setSuggestedNotice({ category: matchedCategory, establishmentName: match.name });
    }
  }

  function handleQuickSaveCustom(nameToSave: string) {
    const trimmed = nameToSave.trim();
    if (!trimmed) return;
    const newEstab: CommercialEstablishment = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      category: 'Tiendas de barrio y minimercados',
      suggestedExpenseCategory: category,
      country: 'Colombia',
      type: 'independent',
      isColombian: true,
      isCustom: true,
    };
    saveCustomEstablishmentToLocal(newEstab);
    setCustomEstablishments(getStoredCustomEstablishments());
    setEstablishment(trimmed);
    setIsEstablishmentDropdownOpen(false);
    setCustomSavedToast(`"${trimmed}" guardado en tu directorio`);
    setTimeout(() => setCustomSavedToast(null), 3500);
  }

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    establishment?: string;
    day?: string;
  }>({});

  const parsedAmount = Number(amountRaw.replace(/[^\d]/g, ''));
  const hasValidPreview = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const baseBalance = initialRecord
    ? availableBalance + initialRecord.amount
    : availableBalance;
  const projectedBalance = hasValidPreview
    ? baseBalance - parsedAmount
    : baseBalance;

  function handleAmountChange(value: string) {
    const digitsOnly = value.replace(/[^\d]/g, '').slice(0, 9);
    setAmountRaw(digitsOnly);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('La imagen del recibo supera los 5 MB. Elige una más liviana.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      setReceiptBase64(res);
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const nextErrors: {
      amount?: string;
      description?: string;
      establishment?: string;
      day?: string;
    } = {};

    if (!amountRaw || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Ingresa un monto válido mayor a $0 COP.';
    } else if (parsedAmount > 500000000) {
      nextErrors.amount = 'El monto supera el límite permitido para un registro.';
    }

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      nextErrors.description = 'Escribe una descripción del gasto.';
    }

    const trimmedEstab = establishment.trim();
    if (!trimmedEstab) {
      nextErrors.establishment = 'Ingresa el nombre del establecimiento.';
    }

    if (day < 1 || day > dataset.daysInMonth) {
      nextErrors.day = `Selecciona un día válido entre 1 y ${dataset.daysInMonth}.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    // Check accidental duplicate if not editing
    if (!isEditing) {
      const isDuplicate = existingRecords.some(
        (r) =>
          r.type === 'expense' &&
          r.day === day &&
          r.amount === parsedAmount &&
          (r.establishment || '').toLowerCase() === trimmedEstab.toLowerCase() &&
          r.category === category
      );
      if (isDuplicate && !duplicateWarning) {
        setDuplicateWarning(
          'Ya existe un gasto idéntico registrado este mismo día en este establecimiento con el mismo monto. Haz clic de nuevo en "Guardar gasto" si estás seguro de que no es un duplicado.'
        );
        return;
      }
    }

    onSaveExpense({
      amount: parsedAmount,
      category,
      description: trimmedDesc,
      day,
      establishment: trimmedEstab,
      time,
      paymentMethod,
      notes: notes.trim(),
      receiptBase64,
    });
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 -ml-3 rounded-xl text-sm font-medium text-[#69756E] dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <span className="text-xs font-medium text-[#69756E] dark:text-slate-400">
          {dataset.label}
        </span>
      </div>

      <section
        aria-labelledby="registrar-gasto-heading"
        className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)] dark:shadow-none"
      >
        <div className="pb-5 border-b border-slate-100 dark:border-emerald-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id="registrar-gasto-heading"
              className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight"
            >
              {isEditing ? 'Editar gasto' : 'Registrar nuevo gasto'}
            </h2>
            <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
              {isEditing
                ? 'Modifica la información del gasto registrado'
                : 'Completa los detalles de tu compra para actualizar tu saldo'}
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <span className="block text-[11px] font-medium text-[#69756E] dark:text-slate-400">
              Saldo tras el gasto
            </span>
            <span
              className={`tabular-nums text-sm font-bold ${
                projectedBalance < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[#176B4D] dark:text-emerald-400'
              }`}
            >
              {formatCOP(projectedBalance)}
            </span>
          </div>
        </div>

        {duplicateWarning && (
          <div
            role="alert"
            className="mt-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold">Posible duplicado detectado</p>
              <p className="mt-1">{duplicateWarning}</p>
            </div>
            <button
              type="button"
              onClick={() => setDuplicateWarning(null)}
              className="text-amber-700 dark:text-amber-300 hover:text-amber-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Establecimiento */}
            <div ref={establishmentWrapperRef} className="relative">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="expense-establishment"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  Establecimiento <span className="text-[#176B4D]">*</span>
                </label>
                {onOpenEstablishmentsDirectory && (
                  <button
                    type="button"
                    onClick={onOpenEstablishmentsDirectory}
                    className="text-xs font-semibold text-[#176B4D] dark:text-[#A8E6C3] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Directorio comercial</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="expense-establishment"
                  type="text"
                  maxLength={80}
                  autoComplete="off"
                  value={establishment}
                  onFocus={() => setIsEstablishmentDropdownOpen(true)}
                  onChange={(e) => {
                    setEstablishment(e.target.value);
                    setIsEstablishmentDropdownOpen(true);
                    if (errors.establishment) {
                      setErrors((prev) => ({ ...prev, establishment: undefined }));
                    }
                  }}
                  placeholder="Ej. Supermercado Éxito, D1, Farmatodo, OXXO..."
                  className="w-full pl-10 pr-16 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                />

                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {establishment && (
                    <button
                      type="button"
                      onClick={() => {
                        setEstablishment('');
                        setSuggestedNotice(null);
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      title="Borrar texto"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsEstablishmentDropdownOpen((prev) => !prev)}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title="Ver sugerencias"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-150 ${
                        isEstablishmentDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {/* Autocomplete Dropdown */}
                {isEstablishmentDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-[#182620] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl shadow-xl z-40 max-h-64 overflow-y-auto p-1.5">
                    <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#69756E] dark:text-[#A8E6C3] flex items-center justify-between border-b border-[#E8EBE9]/60 dark:border-[#263D33]/60 mb-1">
                      <span>Directorio inteligente</span>
                      <span className="text-[10px] font-normal lowercase text-slate-400">
                        {matchingEstablishments.length} coincidencias
                      </span>
                    </div>

                    {matchingEstablishments.length > 0 ? (
                      <div className="space-y-0.5">
                        {matchingEstablishments.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              handleSelectEstablishment(
                                item.name,
                                item.suggestedExpenseCategory
                              )
                            }
                            className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-[#E5F5EC] dark:hover:bg-[#111C18] flex items-center justify-between gap-2 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm shrink-0">
                                {item.isColombian ? '🇨🇴' : '🌎'}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-[#064E38] dark:group-hover:text-[#A8E6C3]">
                                  {item.name}
                                </p>
                                <p className="text-[10px] text-[#69756E] dark:text-slate-400 truncate">
                                  {item.category} {item.city ? `· ${item.city}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#F5F6F5] dark:bg-[#13201B] text-[#176B4D] dark:text-[#A8E6C3] shrink-0 border border-[#E8EBE9]/60 dark:border-[#263D33]">
                              {CATEGORY_SHORT_LABELS[item.suggestedExpenseCategory]}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="py-2 px-3 text-center text-xs text-[#69756E] dark:text-slate-400">
                        No se encontró ningún comercio con ese nombre
                      </div>
                    )}

                    {establishment.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleQuickSaveCustom(establishment)}
                        className="w-full text-left px-3 py-2 mt-1 rounded-xl text-xs font-semibold text-[#176B4D] dark:text-[#A8E6C3] hover:bg-[#E5F5EC] dark:hover:bg-[#111C18] flex items-center gap-2 border-t border-[#E8EBE9]/60 dark:border-[#263D33]/60 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Guardar <strong>"{establishment.trim()}"</strong> como negocio nuevo
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Notice when category is auto-assigned */}
              {suggestedNotice && (
                <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#E5F5EC] dark:bg-[#182620] border border-[#A8E6C3]/60 dark:border-[#263D33] text-xs text-[#064E38] dark:text-[#A8E6C3]">
                  <span className="flex items-center gap-1.5 truncate">
                    <Sparkles className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#A8E6C3] shrink-0" />
                    <span className="truncate">
                      Categoría <strong>{CATEGORY_SHORT_LABELS[suggestedNotice.category]}</strong> asignada automáticamente por <strong>{suggestedNotice.establishmentName}</strong>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSuggestedNotice(null)}
                    className="text-[#69756E] dark:text-[#A8E6C3] hover:text-[#17231D] cursor-pointer shrink-0 ml-1"
                    title="Cerrar aviso"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Toast for custom business saved */}
              {customSavedToast && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#176B4D] dark:text-[#A8E6C3]">
                  <Check className="w-3.5 h-3.5 text-[#176B4D] shrink-0" />
                  <span>{customSavedToast}</span>
                </div>
              )}

              {/* Quick suggestions chips */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#69756E] dark:text-slate-400 mr-0.5">
                  Frecuentes:
                </span>
                {POPULAR_QUICK_ESTABLISHMENTS.map((item) => {
                  const isCurrent = establishment.toLowerCase() === item.name.toLowerCase();
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => handleSelectEstablishment(item.name, item.cat)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                        isCurrent
                          ? 'bg-[#176B4D] text-white shadow-xs'
                          : 'bg-[#F5F6F5] dark:bg-[#182620] border border-[#E8EBE9]/70 dark:border-[#263D33] text-[#17231D] dark:text-slate-300 hover:bg-[#E5F5EC] hover:text-[#064E38]'
                      }`}
                    >
                      <span>{item.flag}</span>
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>

              {errors.establishment && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.establishment}
                </p>
              )}
            </div>

            {/* Valor del gasto */}
            <div>
              <label
                htmlFor="expense-amount"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Valor del gasto (COP) <span className="text-[#176B4D]">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-sm font-bold text-slate-400">$</span>
                <input
                  id="expense-amount"
                  type="text"
                  inputMode="numeric"
                  value={
                    amountRaw
                      ? Number(amountRaw)
                          .toString()
                          .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                      : ''
                  }
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="0"
                  className="w-full pl-8 pr-16 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm font-bold tabular-nums text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                />
                <span className="absolute right-3.5 text-xs font-bold text-slate-400">COP</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAmountChange(String(preset))}
                    className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-emerald-950/60 text-[#69756E] dark:text-slate-300 hover:bg-emerald-50 hover:text-[#176B4D] cursor-pointer"
                  >
                    {formatCOP(preset)}
                  </button>
                ))}
              </div>
              {errors.amount && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.amount}
                </p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Categoría <span className="text-[#176B4D]">*</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORY_LIST.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#176B4D] bg-emerald-50 dark:bg-emerald-950/80 text-[#176B4D] dark:text-emerald-300 font-semibold'
                        : 'border-[#E8EBE9] dark:border-emerald-950/60 bg-white dark:bg-[#13201B] text-slate-700 dark:text-slate-300 hover:border-[#E8EBE9]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#176B4D] text-white'
                          : 'bg-slate-100 dark:bg-emerald-950/70 text-[#69756E] dark:text-emerald-400'
                      }`}
                    >
                      <CategoryIcon category={cat} />
                    </span>
                    <span className="truncate">{CATEGORY_SHORT_LABELS[cat]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label
                htmlFor="expense-description"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Descripción (¿Qué se compró?) <span className="text-[#176B4D]">*</span>
              </label>
              <input
                id="expense-description"
                type="text"
                maxLength={100}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="Ej. Almuerzo ejecutivo, mercado semanal, medicamentos..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {DESCRIPTION_SUGGESTIONS[category]?.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => setDescription(sug)}
                    className="px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-emerald-950/60 text-[#69756E] dark:text-slate-300 hover:bg-emerald-50 hover:text-[#176B4D] cursor-pointer"
                  >
                    {sug}
                  </button>
                ))}
              </div>
              {errors.description && (
                <p role="alert" className="mt-1 text-xs text-rose-600">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="expense-day"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Fecha de compra
              </label>
              <select
                id="expense-day"
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm font-medium tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D] cursor-pointer"
              >
                {Array.from(
                  { length: dataset.daysInMonth },
                  (_, idx) => dataset.daysInMonth - idx
                ).map((d) => (
                  <option key={d} value={d}>
                    {d} de {dataset.id === 'nov-2026' ? 'noviembre' : 'octubre'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="expense-time"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Hora <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="expense-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-payment-method"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Método de pago
              </label>
              <div className="relative">
                <Landmark className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="expense-payment-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D] cursor-pointer"
                >
                  {PAYMENT_METHOD_LIST.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="expense-notes"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
            >
              Notas adicionales <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              maxLength={250}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Comentarios adicionales sobre el pago..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] resize-y"
            />
          </div>

          {/* Adjuntar recibo */}
          <div>
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
              Fotografía de recibo o factura <span className="font-normal text-slate-400">(opcional)</span>
            </span>
            <div className="flex items-center gap-3">
              <label className="px-4 py-2.5 rounded-xl border border-dashed border-[#E8EBE9] dark:border-emerald-800 bg-slate-50 dark:bg-[#0D1613] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center gap-2 cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-[#176B4D]" />
                <span>{receiptBase64 ? 'Cambiar imagen' : 'Adjuntar foto de factura'}</span>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>

              {receiptBase64 && (
                <div className="flex items-center gap-2">
                  <img src={receiptBase64} alt="Recibo" className="w-10 h-10 rounded-lg object-cover border" />
                  <button
                    type="button"
                    onClick={() => setReceiptBase64(undefined)}
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Quitar foto
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-emerald-950/60 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {isEditing && initialRecord && onDeleteExpense ? (
              confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-rose-600">¿Eliminar este gasto?</span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(initialRecord)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Sí, eliminar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-sm font-semibold text-rose-700 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar gasto</span>
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3">
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <Check className="w-4 h-4" />
                <span>{isEditing ? 'Guardar cambios' : 'Guardar gasto'}</span>
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
