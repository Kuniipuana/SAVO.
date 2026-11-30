import {
  ClipboardEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  FileAudio,
  ImagePlus,
  Mic,
  Pencil,
  Send,
  Sparkles,
  Square,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  ExpenseCategory,
  ExpenseRecord,
  formatCOP,
  MonthDataset,
} from '../data/budgetData';

export interface AssistantExpenseInput {
  amount: number;
  date: string;
  description: string;
  category: ExpenseCategory;
}

export interface AssistantUpdateExpenseInput {
  expenseId: string;
  amount: number;
  date?: string;
  description: string;
  category: ExpenseCategory;
}

interface RegisteredExpenseReceipt {
  amount: number;
  date: string;
  description: string;
  category: ExpenseCategory;
}

interface UpdatedExpenseReceipt {
  expenseId: string;
  amount: number;
  date?: string;
  description: string;
  category: ExpenseCategory;
}

interface DeletedExpenseReceipt {
  expenseId: string;
  amount: number;
  description: string;
  category: string;
  dateLabel: string;
}

interface MessageAttachment {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
  previewUrl: string;
  fileName: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachment?: MessageAttachment;
  errorStatus?: number;
  registeredExpenses?: RegisteredExpenseReceipt[];
  updatedExpenses?: UpdatedExpenseReceipt[];
  deletedExpenses?: DeletedExpenseReceipt[];
}

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  dataset: MonthDataset;
  monthlyBudget: number;
  totalIncome: number;
  effectiveBudget: number;
  totalSpent: number;
  availableBalance: number;
  recentExpenses: ExpenseRecord[];
  onRegisterExpense: (input: AssistantExpenseInput) => void;
  onUpdateExpense: (input: AssistantUpdateExpenseInput) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const STARTER_PROMPTS = [
  'Gasté 500 en comida hoy',
  'Pagué 18.000 de taxi hoy',
  '¿Me alcanza para comprar algo de $120.000?',
];

const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;

function mapCategoryString(rawCategory: string): ExpenseCategory {
  const matched = CATEGORY_LIST.find(
    (cat) => cat.toLowerCase() === rawCategory.trim().toLowerCase()
  );
  return matched ?? ExpenseCategory.Alimentacion;
}

function getCurrentLocalISODate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeClientMimeType(rawMime: string, fileName?: string): string {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'image/jpg') return 'image/jpeg';
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  if (base) return base;

  const lowerName = (fileName || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
    return 'image/jpeg';
  }
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.gif')) return 'image/gif';
  if (lowerName.endsWith('.heic')) return 'image/heic';
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.ogg')) return 'audio/ogg';
  if (lowerName.endsWith('.m4a')) return 'audio/mp4';
  if (lowerName.endsWith('.webm')) return 'audio/webm';
  if (lowerName.endsWith('.aac')) return 'audio/aac';
  if (lowerName.endsWith('.flac')) return 'audio/flac';
  return '';
}

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('No se pudo codificar el archivo.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () =>
      reject(new Error('Error al leer el archivo seleccionado.'));
    reader.readAsDataURL(blob);
  });
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function describeMediaPermissionError(
  error: unknown,
  deviceLabel: 'micrófono' | 'cámara'
): string {
  const errName = error instanceof DOMException ? error.name : '';
  if (
    errName === 'NotAllowedError' ||
    errName === 'PermissionDeniedError' ||
    errName === 'SecurityError'
  ) {
    return `Permiso de ${deviceLabel} denegado. Habilita el acceso en tu navegador o sube un archivo directamente.`;
  }
  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    return `No se detectó ningún ${deviceLabel} disponible en este dispositivo.`;
  }
  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return `El ${deviceLabel} está siendo usado por otra aplicación.`;
  }
  return `No se pudo acceder al ${deviceLabel}. También puedes subir un archivo manualmente.`;
}

