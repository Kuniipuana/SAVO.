import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  applyActionCode,
  AuthProvider,
  browserLocalPersistence,
  browserSessionPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
  verifyPasswordResetCode,
} from 'firebase/auth';
import {
  appleProvider,
  auth,
  googleProvider,
  microsoftProvider,
} from '../firebase';

type AuthMode = 'login' | 'register' | 'forgot-password' | 'reset-password';

interface AuthScreenProps {
  unverifiedUser: User | null;
  onUserVerified: () => Promise<void> | void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function SavoLogoMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      fill="none"
      className="w-9 h-9 shrink-0"
    >
      <circle
        cx="18"
        cy="18"
        r="18"
        className="fill-[#13593E] dark:fill-emerald-600"
      />
      <path
        d="M11.5 14.5C11.5 11.7386 13.7386 9.5 16.5 9.5C19.2614 9.5 21.5 11.7386 21.5 14.5V18.5C21.5 21.2614 19.2614 23.5 16.5 23.5C13.7386 23.5 11.5 21.2614 11.5 18.5V14.5Z"
        stroke="white"
        strokeWidth="2.3"
        transform="rotate(-25 16.5 16.5)"
      />
      <path
        d="M14.5 17.5C14.5 14.7386 16.7386 12.5 19.5 12.5C22.2614 12.5 24.5 14.7386 24.5 17.5V21.5C24.5 24.2614 22.2614 26.5 19.5 26.5C16.7386 26.5 14.5 24.2614 14.5 21.5V17.5Z"
        stroke="white"
        strokeWidth="2.3"
        strokeOpacity="0.9"
        transform="rotate(-25 19.5 19.5)"
      />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 21 21" className="w-4 h-4 shrink-0">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-4 h-4 shrink-0"
    >
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

function getFirebaseErrorMessage(
  error: unknown,
  providerLabel?: string
): string {
  const code = (error as { code?: string })?.code ?? '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo electrónico.';
    case 'auth/weak-password':
      return 'La contraseña es demasiado débil. Usa al menos 8 caracteres.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera unos minutos antes de volver a intentarlo.';
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de autenticación antes de completar el acceso.';
    case 'auth/popup-blocked':
      return 'Tu navegador bloqueó la ventana emergente. Habilita las ventanas emergentes para continuar.';
    case 'auth/cancelled-popup-request':
      return 'Se canceló la solicitud anterior. Intenta nuevamente.';
    case 'auth/account-exists-with-different-credential':
      return 'Este correo ya está registrado con otro método de acceso. Inicia sesión con ese proveedor.';
    case 'auth/operation-not-allowed':
      return providerLabel
        ? `El acceso con ${providerLabel} aún no está habilitado en Firebase Console > Authentication > Sign-in method.`
        : 'Este método de acceso aún no está habilitado en Firebase Console > Authentication > Sign-in method.';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Console > Authentication > Settings > Authorized domains.';
    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      return 'El enlace de verificación o recuperación ya expiró o fue utilizado. Solicita uno nuevo.';
    case 'auth/network-request-failed':
      return 'No hay conexión con el servicio de autenticación. Revisa tu red e intenta de nuevo.';
    default:
      return error instanceof Error
        ? error.message
        : 'Ocurrió un error al autenticar. Intenta nuevamente.';
  }
}

