export enum ExpenseCategory {
  Alimentacion = 'Alimentación',
  Transporte = 'Transporte',
  ServiciosPublicos = 'Servicios públicos',
  Salud = 'Salud',
  Entretenimiento = 'Entretenimiento y ocio',
  RopaCompras = 'Ropa y compras personales',
  Educacion = 'Educación',
  Vivienda = 'Vivienda',
  Otros = 'Otros',
}

export enum IncomeCategory {
  Salario = 'Salario',
  TrabajoIndependiente = 'Trabajo independiente',
  Negocio = 'Negocio',
  Inversiones = 'Inversiones',
  Regalo = 'Regalo',
  Bonificacion = 'Bonificación',
  Reembolso = 'Reembolso',
  Otro = 'Otro',
}

export enum PaymentMethod {
  Efectivo = 'Efectivo',
  TarjetaDebito = 'Tarjeta débito',
  TarjetaCredito = 'Tarjeta crédito',
  Transferencia = 'Transferencia',
  BilleteraDigital = 'Billetera digital',
  Otro = 'Otro',
}

export type MovementType = 'expense' | 'income';

export interface ExpenseRecord {
  id: string;
  type: MovementType;
  day: number;
  dateLabel: string;
  fullDateLabel: string;
  category: ExpenseCategory | IncomeCategory;
  description: string;
  shortDescription: string;
  amount: number;
  paymentMethod?: PaymentMethod | string;
  notes?: string;
  dateISO?: string;
  establishment?: string;
  time?: string;
  receiptBase64?: string;
}

export interface DailyExpenseSummary {
  day: number;
  dateLabel: string;
  fullDateLabel: string;
  totalAmount: number;
  records: ExpenseRecord[];
}

export interface MonthDataset {
  id: 'nov-2026' | 'oct-2026';
  label: string;
  shortMonth: string;
  summaryCutoffLabel: string;
  daysInMonth: number;
  monthlyBudget: number;
  records: ExpenseRecord[];
}

export const CATEGORY_LIST: ExpenseCategory[] = [
  ExpenseCategory.Alimentacion,
  ExpenseCategory.Transporte,
  ExpenseCategory.ServiciosPublicos,
  ExpenseCategory.Salud,
  ExpenseCategory.Entretenimiento,
  ExpenseCategory.RopaCompras,
  ExpenseCategory.Educacion,
  ExpenseCategory.Vivienda,
  ExpenseCategory.Otros,
];

export const INCOME_CATEGORY_LIST: IncomeCategory[] = [
  IncomeCategory.Salario,
  IncomeCategory.TrabajoIndependiente,
  IncomeCategory.Negocio,
  IncomeCategory.Inversiones,
  IncomeCategory.Regalo,
  IncomeCategory.Bonificacion,
  IncomeCategory.Reembolso,
  IncomeCategory.Otro,
];

export const PAYMENT_METHOD_LIST: PaymentMethod[] = [
  PaymentMethod.Efectivo,
  PaymentMethod.TarjetaDebito,
  PaymentMethod.TarjetaCredito,
  PaymentMethod.Transferencia,
  PaymentMethod.BilleteraDigital,
  PaymentMethod.Otro,
];

const WEEKDAYS = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];

