import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type GenerateContentResponse,
  type Part,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Prioritized cascade of valid, active Gemini models.
// On 429 (quota), 503 (high demand), or 404 (not found), the server advances automatically.
const CASCADE_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;

const VALID_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Servicios públicos',
  'Ropa y compras personales',
  'Entretenimiento y ocio',
] as const;

type ValidCategory = (typeof VALID_CATEGORIES)[number];

interface IncomingAttachment {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
  fileName?: string;
}

interface IncomingChatMessage {
  role: 'user' | 'assistant';
  text: string;
  attachment?: IncomingAttachment;
}

interface RecentExpenseSummary {
  id?: string;
  description: string;
  category: string;
  amount: number;
  dateLabel: string;
  day?: number;
  dateISO?: string;
}

interface BudgetContextPayload {
  userName: string;
  monthLabel: string;
  monthId: string;
  todayISO: string;
  daysInMonth: number;
  monthlyBudget: number;
  totalIncome: number;
  effectiveBudget: number;
  totalSpent: number;
  availableBalance: number;
  recentExpenses?: RecentExpenseSummary[];
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024; // 8 MB decoded per attachment

function normalizeMimeType(rawMime: unknown): string {
  if (typeof rawMime !== 'string') return '';
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'image/jpg') return 'image/jpeg';
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  return base;
}

function validateAttachment(
  raw: unknown
): { ok: true; value: IncomingAttachment } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'Formato de archivo adjunto inválido.' };
  }

  const candidate = raw as Partial<IncomingAttachment>;
  if (candidate.kind !== 'image' && candidate.kind !== 'audio') {
    return {
      ok: false,
      reason: 'Tipo de archivo no compatible. Solo se aceptan imágenes o audios.',
    };
  }

  const normalizedMime = normalizeMimeType(candidate.mimeType);
  const allowedSet =
    candidate.kind === 'image'
      ? ALLOWED_IMAGE_MIME_TYPES
      : ALLOWED_AUDIO_MIME_TYPES;

  if (!normalizedMime || !allowedSet.has(normalizedMime)) {
    return {
      ok: false,
      reason:
        candidate.kind === 'image'
          ? 'Formato de imagen no compatible. Usa JPG, PNG, WEBP o HEIC.'
          : 'Formato de audio no compatible. Usa MP3, WAV, OGG, M4A o WEBM.',
    };
  }

  if (typeof candidate.data !== 'string') {
    return { ok: false, reason: 'El contenido del archivo está vacío o dañado.' };
  }

  const cleanedData = candidate.data.replace(/\s+/g, '');
  if (!cleanedData || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanedData)) {
    return { ok: false, reason: 'La codificación del archivo adjunto es inválida.' };
  }

  const decodedBytes = Math.floor((cleanedData.length * 3) / 4);
  if (decodedBytes > MAX_ATTACHMENT_BYTES) {
    return {
      ok: false,
      reason: 'El archivo supera el límite permitido de 8 MB.',
    };
  }

  return {
    ok: true,
    value: {
      kind: candidate.kind,
      mimeType: normalizedMime,
      data: cleanedData,
      fileName:
        typeof candidate.fileName === 'string'
          ? candidate.fileName.trim().slice(0, 120)
          : undefined,
    },
  };
}