export function AuthScreen({
  unverifiedUser,
  onUserVerified,
  isDark,
  onToggleTheme,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeOAuthProvider, setActiveOAuthProvider] = useState<
    'google' | 'microsoft' | 'apple' | null
  >(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  // In-app password reset & email verification action code handling (?mode=...&oobCode=...)
  const [oobCode, setOobCode] = useState<string | null>(null);
  const [resetEmailLabel, setResetEmailLabel] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const actionMode = params.get('mode');
    const code = params.get('oobCode');
    if (!actionMode || !code) return;

    if (actionMode === 'verifyEmail') {
      setIsSubmitting(true);
      applyActionCode(auth, code)
        .then(async () => {
          if (auth.currentUser) {
            await auth.currentUser.reload();
            await onUserVerified();
          }
          setSuccessMsg(
            'Tu correo electrónico fue verificado correctamente. Ya puedes iniciar sesión.'
          );
          window.history.replaceState({}, '', window.location.pathname);
        })
        .catch((err) => {
          setErrorMsg(getFirebaseErrorMessage(err));
        })
        .finally(() => {
          setIsSubmitting(false);
        });
    } else if (actionMode === 'resetPassword') {
      setIsSubmitting(true);
      verifyPasswordResetCode(auth, code)
        .then((accountEmail) => {
          setOobCode(code);
          setResetEmailLabel(accountEmail);
          setMode('reset-password');
        })
        .catch((err) => {
          setErrorMsg(getFirebaseErrorMessage(err));
        })
        .finally(() => {
          setIsSubmitting(false);
        });
    }
  }, [onUserVerified]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  async function applySessionPersistence() {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  }

  async function handleOAuthSignIn(
    providerKey: 'google' | 'microsoft' | 'apple',
    provider: AuthProvider,
    providerLabel: string
  ) {
    if (isSubmitting || activeOAuthProvider) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setActiveOAuthProvider(providerKey);

    try {
      await applySessionPersistence();
      const result = await signInWithPopup(auth, provider);
      if (!result.user.emailVerified) {
        await sendEmailVerification(result.user);
        setSuccessMsg(
          'Hemos enviado un enlace de verificación a tu correo para completar el acceso.'
        );
      }
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error, providerLabel));
    } finally {
      setActiveOAuthProvider(null);
    }
  }

  async function handleLoginSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (!password) {
      setErrorMsg('Ingresa tu contraseña.');
      return;
    }

    setIsSubmitting(true);
    try {
      await applySessionPersistence();
      const credential = await signInWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );
      if (!credential.user.emailVerified) {
        setSuccessMsg(
          'Tu cuenta aún no está verificada. Revisa tu bandeja de entrada para activar el acceso.'
        );
      }
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error, 'Correo y contraseña'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegisterSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Ingresa tu nombre completo (mínimo 2 caracteres).');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMsg(
        'La contraseña debe combinar al menos una letra y un número.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden. Verifica ambos campos.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg(
        'Debes aceptar los términos y condiciones y la política de privacidad.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await applySessionPersistence();
      const credential = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );
      await updateProfile(credential.user, {
        displayName: trimmedName.slice(0, 80),
      });
      await sendEmailVerification(credential.user);
      setResendCooldown(30);
      setSuccessMsg(
        `Cuenta creada. Enviamos un correo de verificación a ${trimmedEmail}.`
      );
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error, 'Correo y contraseña'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleForgotPasswordSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Ingresa el correo electrónico de tu cuenta.');
      return;
    }

    setIsSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setSuccessMsg(
        `Si existe una cuenta para ${trimmedEmail}, recibirás un enlace para restablecer tu contraseña.`
      );
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResetPasswordSubmit(event: FormEvent) {
    event.preventDefault();
    if (!oobCode) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (password.length < 8) {
      setErrorMsg('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setOobCode(null);
      setResetEmailLabel(null);
      window.history.replaceState({}, '', window.location.pathname);
      setMode('login');
      setPassword('');
      setConfirmPassword('');
      setSuccessMsg(
        'Contraseña restablecida correctamente. Ya puedes iniciar sesión.'
      );
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCheckVerification() {
    if (!unverifiedUser || isSubmitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      await unverifiedUser.reload();
      if (auth.currentUser?.emailVerified) {
        await onUserVerified();
      } else {
        setErrorMsg(
          'Tu correo aún aparece como no verificado. Abre el enlace en tu bandeja de entrada o carpeta de spam.'
        );
      }
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (!unverifiedUser || resendCooldown > 0 || isSubmitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      await sendEmailVerification(unverifiedUser);
      setResendCooldown(30);
      setSuccessMsg(
        `Reenviamos el enlace de verificación a ${unverifiedUser.email}.`
      );
    } catch (error) {
      setErrorMsg(getFirebaseErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOutUnverified() {
    setErrorMsg(null);
    setSuccessMsg(null);
    await signOut(auth);
  }

  const isBusy = isSubmitting || activeOAuthProvider !== null;

  return (
    <div className="min-h-screen bg-[#F5F6F5] dark:bg-[#111C18] text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-200 px-4 py-6 sm:px-6 lg:px-8">
      {/* Barra superior minimalista con control de tema */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={
            isDark ? 'Modo oscuro (cambiar a claro)' : 'Modo claro (cambiar a oscuro)'
          }
          aria-pressed={isDark}
          className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 cursor-pointer shadow-xs ${
            isDark
              ? 'bg-emerald-950/80 border-emerald-800/80 text-emerald-300 hover:bg-emerald-900/70'
              : 'bg-amber-50 border-amber-200/80 text-amber-600 hover:bg-amber-100'
          }`}
        >
          {isDark ? (
            <Moon className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Sun className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Contenedor central de autenticación */}
      <main className="w-full max-w-[460px] mx-auto my-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="bg-white dark:bg-[#111C18] border border-[#E8EBE9]/80 dark:border-emerald-950/70 rounded-2xl p-6 sm:p-8 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] dark:shadow-none"
        >
          {/* Logotipo SAVO en la parte superior */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-2.5">
              <SavoLogoMark />
              <span className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                SAVO
                <span className="text-[#176B4D] dark:text-emerald-400">.</span>
              </span>
            </div>

            {unverifiedUser ? (
              <>
                <div className="mt-5 w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-[#176B4D] dark:text-emerald-400 flex items-center justify-center">
                  <MailCheck className="w-6 h-6" aria-hidden="true" />
                </div>
                <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Verifica tu correo electrónico
                </h1>
                <p className="mt-1.5 text-sm text-[#69756E] dark:text-slate-400">
                  Enviamos un enlace de confirmación a{' '}
                  <strong className="font-semibold text-slate-800 dark:text-slate-200">
                    {unverifiedUser.email}
                  </strong>
                </p>
              </>
            ) : mode === 'login' ? (
              <>
                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Bienvenido de nuevo
                </h1>
                <p className="mt-1.5 text-sm text-[#69756E] dark:text-slate-400">
                  Organiza tu dinero, alcanza tus objetivos
                </p>
              </>
            ) : mode === 'register' ? (
              <>
                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Crea tu cuenta
                </h1>
                <p className="mt-1.5 text-sm text-[#69756E] dark:text-slate-400">
                  Empieza a tomar el control de tus finanzas
                </p>
              </>
            ) : mode === 'forgot-password' ? (
              <>
                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Recupera tu contraseña
                </h1>
                <p className="mt-1.5 text-sm text-[#69756E] dark:text-slate-400">
                  Te enviaremos un enlace seguro para restablecer tu acceso
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Restablecer contraseña
                </h1>
                <p className="mt-1.5 text-sm text-[#69756E] dark:text-slate-400">
                  {resetEmailLabel
                    ? `Define una nueva contraseña para ${resetEmailLabel}`
                    : 'Ingresa tu nueva contraseña segura'}
                </p>
              </>
            )}
          </div>

          {/* Mensajes de error y confirmación */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-xs sm:text-sm text-rose-700 dark:text-rose-200"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 text-xs sm:text-sm text-[#176B4D] dark:text-emerald-200"
            >
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5 text-[#176B4D] dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Vista de verificación de correo */}
          {unverifiedUser ? (
            <div className="mt-6 space-y-3">
              <p className="text-xs text-[#69756E] dark:text-slate-400 text-center leading-relaxed">
                Por seguridad, debes confirmar tu correo antes de acceder a tu presupuesto personal. Una vez hagas clic en el enlace recibido, presiona el botón inferior.
              </p>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleCheckVerification}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-xs"
              >
                {isSubmitting ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Ya verifiqué mi correo</span>
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || isSubmitting}
                onClick={handleResendVerification}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#13201B] hover:bg-slate-50 dark:hover:bg-emerald-950/50 disabled:opacity-55 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>
                  {resendCooldown > 0
                    ? `Reenviar correo (${resendCooldown}s)`
                    : 'Reenviar correo de verificación'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSignOutUnverified}
                className="w-full py-2 text-xs font-medium text-[#69756E] dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                Usar otra cuenta o cerrar sesión
              </button>
            </div>
          ) : mode === 'forgot-password' ? (
            <form
              onSubmit={handleForgotPasswordSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    disabled={isBusy}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-xs"
              >
                {isSubmitting && (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>Enviar enlace de recuperación</span>
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full py-2 text-xs font-semibold text-[#69756E] dark:text-slate-300 hover:text-[#176B4D] dark:hover:text-emerald-400 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Volver a iniciar sesión</span>
              </button>
            </form>
          ) : mode === 'reset-password' ? (
            <form
              onSubmit={handleResetPasswordSubmit}
              noValidate
              className="mt-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Nueva contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    disabled={isBusy}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#69756E] dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite tu nueva contraseña"
                    disabled={isBusy}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar confirmación'
                        : 'Mostrar confirmación'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#69756E] dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-xs"
              >
                {isSubmitting && (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>Guardar nueva contraseña</span>
              </button>
            </form>
          ) : (
            <>
              {/* Autenticación externa: Google, Microsoft y Apple */}
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    handleOAuthSignIn('google', googleProvider, 'Google')
                  }
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#13201B] hover:bg-slate-50 dark:hover:bg-emerald-950/50 disabled:opacity-60 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  {activeOAuthProvider === 'google' ? (
                    <Loader2
                      className="w-4 h-4 animate-spin text-[#176B4D]"
                      aria-hidden="true"
                    />
                  ) : (
                    <GoogleIcon />
                  )}
                  <span>Continuar con Google</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    handleOAuthSignIn(
                      'microsoft',
                      microsoftProvider,
                      'Microsoft'
                    )
                  }
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#13201B] hover:bg-slate-50 dark:hover:bg-emerald-950/50 disabled:opacity-60 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  {activeOAuthProvider === 'microsoft' ? (
                    <Loader2
                      className="w-4 h-4 animate-spin text-[#176B4D]"
                      aria-hidden="true"
                    />
                  ) : (
                    <MicrosoftIcon />
                  )}
                  <span>Continuar con Microsoft</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    handleOAuthSignIn('apple', appleProvider, 'Apple')
                  }
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-white dark:bg-[#13201B] hover:bg-slate-50 dark:hover:bg-emerald-950/50 disabled:opacity-60 text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  {activeOAuthProvider === 'apple' ? (
                    <Loader2
                      className="w-4 h-4 animate-spin text-[#176B4D]"
                      aria-hidden="true"
                    />
                  ) : (
                    <AppleIcon />
                  )}
                  <span>Continuar con Apple</span>
                </button>
              </div>

              {/* Separador visual */}
              <div className="relative my-6 flex items-center">
                <div className="flex-1 border-t border-[#E8EBE9] dark:border-emerald-950/70" />
                <span className="px-3 text-xs font-medium text-slate-400 dark:text-slate-400 text-center">
                  O continúa con tu correo electrónico
                </span>
                <div className="flex-1 border-t border-[#E8EBE9] dark:border-emerald-950/70" />
              </div>

              {mode === 'login' ? (
                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Correo electrónico
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        disabled={isBusy}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        disabled={isBusy}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? 'Ocultar contraseña'
                            : 'Mostrar contraseña'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#69756E] dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <label className="inline-flex items-center gap-2 text-xs text-[#69756E] dark:text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-[#E8EBE9] dark:border-emerald-800 text-[#176B4D] focus:ring-[#176B4D] accent-[#176B4D] cursor-pointer"
                      />
                      <span>Recordarme</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => switchMode('forgot-password')}
                      className="text-xs font-semibold text-[#176B4D] dark:text-emerald-400 hover:text-[#13593E] dark:hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    {isSubmitting && (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>Iniciar sesión</span>
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={handleRegisterSubmit}
                  noValidate
                  className="space-y-4"
                >
                  <div>
                    <label
                      htmlFor="register-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Nombre completo
                    </label>
                    <div className="relative">
                      <UserIcon
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="register-name"
                        type="text"
                        autoComplete="name"
                        maxLength={80}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ej. Laura Gómez"
                        disabled={isBusy}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-email"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Correo electrónico
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="register-email"
                        type="email"
                        autoComplete="email"
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nombre@correo.com"
                        disabled={isBusy}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="register-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 8 caracteres (letras y números)"
                        disabled={isBusy}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? 'Ocultar contraseña'
                            : 'Mostrar contraseña'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#69756E] dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-confirm-password"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Confirmar contraseña
                    </label>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="register-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repite tu contraseña"
                        disabled={isBusy}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-emerald-900/70 bg-slate-50/70 dark:bg-[#0D1613] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-emerald-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? 'Ocultar confirmación'
                            : 'Mostrar confirmación'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#69756E] dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-[#69756E] dark:text-slate-300 cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-[#E8EBE9] dark:border-emerald-800 text-[#176B4D] focus:ring-[#176B4D] accent-[#176B4D] cursor-pointer shrink-0"
                    />
                    <span className="leading-relaxed">
                      Acepto los{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setIsTermsModalOpen(true);
                        }}
                        className="font-semibold text-[#176B4D] dark:text-emerald-400 underline underline-offset-2 hover:text-[#13593E] cursor-pointer"
                      >
                        términos y condiciones y política de privacidad
                      </button>
                      .
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    {isSubmitting && (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>Crear cuenta</span>
                  </button>
                </form>
              )}

              {/* Cambio rápido entre Iniciar sesión y Crear cuenta */}
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-emerald-950/60 text-center text-xs sm:text-sm text-[#69756E] dark:text-slate-400">
                {mode === 'login' ? (
                  <>
                    ¿Aún no tienes cuenta?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-semibold text-[#176B4D] dark:text-emerald-400 hover:text-[#13593E] dark:hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      Crear cuenta
                    </button>
                  </>
                ) : (
                  <>
                    ¿Ya tienes una cuenta?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-[#176B4D] dark:text-emerald-400 hover:text-[#13593E] dark:hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      Iniciar sesión
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </motion.div>
      </main>

      <footer className="w-full max-w-5xl mx-auto text-center text-xs text-slate-400 dark:text-slate-400">
        SAVO · Plataforma de gestión de presupuestos y finanzas personales
      </footer>

      {/* Modal de Términos y Privacidad */}
      {isTermsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 dark:bg-black/65 backdrop-blur-[2px]"
          onClick={() => setIsTermsModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="terminos-modal-heading"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-emerald-950/80 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-emerald-950/60">
              <h2
                id="terminos-modal-heading"
                className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Términos y Política de Privacidad
              </h2>
              <button
                type="button"
                onClick={() => setIsTermsModalOpen(false)}
                aria-label="Cerrar"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs sm:text-sm text-[#69756E] dark:text-slate-300 leading-relaxed">
              <p>
                Tu información financiera en SAVO es estrictamente privada y solo tú puedes consultarla y administrarla mediante tu cuenta verificada.
              </p>
              <p>
                Las credenciales se protegen mediante los estándares de autenticación segura de Firebase Auth; nunca almacenamos contraseñas en texto plano.
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setIsTermsModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Aceptar y continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