function getFullDateLabel(
  day: number,
  monthName: string,
  firstDayWeekdayIndex: number
): string {
  const weekday = WEEKDAYS[(firstDayWeekdayIndex + day - 1) % 7];
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized}, ${day} de ${monthName}`;
}

interface RawExpense {
  day: number;
  category: ExpenseCategory;
  description: string;
  shortDescription?: string;
  amount: number;
}

const RAW_NOV_2026: RawExpense[] = [
  { day: 1, category: ExpenseCategory.Alimentacion, description: 'Panadería y víveres de desayuno', amount: 42000 },
  { day: 2, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', amount: 12000 },
  { day: 2, category: ExpenseCategory.Alimentacion, description: 'Almuerzo del día', amount: 22000 },
  { day: 3, category: ExpenseCategory.ServiciosPublicos, description: 'Factura de energía eléctrica', amount: 128000 },
  { day: 4, category: ExpenseCategory.Alimentacion, description: 'Desayuno y café', amount: 19500 },
  { day: 4, category: ExpenseCategory.Transporte, description: 'Pasajes urbanos', amount: 9000 },
  { day: 5, category: ExpenseCategory.Alimentacion, description: 'Almuerzo y fruta', amount: 25000 },
  { day: 6, category: ExpenseCategory.Entretenimiento, description: 'Salida a cine y crispetas', amount: 44000 },
  { day: 7, category: ExpenseCategory.Alimentacion, description: 'Mercado quincenal del hogar', amount: 98000 },
  { day: 8, category: ExpenseCategory.Transporte, description: 'Carrera de taxi urbano', amount: 18000 },
  { day: 9, category: ExpenseCategory.Alimentacion, description: 'Almuerzo casero', amount: 21000 },
  { day: 9, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', amount: 12000 },
  { day: 10, category: ExpenseCategory.ServiciosPublicos, description: 'Servicio de internet hogar', amount: 86000 },
  { day: 11, category: ExpenseCategory.Alimentacion, description: 'Almuerzo y bebida natural', amount: 23500 },
  { day: 12, category: ExpenseCategory.RopaCompras, description: 'Artículos de cuidado personal', amount: 62000 },
  { day: 13, category: ExpenseCategory.Alimentacion, description: 'Cena ligera', amount: 26000 },
  { day: 13, category: ExpenseCategory.Transporte, description: 'Pasajes del día', amount: 14000 },
  { day: 14, category: ExpenseCategory.Entretenimiento, description: 'Cafetería y libro de bolsillo', amount: 28000 },
  { day: 16, category: ExpenseCategory.Alimentacion, description: 'Almuerzo ejecutivo', amount: 20000 },
  { day: 16, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', amount: 12000 },
  { day: 17, category: ExpenseCategory.ServiciosPublicos, description: 'Acueducto y alcantarillado', amount: 64000 },
  { day: 18, category: ExpenseCategory.Alimentacion, description: 'Compra de tienda y pan', amount: 24500 },
  { day: 19, category: ExpenseCategory.Transporte, description: 'Movilidad urbana', amount: 15000 },
  { day: 20, category: ExpenseCategory.Alimentacion, description: 'Almuerzo compartido', amount: 24000 },
  { day: 20, category: ExpenseCategory.Entretenimiento, description: 'Heladería y bolos', amount: 32000 },
  { day: 21, category: ExpenseCategory.Alimentacion, description: 'Mercado semanal', amount: 88000 },
  { day: 23, category: ExpenseCategory.Alimentacion, description: 'Almuerzo corriente', amount: 22000 },
  { day: 23, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', amount: 12000 },
  { day: 24, category: ExpenseCategory.ServiciosPublicos, description: 'Gas natural domiciliario', amount: 38500 },
  { day: 25, category: ExpenseCategory.Alimentacion, description: 'Desayuno y almuerzo', amount: 21500 },
  { day: 25, category: ExpenseCategory.Transporte, description: 'Pasajes urbanos', amount: 9000 },
  { day: 26, category: ExpenseCategory.Alimentacion, description: 'Cena y frutas frescas', amount: 26000 },
  { day: 27, category: ExpenseCategory.RopaCompras, description: 'Camiseta básica de algodón', shortDescription: 'Camiseta', amount: 75000 },
  { day: 28, category: ExpenseCategory.Alimentacion, description: 'Mercado de frutas y verduras', shortDescription: 'Mercado', amount: 94500 },
  { day: 29, category: ExpenseCategory.Entretenimiento, description: 'Entradas de cine y restaurante', shortDescription: 'Entrada al cine', amount: 68000 },
  { day: 30, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', shortDescription: 'Recarga tarjeta', amount: 15000 },
  { day: 30, category: ExpenseCategory.Alimentacion, description: 'Almuerzo ejecutivo', shortDescription: 'Almuerzo ejecutivo', amount: 24000 },
];

const RAW_OCT_2026: RawExpense[] = [
  { day: 1, category: ExpenseCategory.Alimentacion, description: 'Desayuno y frutas', amount: 28000 },
  { day: 2, category: ExpenseCategory.ServiciosPublicos, description: 'Factura de energía eléctrica', amount: 118000 },
  { day: 3, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', amount: 15000 },
  { day: 4, category: ExpenseCategory.Alimentacion, description: 'Mercado quincenal', amount: 112000 },
  { day: 6, category: ExpenseCategory.Alimentacion, description: 'Almuerzo corriente', amount: 21000 },
  { day: 7, category: ExpenseCategory.Transporte, description: 'Pasajes urbanos', amount: 12000 },
  { day: 9, category: ExpenseCategory.ServiciosPublicos, description: 'Internet hogar', amount: 86000 },
  { day: 10, category: ExpenseCategory.Entretenimiento, description: 'Cena con amigos', amount: 64000 },
  { day: 12, category: ExpenseCategory.Alimentacion, description: 'Almuerzo y café', amount: 24000 },
  { day: 14, category: ExpenseCategory.RopaCompras, description: 'Pantalón casual', amount: 115000 },
  { day: 16, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', amount: 15000 },
  { day: 17, category: ExpenseCategory.ServiciosPublicos, description: 'Acueducto y alcantarillado', amount: 62000 },
  { day: 18, category: ExpenseCategory.Alimentacion, description: 'Mercado semanal', amount: 96000 },
  { day: 20, category: ExpenseCategory.Alimentacion, description: 'Almuerzo ejecutivo', amount: 23000 },
  { day: 22, category: ExpenseCategory.Transporte, description: 'Carrera de taxi', amount: 22000 },
  { day: 24, category: ExpenseCategory.ServiciosPublicos, description: 'Gas natural domiciliario', amount: 36000 },
  { day: 25, category: ExpenseCategory.Entretenimiento, description: 'Parque y cafetería', amount: 48000 },
  { day: 27, category: ExpenseCategory.Alimentacion, description: 'Mercado de víveres', shortDescription: 'Mercado semanal', amount: 84000 },
  { day: 28, category: ExpenseCategory.RopaCompras, description: 'Cuidado personal y hogar', shortDescription: 'Cuidado personal', amount: 52000 },
  { day: 29, category: ExpenseCategory.Transporte, description: 'Recarga tarjeta transporte', shortDescription: 'Recarga tarjeta', amount: 15000 },
  { day: 30, category: ExpenseCategory.Entretenimiento, description: 'Entradas de teatro', shortDescription: 'Teatro', amount: 58000 },
  { day: 31, category: ExpenseCategory.Alimentacion, description: 'Almuerzo familiar', shortDescription: 'Almuerzo familiar', amount: 45000 },
];

function hydrateRecords(
  raw: RawExpense[],
  prefix: string,
  shortMonth: string,
  fullMonthName: string,
  firstDayWeekdayIndex: number
): ExpenseRecord[] {
  return raw.map((item, idx) => ({
    id: `${prefix}-${idx + 1}`,
    type: 'expense',
    day: item.day,
    dateLabel: `${item.day} ${shortMonth}`,
    fullDateLabel: getFullDateLabel(item.day, fullMonthName, firstDayWeekdayIndex),
    category: item.category,
    description: item.description,
    shortDescription: item.shortDescription ?? item.description,
    amount: item.amount,
  }));
}

export const MONTH_DATASETS: MonthDataset[] = [
  {
    id: 'nov-2026',
    label: 'Noviembre 2026',
    shortMonth: 'nov',
    summaryCutoffLabel: '30 de noviembre',
    daysInMonth: 30,
    monthlyBudget: 2500000,
    // 1 de noviembre de 2026 es domingo (índice 0)
    records: hydrateRecords(RAW_NOV_2026, 'nov', 'nov', 'noviembre', 0),
  },
  {
    id: 'oct-2026',
    label: 'Octubre 2026',
    shortMonth: 'oct',
    summaryCutoffLabel: '31 de octubre',
    daysInMonth: 31,
    monthlyBudget: 2500000,
    // 1 de octubre de 2026 es jueves (índice 4)
    records: hydrateRecords(RAW_OCT_2026, 'oct', 'oct', 'octubre', 4),
  },
];

export const CATEGORY_SHORT_LABELS: Record<ExpenseCategory, string> = {
  [ExpenseCategory.Alimentacion]: 'Alimentación',
  [ExpenseCategory.Transporte]: 'Transporte',
  [ExpenseCategory.ServiciosPublicos]: 'Servicios públicos',
  [ExpenseCategory.Salud]: 'Salud',
  [ExpenseCategory.Entretenimiento]: 'Entretenimiento',
  [ExpenseCategory.RopaCompras]: 'Ropa y compras',
  [ExpenseCategory.Educacion]: 'Educación',
  [ExpenseCategory.Vivienda]: 'Vivienda',
  [ExpenseCategory.Otros]: 'Otros',
};

export function createExpenseRecordForMonth(
  dataset: MonthDataset,
  input: {
    day: number;
    category: ExpenseCategory;
    description: string;
    amount: number;
    establishment?: string;
    time?: string;
    paymentMethod?: PaymentMethod | string;
    notes?: string;
    receiptBase64?: string;
    dateISO?: string;
  }
): ExpenseRecord {
  const fullMonthName = dataset.id === 'nov-2026' ? 'noviembre' : 'octubre';
  const firstDayWeekdayIndex = dataset.id === 'nov-2026' ? 0 : 4;
  const trimmedDesc = input.description.trim();
  const shortDesc =
    trimmedDesc.length > 26 ? `${trimmedDesc.slice(0, 24).trimEnd()}…` : trimmedDesc;

  return {
    id: `${dataset.shortMonth}-custom-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    type: 'expense',
    day: input.day,
    dateLabel: `${input.day} ${dataset.shortMonth}`,
    fullDateLabel: getFullDateLabel(
      input.day,
      fullMonthName,
      firstDayWeekdayIndex
    ),
    category: input.category,
    description: trimmedDesc,
    shortDescription: shortDesc,
    amount: Math.round(input.amount),
    establishment: input.establishment?.trim() || undefined,
    time: input.time?.trim() || undefined,
    paymentMethod: input.paymentMethod || undefined,
    notes: input.notes?.trim() || undefined,
    receiptBase64: input.receiptBase64 || undefined,
    dateISO: input.dateISO || undefined,
  };
}

