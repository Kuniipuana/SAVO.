import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  Download,
  Globe,
  Lock,
  Moon,
  Save,
  Shield,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  deleteUser,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { formatCOP, MonthDataset, ExpenseRecord } from '../data/budgetData';

interface AccountProfileScreenProps {
  currentUser: User;
  dataset: MonthDataset;
  records: ExpenseRecord[];
  isDark: boolean;
  onToggleTheme: () => void;
  onBack: () => void;
  onSignOut: () => Promise<void>;
}

type ProfileTab = 'personal' | 'security' | 'preferences' | 'privacy';

export function AccountProfileScreen({
  currentUser,
  dataset,
  records,
  isDark,
  onToggleTheme,
  onBack,
  onSignOut,
}: AccountProfileScreenProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');

  // Personal data state
  const [displayName, setDisplayName] = useState(currentUser.displayName || '');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [photoURL, setPhotoURL] = useState(currentUser.photoURL || '');

  // Preferences state
  const [language, setLanguage] = useState('es');
  const [currency, setCurrency] = useState('COP');
  const [country, setCountry] = useState('Colombia');
  const [notifications, setNotifications] = useState(true);
  const [budgetAlerts, setBudgetAlerts] = useState(true);

  // Security state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status banners & modals
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Load additional user profile data from Firestore
    async function loadProfile() {
      try {
        const ref = doc(db, 'users', currentUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const d = snap.data();
          if (d.firstName) setFirstName(d.firstName);
          if (d.lastName) setLastName(d.lastName);
          if (d.phone) setPhone(d.phone);
          if (d.birthDate) setBirthDate(d.birthDate);
          if (d.currency) setCurrency(d.currency);
          if (d.language) setLanguage(d.language);
          if (d.country) setCountry(d.country);
          if (typeof d.notifications === 'boolean') setNotifications(d.notifications);
          if (typeof d.budgetAlerts === 'boolean') setBudgetAlerts(d.budgetAlerts);
          if (d.photoURL && !currentUser.photoURL) setPhotoURL(d.photoURL);
        }
      } catch (err) {
        console.error('Error loading profile:', err);
      }
    }
    void loadProfile();
  }, [currentUser.uid, currentUser.photoURL]);

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setStatusMessage({ text: 'La imagen es muy pesada (máximo 2 MB).', isError: true });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      setPhotoURL(res);
      try {
        await updateProfile(currentUser, { photoURL: res });
        const ref = doc(db, 'users', currentUser.uid);
        await setDoc(ref, { photoURL: res, updatedAt: new Date() }, { merge: true });
        setStatusMessage({ text: 'Fotografía de perfil actualizada correctamente.' });
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSavePersonal(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const trimmedName = displayName.trim() || currentUser.displayName || 'Usuario SAVO';
      await updateProfile(currentUser, { displayName: trimmedName });

      const ref = doc(db, 'users', currentUser.uid);
      await setDoc(
        ref,
        {
          displayName: trimmedName,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          birthDate,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      setStatusMessage({ text: 'Datos personales guardados correctamente.' });
    } catch (error) {
      setStatusMessage({
        text: error instanceof Error ? error.message : 'Error al guardar los datos.',
        isError: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSavePreferences(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const ref = doc(db, 'users', currentUser.uid);
      await setDoc(
        ref,
        {
          language,
          currency,
          country,
          notifications,
          budgetAlerts,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      setStatusMessage({ text: 'Preferencias guardadas correctamente.' });
    } catch (error) {
      setStatusMessage({
        text: error instanceof Error ? error.message : 'Error al guardar preferencias.',
        isError: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      setStatusMessage({ text: 'La nueva contraseña debe tener al menos 8 caracteres.', isError: true });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMessage({ text: 'Las contraseñas no coinciden.', isError: true });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      await updatePassword(currentUser, newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
      setStatusMessage({ text: 'Contraseña actualizada correctamente.' });
    } catch (error) {
      setStatusMessage({
        text: error instanceof Error ? error.message : 'Error al actualizar contraseña. Vuelve a iniciar sesión si es necesario.',
        isError: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSendResetEmail() {
    if (!currentUser.email) return;
    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      setStatusMessage({ text: `Enviamos un correo de restablecimiento a ${currentUser.email}.` });
    } catch (error) {
      setStatusMessage({
        text: error instanceof Error ? error.message : 'No se pudo enviar el correo de recuperación.',
        isError: true,
      });
    }
  }

  function handleDownloadExcel() {
    const headers = ['Fecha', 'Establecimiento', 'Categoría', 'Método de Pago', 'Descripción', 'Valor (COP)', 'Notas'];
    const rows = records.map(r => [
      r.fullDateLabel || r.dateLabel || '',
      `"${(r.establishment || '').replace(/"/g, '""')}"`,
      `"${(r.category || '').replace(/"/g, '""')}"`,
      `"${(r.paymentMethod || '').replace(/"/g, '""')}"`,
      `"${(r.description || '').replace(/"/g, '""')}"`,
      r.amount || 0,
      `"${(r.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `savo-reporte-gastos-${dataset.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ text: 'Reporte descargado exitosamente en formato Excel (CSV).' });
  }

  function handleDownloadPDF() {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setStatusMessage({ text: 'Por favor permite las ventanas emergentes para descargar el PDF.', isError: true });
      return;
    }

    const totalSpent = records.reduce((acc, r) => acc + (r.amount || 0), 0);

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Reporte Financiero SAVO - ${dataset.label}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; color: #1e293b; padding: 40px; margin: 0; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #176B4D; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: 800; color: #176B4D; letter-spacing: -0.05em; }
          .meta { font-size: 14px; color: #64748b; text-align: right; }
          .summary-card { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; margin-bottom: 30px; }
          .summary-card h3 { margin: 0 0 8px 0; font-size: 14px; color: #065f46; text-transform: uppercase; letter-spacing: 0.05em; }
          .summary-card p { margin: 0; font-size: 28px; font-weight: 700; color: #176B4D; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
          th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
          th { background: #f8fafc; font-weight: 600; color: #334155; }
          .text-right { text-align: right; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
          @media print {
            body { padding: 20px; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">SAVO Finanzas</div>
            <p style="margin: 4px 0 0 0; font-size: 14px; color: #64748b;">Reporte de Gastos y Movimientos</p>
          </div>
          <div class="meta">
            <strong>Usuario:</strong> ${currentUser.displayName || currentUser.email}<br>
            <strong>Período:</strong> ${dataset.label}<br>
            <strong>Fecha de emisión:</strong> ${new Date().toLocaleDateString('es-CO')}
          </div>
        </div>

        <div class="summary-card">
          <h3>Total Gastado en el Período (${dataset.label})</h3>
          <p>$ ${totalSpent.toLocaleString('es-CO')} COP</p>
          <p style="margin-top: 6px; font-size: 13px; color: #176B4D;">Total de transacciones registradas: ${records.length}</p>
        </div>

        <h3 style="font-size: 16px; font-weight: 700; margin-bottom: 12px;">Historial detallado de movimientos</h3>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Establecimiento</th>
              <th>Categoría</th>
              <th>Método</th>
              <th>Descripción</th>
              <th class="text-right">Valor (COP)</th>
            </tr>
          </thead>
          <tbody>
            ${records.map(r => `
              <tr>
                <td>${r.fullDateLabel || r.dateLabel || ''}</td>
                <td><strong>${r.establishment || 'N/D'}</strong></td>
                <td>${r.category || 'General'}</td>
                <td>${r.paymentMethod || 'Efectivo'}</td>
                <td>${r.description || '-'}</td>
                <td class="text-right" style="font-weight: 600; color: #176B4D;">$ ${(r.amount || 0).toLocaleString('es-CO')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          Generado de forma segura desde SAVO Finanzas · Todos los derechos reservados
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setStatusMessage({ text: 'Generando reporte en formato PDF...' });
  }

  async function handleConfirmDeleteAccount() {
    if (deleteConfirmationText !== 'ELIMINAR') {
      setStatusMessage({ text: 'Escribe ELIMINAR en mayúsculas para confirmar.', isError: true });
      return;
    }
    setIsSubmitting(true);
    try {
      await deleteUser(currentUser);
      await onSignOut();
    } catch (error) {
      setStatusMessage({
        text: error instanceof Error ? error.message : 'Error al eliminar cuenta. Vuelve a iniciar sesión e inténtalo nuevamente.',
        isError: true,
      });
      setIsSubmitting(false);
    }
  }

  const initials = (currentUser.displayName || currentUser.email || 'U')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 -ml-3 rounded-xl text-sm font-medium text-[#69756E] dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al dashboard</span>
        </button>

        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Mi Cuenta y Perfil
        </h1>
      </div>

      {statusMessage && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="status"
          className={`mb-6 p-4 rounded-xl border flex items-center gap-3 text-sm ${
            statusMessage.isError
              ? 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 text-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 text-emerald-950 dark:text-emerald-200'
          }`}
        >
          {statusMessage.isError ? (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#176B4D] dark:text-emerald-400 shrink-0" />
          )}
          <p className="flex-1 font-medium">{statusMessage.text}</p>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Tabs de navegación de perfil */}
      <div className="flex items-center gap-2 border-b border-[#E8EBE9] dark:border-emerald-950/80 mb-6 overflow-x-auto pb-px">
        {[
          { id: 'personal', label: 'Datos Personales', icon: UserIcon },
          { id: 'security', label: 'Seguridad', icon: Shield },
          { id: 'preferences', label: 'Preferencias', icon: Globe },
          { id: 'privacy', label: 'Privacidad y Datos', icon: Lock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ProfileTab)}
              className={`px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-[#176B4D] dark:border-emerald-400 text-[#176B4D] dark:text-emerald-400'
                  : 'border-transparent text-[#69756E] dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido por pestaña */}
      <div className="space-y-6">
        {activeTab === 'personal' && (
          <div className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Información de perfil
            </h2>
            <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
              Actualiza tu fotografía, nombre y datos personales de contacto.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100 dark:border-emerald-950/60">
              <div className="relative w-24 h-24 rounded-full overflow-hidden bg-emerald-100 dark:bg-emerald-900/60 border-2 border-emerald-500/30 flex items-center justify-center text-[#176B4D] dark:text-emerald-300 font-display text-2xl font-bold shrink-0 shadow-inner">
                {photoURL ? (
                  <img src={photoURL} alt="Perfil" className="w-full h-full object-cover" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              <div className="flex flex-col sm:items-start items-center text-center sm:text-left">
                <label className="px-4 py-2 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-xs">
                  <Camera className="w-4 h-4" />
                  <span>Subir fotografía</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                <p className="mt-2 text-xs text-slate-400 dark:text-[#69756E]">
                  Formatos permitidos JPG, PNG o WEBP. Máximo 2 MB.
                </p>
                {photoURL && (
                  <button
                    type="button"
                    onClick={async () => {
                      setPhotoURL('');
                      await updateProfile(currentUser, { photoURL: '' });
                      const ref = doc(db, 'users', currentUser.uid);
                      await setDoc(ref, { photoURL: '', updatedAt: new Date() }, { merge: true });
                      setStatusMessage({ text: 'Fotografía eliminada.' });
                    }}
                    className="mt-1 text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Eliminar fotografía actual
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleSavePersonal} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nombre para mostrar
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Tu nombre completo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Correo electrónico (verificado)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={currentUser.email || ''}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-100 dark:bg-[#0A110E] text-sm text-[#69756E] dark:text-slate-400 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nombre
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Tus apellidos"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Teléfono celular
                  </label>
                  <input
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+57 300 1234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Fecha de nacimiento
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D] cursor-pointer"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar cambios</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Seguridad de la contraseña
              </h2>
              <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
                Modifica tu contraseña o solicita un enlace de recuperación.
              </p>

              <form onSubmit={handleChangePassword} className="mt-6 space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nueva contraseña (mínimo 8 caracteres)
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:border-[#176B4D]"
                  />
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Actualizar contraseña</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSendResetEmail}
                    className="px-4 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#13201B] hover:bg-slate-50 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Enviar enlace por correo
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Estado de la sesión
              </h2>
              <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
                Tu sesión actual está protegida con cifrado de extremo a extremo mediante Firebase Auth.
              </p>
              <div className="mt-4 flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 text-xs font-semibold text-[#176B4D] dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sesión verificada y activa ({currentUser.email})</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'preferences' && (
          <div className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Preferencias y personalización
            </h2>
            <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
              Configura el aspecto visual, moneda y notificaciones.
            </p>

            <form onSubmit={handleSavePreferences} className="mt-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex items-center justify-between p-4 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/50 dark:bg-[#0D1613]">
                  <div>
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                      Modo oscuro / claro
                    </span>
                    <span className="text-xs text-[#69756E] dark:text-slate-400">
                      Cambia la apariencia visual de la plataforma
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="p-2.5 rounded-xl bg-white dark:bg-emerald-950 border border-[#E8EBE9] dark:border-emerald-800 text-slate-700 dark:text-emerald-300 cursor-pointer shadow-xs"
                  >
                    {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-600" />}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Moneda principal
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    <option value="COP">Peso Colombiano (COP $)</option>
                    <option value="USD">Dólar Estadounidense (USD $)</option>
                    <option value="EUR">Euro (EUR €)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Idioma
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    <option value="es">Español</option>
                    <option value="en">English (Inglés)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    País o Región
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                  >
                    <option value="Colombia">Colombia</option>
                    <option value="México">México</option>
                    <option value="Estados Unidos">Estados Unidos</option>
                    <option value="España">España</option>
                    <option value="Chile">Chile</option>
                    <option value="Argentina">Argentina</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-emerald-950/60">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={notifications}
                    onChange={(e) => setNotifications(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E8EBE9] text-[#176B4D] focus:ring-[#176B4D] accent-[#176B4D] cursor-pointer"
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Notificaciones de la plataforma
                    </span>
                    <span className="block text-xs text-[#69756E] dark:text-slate-400">
                      Recibe avisos sobre resúmenes mensuales y actividad del asistente IA.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={budgetAlerts}
                    onChange={(e) => setBudgetAlerts(e.target.checked)}
                    className="w-4 h-4 rounded border-[#E8EBE9] text-[#176B4D] focus:ring-[#176B4D] accent-[#176B4D] cursor-pointer"
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Alertas de límite de presupuesto
                    </span>
                    <span className="block text-xs text-[#69756E] dark:text-slate-400">
                      Avisar automáticamente cuando los gastos superen el 80% del presupuesto disponible.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar preferencias</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Privacidad y Exportación de Datos
              </h2>
              <p className="mt-1 text-sm text-[#69756E] dark:text-slate-400">
                Puedes descargar una copia completa de tus registros financieros y presupuestos almacenados en SAVO.
              </p>
              <div className="mt-6 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  className="px-5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#13201B] hover:bg-slate-50 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Download className="w-4 h-4 text-[#176B4D]" />
                  <span>Descargar en formato Excel (CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPDF}
                  className="px-5 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar Reporte en PDF</span>
                </button>
              </div>
            </div>

            <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-6 sm:p-8 shadow-xs">
              <h2 className="text-lg font-bold text-rose-800 dark:text-rose-200 tracking-tight">
                Zona de peligro · Eliminar cuenta
              </h2>
              <p className="mt-1 text-sm text-rose-700/80 dark:text-rose-300">
                Una vez elimines tu cuenta, todos tus presupuestos, gastos y datos personales serán eliminados permanentemente de nuestros servidores. Esta acción no se puede deshacer.
              </p>

              {!isDeletingAccount ? (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => setIsDeletingAccount(true)}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar mi cuenta permanentemente</span>
                  </button>
                </div>
              ) : (
                <div className="mt-6 p-4 rounded-xl bg-white dark:bg-[#111C18] border border-rose-300 dark:border-rose-800 space-y-4">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    Para confirmar, escribe la palabra <strong className="font-bold underline">ELIMINAR</strong> en el campo inferior:
                  </p>
                  <input
                    type="text"
                    value={deleteConfirmationText}
                    onChange={(e) => setDeleteConfirmationText(e.target.value)}
                    placeholder="Escribe ELIMINAR"
                    className="w-full max-w-sm px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-slate-50 dark:bg-black text-sm text-slate-900 dark:text-white"
                  />
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={isSubmitting || deleteConfirmationText !== 'ELIMINAR'}
                      onClick={handleConfirmDeleteAccount}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                    >
                      Sí, eliminar mi cuenta ahora
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeletingAccount(false);
                        setDeleteConfirmationText('');
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-emerald-950 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