interface ExtractedFunctionCall {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

interface NormalizedExpenseArgs {
  amount: number;
  date: string;
  description: string;
  category: ValidCategory;
}

interface NormalizedUpdateExpenseArgs {
  expenseId: string;
  amount: number;
  date?: string;
  description: string;
  category: ValidCategory;
  previousAmount: number;
}

interface NormalizedDeleteExpenseArgs {
  expenseId: string;
  amount: number;
  description: string;
  category: string;
  dateLabel: string;
}

interface ParsedApiError {
  status: number;
  code: string;
  message: string;
  shouldFallback: boolean;
}

const registerExpenseDeclaration: FunctionDeclaration = {
  name: 'registerExpense',
  description:
    'Registra un nuevo gasto en el presupuesto mensual del usuario cuando indique que gastó o pagó dinero por algo.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: {
        type: Type.NUMBER,
        description:
          'Monto del gasto en pesos colombianos (COP), número positivo sin puntos ni símbolo $.',
      },
      date: {
        type: Type.STRING,
        description:
          'Fecha del gasto en formato estricto YYYY-MM-DD. Si el usuario dice "hoy", usa la fecha actual indicada en el contexto.',
      },
      description: {
        type: Type.STRING,
        description:
          'Descripción breve y clara de en qué se realizó el gasto (por ejemplo: "Comida", "Almuerzo", "Taxi").',
      },
      category: {
        type: Type.STRING,
        description:
          'Categoría del gasto. Debe coincidir exactamente con una de las opciones permitidas.',
        enum: [...VALID_CATEGORIES],
      },
    },
    required: ['amount', 'date', 'description', 'category'],
  },
};

const updateExpenseDeclaration: FunctionDeclaration = {
  name: 'updateExpense',
  description:
    'Edita o modifica un gasto ya registrado cuando el usuario pida cambiar su monto, descripción, categoría o fecha.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      expenseId: {
        type: Type.STRING,
        description:
          'ID exacto del gasto existente tomado de la lista de gastos registrados en el contexto.',
      },
      amount: {
        type: Type.NUMBER,
        description:
          'Nuevo monto en pesos colombianos (COP), número positivo (opcional si no cambia).',
      },
      date: {
        type: Type.STRING,
        description:
          'Nueva fecha del gasto en formato YYYY-MM-DD (opcional si no cambia).',
      },
      description: {
        type: Type.STRING,
        description:
          'Nueva descripción breve del gasto (opcional si no cambia).',
      },
      category: {
        type: Type.STRING,
        description:
          'Nueva categoría del gasto. Debe coincidir exactamente con una de las opciones permitidas (opcional si no cambia).',
        enum: [...VALID_CATEGORIES],
      },
    },
    required: ['expenseId'],
  },
};