export function AssistantDrawer({
  isOpen,
  onClose,
  userName,
  dataset,
  monthlyBudget,
  totalIncome,
  effectiveBudget,
  totalSpent,
  availableBalance,
  recentExpenses,
  onRegisterExpense,
  onUpdateExpense,
  onDeleteExpense,
}: AssistantDrawerProps) {
  const firstName = userName.trim().split(/\s+/)[0] || 'Usuario';

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: `¡Hola, ${firstName}! Soy tu asistente financiero. Puedes escribirme lo que gastaste, subir la foto de un recibo o enviarme una nota de voz.`,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [pendingAttachment, setPendingAttachment] =
    useState<MessageAttachment | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Camera capture state
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const discardRecordingRef = useRef(false);
  const recordingTimerRef = useRef<number | null>(null);

  const cameraStreamRef = useRef<MediaStream | null>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  function registerObjectUrl(url: string): string {
    createdUrlsRef.current.add(url);
    return url;
  }

  function releaseObjectUrl(url: string | undefined) {
    if (!url) return;
    if (createdUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      createdUrlsRef.current.delete(url);
    }
  }

  function stopAudioResources(discard = true) {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      discardRecordingRef.current = discard;
      mediaRecorderRef.current.stop();
    } else {
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      mediaRecorderRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  }

  function stopCameraResources() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  }

  useEffect(() => {
    return () => {
      stopAudioResources(true);
      stopCameraResources();
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      createdUrlsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopAudioResources(true);
      stopCameraResources();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        if (!isCameraOpen) {
          inputRef.current?.focus();
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages, isLoading, isCameraOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (isCameraOpen) {
          stopCameraResources();
        } else {
          onClose();
        }
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isCameraOpen, onClose]);

  useEffect(() => {
    if (isCameraOpen && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [isCameraOpen]);

  async function attachFile(file: File, expectedKind: 'image' | 'audio') {
    setMediaNotice(null);

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setMediaNotice(
        'El archivo supera el límite de 8 MB. Elige una imagen o audio más liviano.'
      );
      return;
    }

    const mimeType = normalizeClientMimeType(file.type, file.name);
    const isValidKind =
      expectedKind === 'image'
        ? mimeType.startsWith('image/')
        : mimeType.startsWith('audio/');

    if (!mimeType || !isValidKind) {
      setMediaNotice(
        expectedKind === 'image'
          ? 'Selecciona una imagen válida (JPG, PNG, WEBP o HEIC).'
          : 'Selecciona un archivo de audio válido (MP3, WAV, M4A, OGG o WEBM).'
      );
      return;
    }

    try {
      const base64Data = await readBlobAsBase64(file);
      const previewUrl = registerObjectUrl(URL.createObjectURL(file));

      if (pendingAttachment) {
        releaseObjectUrl(pendingAttachment.previewUrl);
      }

      setPendingAttachment({
        kind: expectedKind,
        mimeType,
        data: base64Data,
        previewUrl,
        fileName: file.name || (expectedKind === 'image' ? 'Recibo' : 'Audio'),
      });
    } catch {
      setMediaNotice('No se pudo procesar el archivo seleccionado.');
    }
  }

  async function handleStartRecording() {
    if (isLoading || isRecording) return;
    setMediaNotice(null);
    stopCameraResources();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMediaNotice(
        'Tu navegador no permite grabar audio directo. Sube una nota de voz desde tu dispositivo.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];
      discardRecordingRef.current = false;

      const preferredMime = pickSupportedAudioMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const shouldDiscard = discardRecordingRef.current;
        const chunks = audioChunksRef.current;
        const rawMime = recorder.mimeType || preferredMime || 'audio/webm';

        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        audioChunksRef.current = [];

        if (recordingTimerRef.current !== null) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setIsRecording(false);
        setRecordingSeconds(0);

        if (shouldDiscard || chunks.length === 0) return;

        const cleanMime = normalizeClientMimeType(rawMime) || 'audio/webm';
        const blob = new Blob(chunks, { type: cleanMime });

        if (blob.size > MAX_ATTACHMENT_BYTES) {
          setMediaNotice(
            'La nota de voz es demasiado larga (máximo 8 MB). Intenta un audio más breve.'
          );
          return;
        }

        try {
          const base64Data = await readBlobAsBase64(blob);
          const previewUrl = registerObjectUrl(URL.createObjectURL(blob));

          setPendingAttachment((prev) => {
            if (prev) releaseObjectUrl(prev.previewUrl);
            return {
              kind: 'audio',
              mimeType: cleanMime,
              data: base64Data,
              previewUrl,
              fileName: 'Nota de voz grabada',
            };
          });
        } catch {
          setMediaNotice('No se pudo guardar la nota de voz grabada.');
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 119) {
            stopAudioResources(false);
            return 120;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (error) {
      setMediaNotice(describeMediaPermissionError(error, 'micrófono'));
    }
  }

  async function handleOpenCamera() {
    if (isLoading || isRecording) return;
    setMediaNotice(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      imageInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      cameraStreamRef.current = stream;
      setIsCameraOpen(true);
    } catch (error) {
      setMediaNotice(describeMediaPermissionError(error, 'cámara'));
    }
  }

  async function handleCapturePhoto() {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      setMediaNotice('La cámara aún está iniciando. Intenta de nuevo.');
      return;
    }

    const canvas = document.createElement('canvas');
    const maxDim = 1600;
    const scale = Math.min(
      1,
      maxDim / Math.max(videoEl.videoWidth, videoEl.videoHeight)
    );
    canvas.width = Math.round(videoEl.videoWidth * scale);
    canvas.height = Math.round(videoEl.videoHeight * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          setMediaNotice('No se pudo capturar la imagen.');
          return;
        }
        try {
          const base64Data = await readBlobAsBase64(blob);
          const previewUrl = registerObjectUrl(URL.createObjectURL(blob));
          setPendingAttachment((prev) => {
            if (prev) releaseObjectUrl(prev.previewUrl);
            return {
              kind: 'image',
              mimeType: 'image/jpeg',
              data: base64Data,
              previewUrl,
              fileName: 'Foto de recibo',
            };
          });
          stopCameraResources();
        } catch {
          setMediaNotice('No se pudo procesar la foto capturada.');
        }
      },
      'image/jpeg',
      0.88
    );
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const items = event.clipboardData?.items;
    if (!items) return;

    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          void attachFile(file, 'image');
          return;
        }
      }
    }
  }

  async function sendMessage(
    rawText: string,
    attachmentOverride?: MessageAttachment | null
  ) {
    const trimmed = rawText.trim();
    const attachmentToSend =
      attachmentOverride !== undefined ? attachmentOverride : pendingAttachment;

    if ((!trimmed && !attachmentToSend) || isLoading || isRecording) return;

    setMediaNotice(null);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      attachment: attachmentToSend ?? undefined,
    };

    const conversationHistory = [...messages, userMessage];
    setMessages(conversationHistory);
    setInputValue('');
    setPendingAttachment(null);
    setIsLoading(true);

    try {
      const apiMessages = conversationHistory
        .filter((m) => !m.errorStatus && m.id !== 'welcome-msg')
        .map((m) => ({
          role: m.role,
          text: m.text,
          attachment: m.attachment
            ? {
                kind: m.attachment.kind,
                mimeType: m.attachment.mimeType,
                data: m.attachment.data,
                fileName: m.attachment.fileName,
              }
            : undefined,
        }));

      const todayISO = getCurrentLocalISODate();

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: apiMessages,
          budgetContext: {
            userName: userName.trim() || 'Usuario',
            monthLabel: dataset.label,
            monthId: dataset.id,
            todayISO,
            daysInMonth: dataset.daysInMonth,
            monthlyBudget,
            totalIncome,
            effectiveBudget,
            totalSpent,
            availableBalance,
            recentExpenses: [...recentExpenses]
              .reverse()
              .filter((r) => r.type === 'expense')
              .slice(0, 40)
              .map((r) => ({
                id: r.id,
                description: r.description,
                category: r.category,
                amount: r.amount,
                dateLabel: r.dateLabel,
                day: r.day,
                dateISO: r.dateISO,
              })),
          },
        }),
      });

      let payload: {
        message?: string;
        functionCalls?: Array<{
          name?: string;
          args?: {
            expenseId?: string;
            amount?: number;
            date?: string;
            description?: string;
            category?: string;
            dateLabel?: string;
          };
        }>;
        error?: string;
        status?: number;
        code?: string;
      } = {};

      try {
        payload = await response.json();
      } catch {
        payload = {};
      }

      if (!response.ok) {
        const status = payload.status || response.status;
        const code = String(payload.code ?? '').toUpperCase();
        const serverMsg = String(payload.error ?? '');

        let friendlyError: string;
        if (
          status === 503 ||
          code === 'UNAVAILABLE' ||
          /high demand|503|unavailable|overloaded/i.test(serverMsg)
        ) {
          friendlyError =
            'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
        } else if (
          status === 429 ||
          code === 'RESOURCE_EXHAUSTED' ||
          /429|quota|resource_exhausted/i.test(serverMsg)
        ) {
          friendlyError =
            'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
        } else {
          friendlyError =
            serverMsg ||
            `Error técnico del servidor (HTTP ${status || response.status}).`;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: friendlyError,
            errorStatus: status || 500,
          },
        ]);
        return;
      }

      const registeredExpenses: RegisteredExpenseReceipt[] = [];
      const updatedExpenses: UpdatedExpenseReceipt[] = [];
      const deletedExpenses: DeletedExpenseReceipt[] = [];

      if (Array.isArray(payload.functionCalls)) {
        for (const fc of payload.functionCalls) {
          if (fc.name === 'registerExpense' && fc.args) {
            const amount = Number(fc.args.amount);
            if (Number.isFinite(amount) && amount > 0) {
              const category = mapCategoryString(
                String(fc.args.category ?? 'Alimentación')
              );
              const description =
                String(fc.args.description ?? 'Gasto registrado').trim() ||
                'Gasto registrado';
              const date =
                typeof fc.args.date === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(fc.args.date)
                  ? fc.args.date
                  : todayISO;

              const normalizedInput: AssistantExpenseInput = {
                amount: Math.round(amount),
                date,
                description,
                category,
              };

              onRegisterExpense(normalizedInput);
              registeredExpenses.push(normalizedInput);
            }
          } else if (fc.name === 'updateExpense' && fc.args?.expenseId) {
            const amount = Number(fc.args.amount);
            if (Number.isFinite(amount) && amount > 0) {
              const category = mapCategoryString(
                String(fc.args.category ?? 'Alimentación')
              );
              const description =
                String(fc.args.description ?? 'Gasto actualizado').trim() ||
                'Gasto actualizado';
              const date =
                typeof fc.args.date === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(fc.args.date)
                  ? fc.args.date
                  : undefined;

              const updateInput: AssistantUpdateExpenseInput = {
                expenseId: String(fc.args.expenseId),
                amount: Math.round(amount),
                date,
                description,
                category,
              };

              onUpdateExpense(updateInput);
              updatedExpenses.push(updateInput);
            }
          } else if (fc.name === 'deleteExpense' && fc.args?.expenseId) {
            const expenseId = String(fc.args.expenseId);
            onDeleteExpense(expenseId);
            deletedExpenses.push({
              expenseId,
              amount: Number(fc.args.amount) || 0,
              description:
                String(fc.args.description ?? 'Gasto').trim() || 'Gasto',
              category: String(fc.args.category ?? ''),
              dateLabel: String(fc.args.dateLabel ?? ''),
            });
          }
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: payload.message || 'Listo, he procesado tu solicitud.',
          registeredExpenses:
            registeredExpenses.length > 0 ? registeredExpenses : undefined,
          updatedExpenses:
            updatedExpenses.length > 0 ? updatedExpenses : undefined,
          deletedExpenses:
            deletedExpenses.length > 0 ? deletedExpenses : undefined,
        },
      ]);
    } catch (error) {
      const technicalMessage =
        error instanceof Error
          ? error.message
          : 'No se pudo conectar con el servidor.';

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Error de conexión: ${technicalMessage}`,
          errorStatus: 500,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(inputValue);
  }

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 dark:bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="asistente-drawer-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-white dark:bg-[#111C18] border-l border-[#E8EBE9] dark:border-emerald-950/80 shadow-2xl flex flex-col overflow-hidden relative"
      >
        {/* Header del Drawer */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-emerald-950/60 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E5F5EC] dark:bg-[#182620] text-[#064E38] dark:text-[#A8E6C3] border border-[#A8E6C3]/40 dark:border-[#263D33] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="asistente-drawer-heading"
                className="font-display text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate"
              >
                Asistente inteligente
              </h2>
              <p className="text-xs text-[#69756E] dark:text-slate-400 flex items-center gap-1.5 tabular-nums truncate">
                <Wallet
                  className="w-3 h-3 text-[#176B4D] dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <span>Disponible: {formatCOP(availableBalance)}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente"
            className="p-2 -mr-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Lista de mensajes */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#F8FAF9] dark:bg-[#0C1512]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isError = Boolean(msg.errorStatus);

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#064E38] text-white rounded-br-sm shadow-xs'
                      : isError
                        ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-200 rounded-bl-sm'
                        : 'bg-white dark:bg-[#13201B] border border-[#E8EBE9]/80 dark:border-emerald-950/70 text-slate-800 dark:text-slate-200 rounded-bl-sm shadow-[0_2px_10px_-4px_rgba(15,23,42,0.05)] dark:shadow-none'
                  }`}
                >
                  {isError && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1">
                      <AlertCircle
                        className="w-3.5 h-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Aviso del servicio</span>
                    </div>
                  )}

                  {msg.attachment?.kind === 'image' && (
                    <div className="mb-2 overflow-hidden rounded-xl border border-white/20 bg-black/10">
                      <img
                        src={msg.attachment.previewUrl}
                        alt={msg.attachment.fileName}
                        className="max-h-48 w-full object-cover"
                      />
                    </div>
                  )}

                  {msg.attachment?.kind === 'audio' && (
                    <div className="mb-2 rounded-xl bg-white/15 px-2.5 py-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium opacity-90 mb-1">
                        <FileAudio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {msg.attachment.fileName}
                        </span>
                      </div>
                      <audio
                        controls
                        src={msg.attachment.previewUrl}
                        className="w-full h-8"
                      />
                    </div>
                  )}

                  {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}

                  {msg.registeredExpenses &&
                    msg.registeredExpenses.map((expense, idx) => (
                      <div
                        key={`${msg.id}-exp-${idx}`}
                        className="mt-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-[#176B4D] dark:text-emerald-300">
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Gasto registrado</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between gap-2 text-slate-700 dark:text-slate-200">
                          <span className="font-medium truncate">
                            {expense.description} · {expense.category}
                          </span>
                          <span className="tabular-nums font-bold text-[#176B4D] dark:text-emerald-300 shrink-0">
                            {formatCOP(expense.amount)}
                          </span>
                        </div>
                        <p className="mt-0.5 tabular-nums text-[11px] text-[#69756E] dark:text-slate-400">
                          Fecha: {expense.date}
                        </p>
                      </div>
                    ))}

                  {msg.updatedExpenses &&
                    msg.updatedExpenses.map((expense, idx) => (
                      <div
                        key={`${msg.id}-upd-${idx}`}
                        className="mt-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-[#176B4D] dark:text-[#A8E6C3]">
                          <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Gasto actualizado</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between gap-2 text-slate-700 dark:text-slate-200">
                          <span className="font-medium truncate">
                            {expense.description} · {expense.category}
                          </span>
                          <span className="tabular-nums font-bold text-[#064E38] dark:text-[#A8E6C3] shrink-0">
                            {formatCOP(expense.amount)}
                          </span>
                        </div>
                        {expense.date && (
                          <p className="mt-0.5 tabular-nums text-[11px] text-[#69756E] dark:text-slate-400">
                            Fecha: {expense.date}
                          </p>
                        )}
                      </div>
                    ))}

                  {msg.deletedExpenses &&
                    msg.deletedExpenses.map((expense, idx) => (
                      <div
                        key={`${msg.id}-del-${idx}`}
                        className="mt-3 rounded-xl bg-rose-50/90 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Gasto eliminado</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between gap-2 text-slate-700 dark:text-slate-200">
                          <span className="font-medium truncate">
                            {expense.description}
                            {expense.category ? ` · ${expense.category}` : ''}
                          </span>
                          {expense.amount > 0 && (
                            <span className="tabular-nums font-bold text-rose-700 dark:text-rose-300 shrink-0">
                              {formatCOP(expense.amount)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-start" aria-live="polite">
              <div className="rounded-2xl rounded-bl-sm bg-white dark:bg-[#13201B] border border-[#E8EBE9]/80 dark:border-emerald-950/70 px-4 py-3 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.05)] dark:shadow-none flex items-center gap-2">
                <span className="text-xs font-medium text-[#69756E] dark:text-slate-400">
                  Analizando
                </span>
                <span
                  className="inline-flex items-center gap-1"
                  aria-hidden="true"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#176B4D] dark:bg-emerald-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#176B4D] dark:bg-emerald-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#176B4D] dark:bg-emerald-400 animate-bounce" />
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Vista previa de cámara en vivo */}
        {isCameraOpen && (
          <div className="px-4 py-3 border-t border-[#E8EBE9] dark:border-emerald-950/70 bg-slate-950 text-white shrink-0">
            <div className="relative overflow-hidden rounded-xl bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full max-h-56 object-cover"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={stopCameraResources}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCapturePhoto}
                className="px-4 py-1.5 rounded-lg bg-[#176B4D] hover:bg-[#13593E] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Capturar recibo</span>
              </button>
            </div>
          </div>
        )}

        {/* Sugerencias rápidas iniciales */}
        {messages.length <= 2 && !isLoading && !pendingAttachment && !isCameraOpen && (
          <div className="px-5 py-2.5 border-t border-slate-100 dark:border-emerald-950/60 bg-white dark:bg-[#111C18] flex flex-wrap gap-1.5 shrink-0">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-emerald-950/60 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 hover:text-[#176B4D] dark:hover:text-emerald-300 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Aviso de permisos o archivos */}
        {mediaNotice && (
          <div
            role="status"
            className="px-4 py-2 border-t border-amber-200/80 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0"
          >
            <span className="leading-snug">{mediaNotice}</span>
            <button
              type="button"
              onClick={() => setMediaNotice(null)}
              aria-label="Cerrar aviso de archivo"
              className="p-1 rounded-md hover:bg-amber-200/50 dark:hover:bg-amber-900/50 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Vista previa de adjunto pendiente */}
        {pendingAttachment && (
          <div className="px-4 py-2.5 border-t border-slate-100 dark:border-emerald-950/60 bg-emerald-50/60 dark:bg-emerald-950/30 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {pendingAttachment.kind === 'image' ? (
                <img
                  src={pendingAttachment.previewUrl}
                  alt={pendingAttachment.fileName}
                  className="w-11 h-11 rounded-lg object-cover border border-emerald-200 dark:border-emerald-800 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-[#176B4D]/15 text-[#176B4D] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <FileAudio className="w-4 h-4" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {pendingAttachment.fileName}
                </p>
                {pendingAttachment.kind === 'audio' ? (
                  <audio
                    controls
                    src={pendingAttachment.previewUrl}
                    className="mt-1 w-full h-7"
                  />
                ) : (
                  <p className="text-[11px] text-[#69756E] dark:text-slate-400">
                    Lista para enviar · puedes agregar una nota opcional
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                releaseObjectUrl(pendingAttachment.previewUrl);
                setPendingAttachment(null);
              }}
              aria-label="Quitar archivo adjunto"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Indicador de grabación de nota de voz */}
        {isRecording && (
          <div className="px-4 py-2.5 border-t border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-xs font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                Grabando nota de voz · {formatDuration(recordingSeconds)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stopAudioResources(true)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#69756E] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => stopAudioResources(false)}
                className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>Listo</span>
              </button>
            </div>
          </div>
        )}

        {/* Inputs ocultos para imagen y audio */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) {
              void attachFile(file, 'image');
            }
          }}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.webm,.aac,.flac"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) {
              void attachFile(file, 'audio');
            }
          }}
        />

        {/* Barra de acciones multimedia + formulario de envío */}
        <div className="border-t border-slate-100 dark:border-emerald-950/60 bg-white dark:bg-[#111C18] px-4 pt-2.5 pb-3.5 shrink-0">
          <div className="flex items-center justify-between gap-1.5 mb-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={isLoading || isRecording}
                onClick={() => imageInputRef.current?.click()}
                title="Subir imagen de ticket, recibo o captura"
                className="px-2.5 py-1.5 rounded-lg border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/80 dark:bg-[#0D1613] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-medium text-[#69756E] dark:text-slate-300 hover:text-[#176B4D] dark:hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
              >
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Recibo</span>
              </button>

              <button
                type="button"
                disabled={isLoading || isRecording}
                onClick={() => void handleOpenCamera()}
                title="Tomar foto con cámara"
                className="px-2.5 py-1.5 rounded-lg border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/80 dark:bg-[#0D1613] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-medium text-[#69756E] dark:text-slate-300 hover:text-[#176B4D] dark:hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cámara</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  if (isRecording) {
                    stopAudioResources(false);
                  } else {
                    void handleStartRecording();
                  }
                }}
                title={
                  isRecording
                    ? 'Detener grabación'
                    : 'Grabar nota de voz'
                }
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
                  isRecording
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                    : 'border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/80 dark:bg-[#0D1613] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-[#69756E] dark:text-slate-300 hover:text-[#176B4D] dark:hover:text-emerald-300'
                }`}
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isRecording ? 'Detener' : 'Voz'}</span>
              </button>

              <button
                type="button"
                disabled={isLoading || isRecording}
                onClick={() => audioInputRef.current?.click()}
                title="Cargar archivo de audio"
                className="px-2.5 py-1.5 rounded-lg border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/80 dark:bg-[#0D1613] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-medium text-[#69756E] dark:text-slate-300 hover:text-[#176B4D] dark:hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
              >
                <FileAudio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Audio</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onPaste={handlePaste}
              placeholder={
                pendingAttachment
                  ? 'Agrega una aclaración opcional o envía...'
                  : 'Escribe, pega un recibo o graba una nota de voz...'
              }
              aria-label="Escribe un gasto o consulta para el asistente"
              disabled={isLoading || isRecording}
              maxLength={500}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/80 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={
                isLoading ||
                isRecording ||
                (!inputValue.trim() && !pendingAttachment)
              }
              aria-label="Enviar mensaje"
              className="w-10 h-10 rounded-xl bg-[#176B4D] hover:bg-[#13593E] disabled:opacity-45 disabled:hover:bg-[#176B4D] text-white flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
