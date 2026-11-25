import React, { useState } from 'react';
import {
  signInWithGoogle,
  signInWithApple,
  SocialAuthResult,
  SocialProviderId,
} from '../firebase';

interface SocialLoginSectionProps {
  onAuthSuccess: (result: SocialAuthResult) => Promise<void> | void;
}

const getFriendlyAuthError = (error: unknown, provider: SocialProviderId): string => {
  const code = (error as { code?: string })?.code || '';
  const providerLabel = provider === 'google.com' ? 'Google' : 'Apple';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return `Se cerró la ventana de acceso con ${providerLabel} antes de completar el inicio de sesión.`;
  }
  if (code === 'auth/popup-blocked') {
    return `Tu navegador bloqueó la ventana emergente de ${providerLabel}. Permite las ventanas emergentes e inténtalo de nuevo.`;
  }
  if (code === 'auth/operation-not-allowed') {
    if (provider === 'apple.com') {
      return 'El inicio de sesión con Apple debe habilitarse en Firebase Console (Authentication → Sign-in method → Apple) con tus credenciales de Apple Developer.';
    }
    return `El proveedor de acceso ${providerLabel} no está habilitado en la configuración de autenticación.`;
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Este dominio aún no está autorizado en Firebase Authentication. Añádelo en Authorized domains en Firebase Console.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'Ya existe una cuenta registrada con este correo usando otro método de acceso.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Error de conexión al intentar iniciar sesión. Comprueba tu conexión a internet e inténtalo de nuevo.';
  }
  return `No se pudo completar el inicio de sesión con ${providerLabel}. Inténtalo de nuevo.`;
};

export default function SocialLoginSection({ onAuthSuccess }: SocialLoginSectionProps) {
  const [loadingProvider, setLoadingProvider] = useState<SocialProviderId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSocialSignIn = async (provider: SocialProviderId) => {
    setErrorMessage(null);
    setLoadingProvider(provider);
    try {
      const result =
        provider === 'google.com' ? await signInWithGoogle() : await signInWithApple();
      await onAuthSuccess(result);
    } catch (error) {
      setErrorMessage(getFriendlyAuthError(error, provider));
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <div className="pt-3 mt-1 border-t border-slate-100 space-y-3 font-sans">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-slate-200/80" />
        </div>
        <span className="relative bg-white px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          O continúa con
        </span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-[11px] leading-relaxed text-rose-800 text-left flex items-start justify-between gap-2"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-400 hover:text-rose-700 font-bold text-xs leading-none shrink-0 cursor-pointer"
            aria-label="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => handleSocialSignIn('google.com')}
          className="flex items-center justify-center gap-2.5 w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-[#fdf2f8] text-slate-800 border border-slate-200 hover:border-[#f472b6] font-bold text-xs shadow-2xs hover:shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loadingProvider === 'google.com' ? (
            <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-rose-500 animate-spin" />
          ) : (
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
          )}
          <span>{loadingProvider === 'google.com' ? 'Conectando...' : 'Google'}</span>
        </button>

        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => handleSocialSignIn('apple.com')}
          className="flex items-center justify-center gap-2.5 w-full py-2.5 px-3.5 rounded-xl bg-slate-950 hover:bg-black text-white border border-slate-900 font-bold text-xs shadow-2xs hover:shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loadingProvider === 'apple.com' ? (
            <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : (
            <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
          )}
          <span>{loadingProvider === 'apple.com' ? 'Conectando...' : 'Apple'}</span>
        </button>
      </div>
    </div>
  );
}