const SPANISH_MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const SPANISH_SHORT_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export const TODAY_ISO_DATE = '2026-11-30';

export function createIncomeRecordForMonth(
  dataset: MonthDataset,
  input: {
    amount: number;
    description: string;
    category: IncomeCategory;
    dateISO: string;
    paymentMethod: PaymentMethod;
    notes?: string;
  }
): ExpenseRecord {
  const [yearStr, monthStr, dayStr] = input.dateISO.split('-');
  const year = Number(yearStr) || 2026;
  const monthIdx = Math.max(0, Math.min(11, (Number(monthStr) || 11) - 1));
  const dayNum = Math.max(1, Math.min(31, Number(dayStr) || dataset.daysInMonth));
  const dateObj = new Date(year, monthIdx, dayNum);
  const weekday = WEEKDAYS[dateObj.getDay()];
  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const fullDateLabel = `${capitalizedWeekday}, ${dayNum} de ${SPANISH_MONTHS[monthIdx]}`;
  const isToday = input.dateISO === TODAY_ISO_DATE;
  const dateLabel = isToday ? 'Hoy' : `${dayNum} ${SPANISH_SHORT_MONTHS[monthIdx]}`;

  const trimmedDesc = input.description.trim();
  const shortDesc =
    trimmedDesc.length > 26 ? `${trimmedDesc.slice(0, 24).trimEnd()}…` : trimmedDesc;
  const trimmedNotes = input.notes?.trim();

  return {
    id: `${dataset.shortMonth}-ing-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    type: 'income',
    day: Math.min(dayNum, dataset.daysInMonth),
    dateLabel,
    fullDateLabel,
    category: input.category,
    description: trimmedDesc,
    shortDescription: shortDesc,
    amount: Math.round(input.amount),
    paymentMethod: input.paymentMethod,
    notes: trimmedNotes ? trimmedNotes : undefined,
    dateISO: input.dateISO,
  };
}

export function buildDailySeries(
  dataset: MonthDataset,
  records: ExpenseRecord[],
  categoryFilter: ExpenseCategory | 'Todas'
): DailyExpenseSummary[] {
  const days: DailyExpenseSummary[] = [];

  for (let day = 1; day <= dataset.daysInMonth; day++) {
    const dayRecords = records.filter(
      (rec) =>
        rec.type === 'expense' &&
        rec.day === day &&
        (categoryFilter === 'Todas' || rec.category === categoryFilter)
    );
    const totalAmount = dayRecords.reduce((sum, rec) => sum + rec.amount, 0);

    days.push({
      day,
      dateLabel: `${day} ${dataset.shortMonth}`,
      fullDateLabel: getFullDateLabel(
        day,
        dataset.id === 'nov-2026' ? 'noviembre' : 'octubre',
        dataset.id === 'nov-2026' ? 0 : 4
      ),
      totalAmount,
      records: dayRecords,
    });
  }

  return days;
}

export function formatCOP(amount: number): string {
  const isNegative = amount < 0;
  const rounded = Math.abs(Math.round(amount));
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}$${formatted} COP`;
}

export function formatShortCOP(amount: number): string {
  if (amount === 0) return '$0';
  const isNegative = amount < 0;
  const rounded = Math.abs(Math.round(amount));
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}$${formatted}`;
}

export function formatPercentEs(value: number): string {
  return `${value.toFixed(1).replace('.', ',')} %`;
}