const deleteExpenseDeclaration: FunctionDeclaration = {
  name: 'deleteExpense',
  description:
    'Elimina o borra un gasto existente cuando el usuario pida quitarlo o borrarlo de su presupuesto.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      expenseId: {
        type: Type.STRING,
        description:
          'ID exacto del gasto existente a eliminar, tomado de la lista de gastos registrados en el contexto.',
      },
    },
    required: ['expenseId'],
  },
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatCOPServer(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-$${absFormatted} COP` : `$${absFormatted} COP`;
}

function parseGeminiError(error: unknown): ParsedApiError {
  const err = error as {
    status?: number;
    code?: number | string;
    message?: string;
    error?: { code?: number; status?: string; message?: string };
  };

  const rawMessage =
    err?.error?.message ||
    err?.message ||
    'Error desconocido al consultar la API de Gemini.';

  const upperMsg = rawMessage.toUpperCase();
  const numericStatus =
    typeof err?.status === 'number'
      ? err.status
      : typeof err?.error?.code === 'number'
        ? err.error.code
        : typeof err?.code === 'number'
          ? err.code
          : 0;

  let status = numericStatus || 500;
  let code =
    typeof err?.error?.status === 'string'
      ? err.error.status
      : typeof err?.code === 'string'
        ? err.code
        : 'INTERNAL_ERROR';

  if (
    status === 429 ||
    upperMsg.includes('429') ||
    upperMsg.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('QUOTA')
  ) {
    status = 429;
    code = 'RESOURCE_EXHAUSTED';
  } else if (
    status === 503 ||
    upperMsg.includes('503') ||
    upperMsg.includes('UNAVAILABLE') ||
    upperMsg.includes('HIGH DEMAND') ||
    upperMsg.includes('OVERLOADED')
  ) {
    status = 503;
    code = 'UNAVAILABLE';
  } else if (
    status === 404 ||
    upperMsg.includes('404') ||
    upperMsg.includes('NOT_FOUND') ||
    upperMsg.includes('NOT FOUND')
  ) {
    status = 404;
    code = 'NOT_FOUND';
  } else if (status === 403 || upperMsg.includes('PERMISSION_DENIED')) {
    status = 403;
    code = 'PERMISSION_DENIED';
  } else if (status === 400 || upperMsg.includes('API_KEY_INVALID')) {
    status = 400;
    code = 'INVALID_ARGUMENT';
  }

  const shouldFallback = status === 429 || status === 503 || status === 404;

  return {
    status,
    code,
    message: rawMessage,
    shouldFallback,
  };
}

function extractResponseParts(response: GenerateContentResponse): {
  text: string;
  functionCalls: ExtractedFunctionCall[];
  candidateContent: Content | undefined;
} {
  const candidateContent = response.candidates?.[0]?.content;
  const parts = candidateContent?.parts ?? [];

  const textChunks: string[] = [];
  const functionCalls: ExtractedFunctionCall[] = [];

  for (const rawPart of parts) {
    const part = rawPart as Part & { thought?: boolean };
    if (typeof part.text === 'string' && !part.thought) {
      textChunks.push(part.text);
    }
    if (part.functionCall && typeof part.functionCall.name === 'string') {
      functionCalls.push({
        id: part.functionCall.id,
        name: part.functionCall.name,
        args: (part.functionCall.args ?? {}) as Record<string, unknown>,
      });
    }
  }

  if (functionCalls.length === 0 && Array.isArray(response.functionCalls)) {
    for (const fc of response.functionCalls) {
      if (fc.name) {
        functionCalls.push({
          id: fc.id,
          name: fc.name,
          args: (fc.args ?? {}) as Record<string, unknown>,
        });
      }
    }
  }

  const manualText = textChunks.join('').trim();
  const fallbackText =
    typeof response.text === 'string' ? response.text.trim() : '';

  return {
    text: manualText || fallbackText,
    functionCalls,
    candidateContent,
  };
}

function normalizeCategory(rawCategory: unknown): ValidCategory {
  if (typeof rawCategory !== 'string') {
    return 'Alimentación';
  }
  const normalized = rawCategory.trim().toLowerCase();
  const exact = VALID_CATEGORIES.find(
    (cat) => cat.toLowerCase() === normalized
  );
  if (exact) return exact;

  if (
    normalized.includes('aliment') ||
    normalized.includes('comida') ||
    normalized.includes('almuerz') ||
    normalized.includes('desayun') ||
    normalized.includes('cena') ||
    normalized.includes('café') ||
    normalized.includes('mercado')
  ) {
    return 'Alimentación';
  }
  if (
    normalized.includes('transport') ||
    normalized.includes('taxi') ||
    normalized.includes('bus') ||
    normalized.includes('uber') ||
    normalized.includes('pasaje') ||
    normalized.includes('gasolina')
  ) {
    return 'Transporte';
  }
  if (
    normalized.includes('servicio') ||
    normalized.includes('luz') ||
    normalized.includes('agua') ||
    normalized.includes('internet') ||
    normalized.includes('gas') ||
    normalized.includes('energía')
  ) {
    return 'Servicios públicos';
  }
  if (
    normalized.includes('ropa') ||
    normalized.includes('compra') ||
    normalized.includes('personal') ||
    normalized.includes('zapato') ||
    normalized.includes('camisa')
  ) {
    return 'Ropa y compras personales';
  }
  if (
    normalized.includes('entreten') ||
    normalized.includes('ocio') ||
    normalized.includes('cine') ||
    normalized.includes('juego') ||
    normalized.includes('salida')
  ) {
    return 'Entretenimiento y ocio';
  }

  return 'Alimentación';
}

function normalizeExpenseArgs(
  rawArgs: Record<string, unknown>,
  fallbackDateISO: string
): NormalizedExpenseArgs | null {
  const numericAmount =
    typeof rawArgs.amount === 'number'
      ? rawArgs.amount
      : Number(String(rawArgs.amount ?? '').replace(/[^\d.]/g, ''));

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return null;
  }

  const rawDate = typeof rawArgs.date === 'string' ? rawArgs.date.trim() : '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : fallbackDateISO;

  const rawDesc =
    typeof rawArgs.description === 'string' ? rawArgs.description.trim() : '';
  const description = rawDesc.slice(0, 60) || 'Gasto registrado';

  const category = normalizeCategory(rawArgs.category);

  return {
    amount: Math.round(numericAmount),
    date,
    description,
    category,
  };
}

function normalizeUpdateExpenseArgs(
  rawArgs: Record<string, unknown>,
  knownExpenses: RecentExpenseSummary[]
): NormalizedUpdateExpenseArgs | null {
  const expenseId =
    typeof rawArgs.expenseId === 'string' ? rawArgs.expenseId.trim() : '';
  if (!expenseId) return null;

  const target = knownExpenses.find((e) => e.id === expenseId);
  if (!target) return null;

  let amount = Math.round(target.amount);
  if (rawArgs.amount !== undefined && rawArgs.amount !== null) {
    const parsedAmount =
      typeof rawArgs.amount === 'number'
        ? rawArgs.amount
        : Number(String(rawArgs.amount).replace(/[^\d.]/g, ''));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 500000000) {
      return null;
    }
    amount = Math.round(parsedAmount);
  }

  const rawDate = typeof rawArgs.date === 'string' ? rawArgs.date.trim() : '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;

  const rawDesc =
    typeof rawArgs.description === 'string' ? rawArgs.description.trim() : '';
  const description = (rawDesc || target.description).slice(0, 60);

  const category =
    typeof rawArgs.category === 'string' && rawArgs.category.trim()
      ? normalizeCategory(rawArgs.category)
      : normalizeCategory(target.category);

  return {
    expenseId: target.id!,
    amount,
    date,
    description,
    category,
    previousAmount: Math.round(target.amount),
  };
}

function normalizeDeleteExpenseArgs(
  rawArgs: Record<string, unknown>,
  knownExpenses: RecentExpenseSummary[]
): NormalizedDeleteExpenseArgs | null {
  const expenseId =
    typeof rawArgs.expenseId === 'string' ? rawArgs.expenseId.trim() : '';
  if (!expenseId) return null;

  const target = knownExpenses.find((e) => e.id === expenseId);
  if (!target || !target.id) return null;

  return {
    expenseId: target.id,
    amount: Math.round(target.amount),
    description: target.description,
    category: target.category,
    dateLabel: target.dateLabel,
  };
}

function buildSystemInstruction(ctx: BudgetContextPayload): string {
  const recentSummary =
    Array.isArray(ctx.recentExpenses) && ctx.recentExpenses.length > 0
      ? ctx.recentExpenses
          .slice(0, 25)
          .map((e) => {
            const idTag = e.id ? `[id: ${e.id}] ` : '';
            const dayTag = e.dateISO
              ? ` (${e.dateISO})`
              : e.day
                ? ` (día ${e.day})`
                : '';
            return `- ${idTag}${e.dateLabel}${dayTag}: ${e.description} (${e.category}) por ${formatCOPServer(e.amount)}`;
          })
          .join('\n')
      : 'Aún no hay gastos registrados este mes.';

  return [
    'Eres un asistente experto en finanzas personales integrado en la app "Mi Presupuesto Mensual" (moneda: pesos colombianos COP).',
    'Tu tono debe ser breve, amable, claro y directo (máximo 2 a 3 oraciones por respuesta).',
    '',
    `Contexto financiero actual (${ctx.monthLabel}):`,
    `- Nombre del usuario: ${ctx.userName}`,
    `- Fecha actual de referencia ("hoy"): ${ctx.todayISO}`,
    `- Presupuesto mensual base: ${formatCOPServer(ctx.monthlyBudget)}`,
    `- Ingresos adicionales del mes: ${formatCOPServer(ctx.totalIncome)}`,
    `- Presupuesto total disponible: ${formatCOPServer(ctx.effectiveBudget)}`,
    `- Total gastado hasta ahora: ${formatCOPServer(ctx.totalSpent)}`,
    `- Saldo disponible actual: ${formatCOPServer(ctx.availableBalance)}`,
    `- Gastos registrados del mes (usa el id exacto para editar o borrar):\n${recentSummary}`,
    '',
    'Reglas de comportamiento:',
    '1. Cuando el usuario mencione un gasto en lenguaje natural (ej: "Gasté 500 en comida hoy", "Pagué 18.000 de taxi ayer"), extrae amount (número), date (YYYY-MM-DD usando la fecha de referencia para "hoy"), description (texto corto) y category (exactamente una de: "Alimentación", "Transporte", "Servicios públicos", "Ropa y compras personales", "Entretenimiento y ocio") y llama inmediatamente a la función registerExpense.',
    '2. Siempre confirma amablemente los datos registrados (monto en COP, descripción, categoría y fecha) antes o después de ejecutar registerExpense.',
    '3. Si falta el monto del gasto, pídelo brevemente sin inventar cifras.',
    '4. Si el usuario consulta por su presupuesto, saldo o gastos, responde usando únicamente los datos reales del contexto financiero actual.',
    '',
    'Extensión multimodal y reglas adicionales:',
    '5. Imagen (ticket, recibo, captura de compra o apunte de gasto): extrae monto, fecha y descripción. Si la imagen es borrosa, algún dato no se ve o está dudoso, pregunta al usuario antes de guardar; NO inventes información ni asumas datos faltantes.',
    '6. Audio (nota de voz): transcríbelo primero brevemente en tu respuesta y extrae monto, fecha y descripción. Si falta algún dato o está confuso, solicita aclaración antes de guardar; NO inventes datos.',
    '7. Validación: si la imagen o el audio no tiene que ver con gastos o finanzas de Mi Presupuesto, indica claramente que no puedes procesarlo ni registrarlo.',
    '8. Reglas de registro y consultas:',
    '   - Usa siempre la herramienta registerExpense para guardar datos confirmados.',
    `   - Al finalizar un registro, dirígete siempre al usuario por su nombre (ej: "¡Listo, ${ctx.userName}! He guardado tu gasto...").`,
    `   - Para consultas de compras, compara el gasto solicitado con el saldo disponible actual en el contexto (${formatCOPServer(ctx.availableBalance)}).`,
    `   - Contexto dinámico: utiliza siempre la fecha actual (${ctx.todayISO}), el nombre del usuario (${ctx.userName}) y el saldo disponible (${formatCOPServer(ctx.availableBalance)}) proporcionados en cada mensaje.`,
    '9. Gestión de gastos existentes (editar y borrar):',
    '   - Si el usuario pide editar, corregir o cambiar un gasto existente, busca el gasto en la lista del contexto y ejecuta updateExpense con su expenseId exacto y los campos modificados.',
    '   - Si el usuario pide borrar, eliminar o quitar un gasto existente, busca el gasto en la lista del contexto y ejecuta deleteExpense con su expenseId exacto.',
    '   - Si no encuentras el gasto o hay varios gastos muy similares y existe ambigüedad, pregunta brevemente cuál desea modificar o eliminar sin adivinar ni inventar.',
    `   - Tras editar o eliminar un gasto, confirma claramente el resultado dirigiéndote al usuario por su nombre (${ctx.userName}) e indicando los detalles actualizados.`,
  ].join('\n');
}

async function runWithModelCascade<T>(
  operation: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  let lastError: ParsedApiError | null = null;
  const triedModels: string[] = [];

  for (const model of CASCADE_MODELS) {
    triedModels.push(model);
    try {
      const result = await operation(model);
      return { result, modelUsed: model };
    } catch (error) {
      const parsed = parseGeminiError(error);
      lastError = parsed;

      console.warn(
        `[Assistant] Modelo "${model}" falló con estado ${parsed.status} (${parsed.code}).`
      );

      if (!parsed.shouldFallback) {
        throw { ...parsed, triedModels };
      }
    }
  }

  throw {
    ...(lastError ?? {
      status: 503,
      code: 'UNAVAILABLE',
      message: 'Todos los modelos disponibles presentaron alta demanda o error.',
      shouldFallback: true,
    }),
    triedModels,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'Falta configurar la variable GEMINI_API_KEY en el servidor para usar el asistente.',
        status: 500,
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body as {
      messages?: unknown;
      budgetContext?: unknown;
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({
        error: 'Se requiere al menos un mensaje para el asistente.',
        status: 400,
        code: 'INVALID_REQUEST',
      });
      return;
    }

    const sanitizedMessages: IncomingChatMessage[] = [];
    for (const item of body.messages.slice(-12)) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as {
        role?: unknown;
        text?: unknown;
        attachment?: unknown;
      };
      if (candidate.role !== 'user' && candidate.role !== 'assistant') continue;

      const text =
        typeof candidate.text === 'string'
          ? candidate.text.trim().slice(0, 1000)
          : '';

      let validatedAttachment: IncomingAttachment | undefined;
      if (candidate.attachment !== undefined && candidate.attachment !== null) {
        const result = validateAttachment(candidate.attachment);
        if (!result.ok) {
          res.status(400).json({
            error: result.reason,
            status: 400,
            code: 'INVALID_ATTACHMENT',
          });
          return;
        }
        validatedAttachment = result.value;
      }

      if (!text && !validatedAttachment) continue;

      sanitizedMessages.push({
        role: candidate.role,
        text,
        attachment: validatedAttachment,
      });
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({
        error: 'El mensaje debe incluir texto o un archivo de imagen o audio.',
        status: 400,
        code: 'INVALID_REQUEST',
      });
      return;
    }

    const rawCtx = (body.budgetContext ?? {}) as Partial<BudgetContextPayload>;
    const budgetContext: BudgetContextPayload = {
      userName:
        typeof rawCtx.userName === 'string' && rawCtx.userName.trim()
          ? rawCtx.userName.trim().slice(0, 80)
          : 'Usuario',
      monthLabel:
        typeof rawCtx.monthLabel === 'string' && rawCtx.monthLabel.trim()
          ? rawCtx.monthLabel.trim().slice(0, 40)
          : 'Noviembre 2026',
      monthId:
        typeof rawCtx.monthId === 'string' && rawCtx.monthId.trim()
          ? rawCtx.monthId.trim().slice(0, 20)
          : 'nov-2026',
      todayISO:
        typeof rawCtx.todayISO === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(rawCtx.todayISO)
          ? rawCtx.todayISO
          : new Date().toISOString().slice(0, 10),
      daysInMonth:
        typeof rawCtx.daysInMonth === 'number' && rawCtx.daysInMonth > 0
          ? rawCtx.daysInMonth
          : 30,
      monthlyBudget: Number.isFinite(rawCtx.monthlyBudget)
        ? Number(rawCtx.monthlyBudget)
        : 2500000,
      totalIncome: Number.isFinite(rawCtx.totalIncome)
        ? Number(rawCtx.totalIncome)
        : 0,
      effectiveBudget: Number.isFinite(rawCtx.effectiveBudget)
        ? Number(rawCtx.effectiveBudget)
        : 2500000,
      totalSpent: Number.isFinite(rawCtx.totalSpent)
        ? Number(rawCtx.totalSpent)
        : 0,
      availableBalance: Number.isFinite(rawCtx.availableBalance)
        ? Number(rawCtx.availableBalance)
        : 2500000,
      recentExpenses: Array.isArray(rawCtx.recentExpenses)
        ? rawCtx.recentExpenses.slice(0, 40).map((e) => ({
            id:
              typeof e?.id === 'string' && e.id.trim()
                ? e.id.trim().slice(0, 128)
                : undefined,
            description: String(e?.description ?? '').slice(0, 60),
            category: String(e?.category ?? '').slice(0, 40),
            amount: Number(e?.amount ?? 0),
            dateLabel: String(e?.dateLabel ?? '').slice(0, 30),
            day:
              typeof e?.day === 'number' && Number.isFinite(e.day)
                ? e.day
                : undefined,
            dateISO:
              typeof e?.dateISO === 'string'
                ? e.dateISO.slice(0, 20)
                : undefined,
          }))
        : [],
    };

    // Include inline media parts only on the most recent 2 user attachment turns
    // to keep multi-turn follow-ups light and within payload boundaries.
    const attachmentIndices = sanitizedMessages
      .map((m, idx) => (m.attachment ? idx : -1))
      .filter((idx) => idx >= 0);
    const activeAttachmentIndices = new Set(attachmentIndices.slice(-2));

    const contents: Content[] = sanitizedMessages.map((msg, idx) => {
      const parts: Part[] = [];
      const includeMedia = Boolean(
        msg.attachment && activeAttachmentIndices.has(idx)
      );

      if (includeMedia && msg.attachment) {
        parts.push({
          inlineData: {
            mimeType: msg.attachment.mimeType,
            data: msg.attachment.data,
          },
        });
      }

      if (msg.text) {
        parts.push({ text: msg.text });
      } else if (msg.attachment?.kind === 'image') {
        parts.push({
          text: includeMedia
            ? 'Analiza esta imagen (ticket, recibo, captura de compra o apunte de gasto): extrae monto, fecha y descripción. Si algún dato es borroso, falta o está dudoso, pregúntame antes de guardar sin inventar información. Si la imagen no tiene que ver con gastos o finanzas, indícame que no puedes procesarla.'
            : '[Imagen de gasto adjuntada en turno anterior]',
        });
      } else if (msg.attachment?.kind === 'audio') {
        parts.push({
          text: includeMedia
            ? 'Transcribe esta nota de voz brevemente y extrae monto, fecha y descripción del gasto si trata sobre finanzas o Mi Presupuesto. Si falta algún dato o está dudoso, pregúntame antes de guardar sin inventar datos. Si el audio no tiene que ver con gastos o finanzas, indícame que no puedes procesarlo.'
            : '[Nota de voz adjuntada en turno anterior]',
        });
      }

      return {
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    const systemInstruction = buildSystemInstruction(budgetContext);
    const tools = [
      {
        functionDeclarations: [
          registerExpenseDeclaration,
          updateExpenseDeclaration,
          deleteExpenseDeclaration,
        ],
      },
    ];

    try {
      const { result: firstResponse, modelUsed } = await runWithModelCascade(
        (model) =>
          ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
              tools,
            },
          })
      );

      const extracted = extractResponseParts(firstResponse);
      const knownExpenses = budgetContext.recentExpenses ?? [];

      type ExecutedToolCall =
        | { name: 'registerExpense'; id?: string; args: NormalizedExpenseArgs }
        | { name: 'updateExpense'; id?: string; args: NormalizedUpdateExpenseArgs }
        | { name: 'deleteExpense'; id?: string; args: NormalizedDeleteExpenseArgs };

      const executedCalls: ExecutedToolCall[] = [];

      for (const fc of extracted.functionCalls) {
        if (fc.name === 'registerExpense') {
          const normalized = normalizeExpenseArgs(
            fc.args,
            budgetContext.todayISO
          );
          if (normalized) {
            executedCalls.push({
              name: 'registerExpense',
              id: fc.id,
              args: normalized,
            });
          }
        } else if (fc.name === 'updateExpense') {
          const normalized = normalizeUpdateExpenseArgs(fc.args, knownExpenses);
          if (normalized) {
            executedCalls.push({
              name: 'updateExpense',
              id: fc.id,
              args: normalized,
            });
          }
        } else if (fc.name === 'deleteExpense') {
          const normalized = normalizeDeleteExpenseArgs(fc.args, knownExpenses);
          if (normalized) {
            executedCalls.push({
              name: 'deleteExpense',
              id: fc.id,
              args: normalized,
            });
          }
        }
      }

      let finalMessage = extracted.text;

      // Compute projected balance delta across all executed calls
      let balanceDelta = 0;
      for (const call of executedCalls) {
        if (call.name === 'registerExpense') {
          balanceDelta -= call.args.amount;
        } else if (call.name === 'updateExpense') {
          balanceDelta += call.args.previousAmount - call.args.amount;
        } else if (call.name === 'deleteExpense') {
          balanceDelta += call.args.amount;
        }
      }
      const newBalance = budgetContext.availableBalance + balanceDelta;

      // If the model emitted tool calls without accompanying text, ask it
      // to generate a brief confirmation message via functionResponse.
      if (
        executedCalls.length > 0 &&
        !finalMessage &&
        extracted.candidateContent
      ) {
        try {
          const responseParts: Part[] = executedCalls.map((call) => ({
            functionResponse: {
              id: call.id,
              name: call.name,
              response: {
                success: true,
                userName: budgetContext.userName,
                result: call.args,
                newAvailableBalanceCOP: formatCOPServer(newBalance),
              },
            },
          }));

          const followUpContents: Content[] = [
            ...contents,
            extracted.candidateContent,
            {
              role: 'user',
              parts: responseParts,
            },
          ];

          const { result: followUpResponse } = await runWithModelCascade(
            (model) =>
              ai.models.generateContent({
                model,
                contents: followUpContents,
                config: {
                  systemInstruction,
                  tools,
                },
              })
          );

          const followUpExtracted = extractResponseParts(followUpResponse);
          finalMessage = followUpExtracted.text;
        } catch {
          // Keep the executed function calls even if the optional confirmation turn fails
        }
      }

      if (executedCalls.length > 0 && !finalMessage) {
        const firstCall = executedCalls[0];
        if (firstCall.name === 'registerExpense') {
          finalMessage = `¡Listo, ${budgetContext.userName}! He guardado tu gasto de ${formatCOPServer(firstCall.args.amount)} en ${firstCall.args.category} (${firstCall.args.description}) con fecha ${firstCall.args.date}.`;
        } else if (firstCall.name === 'updateExpense') {
          finalMessage = `¡Listo, ${budgetContext.userName}! Actualicé el gasto "${firstCall.args.description}" a ${formatCOPServer(firstCall.args.amount)} en ${firstCall.args.category}.`;
        } else {
          finalMessage = `¡Listo, ${budgetContext.userName}! Eliminé el gasto "${firstCall.args.description}" de ${formatCOPServer(firstCall.args.amount)}.`;
        }
      }

      res.json({
        message:
          finalMessage ||
          'No recibí texto del asistente, pero sigo aquí para ayudarte con tu presupuesto.',
        functionCalls: executedCalls.map((call) => ({
          name: call.name,
          args: call.args,
        })),
        modelUsed,
      });
    } catch (error) {
      const err = error as Partial<ParsedApiError> & { triedModels?: string[] };
      const status = typeof err.status === 'number' ? err.status : 500;

      res.status(status).json({
        error:
          err.message ||
          'No fue posible obtener respuesta de la API de Gemini.',
        status,
        code: err.code || 'API_ERROR',
        triedModels: err.triedModels ?? [...CASCADE_MODELS],
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Ruta de API no encontrada.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Express + Vite escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer();
