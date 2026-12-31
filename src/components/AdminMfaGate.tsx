import { ReactNode, useEffect, useState } from 'react';
import { ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../services/supabase';

// Set VITE_REQUIRE_ADMIN_MFA=true AFTER enrolling your authenticator app.
// Default (unset/false): shows a reminder banner but never blocks — zero lockout risk.
const ENFORCE = import.meta.env.VITE_REQUIRE_ADMIN_MFA === 'true';

type Stage = 'checking' | 'ok' | 'needed' | 'enrolling' | 'verifying' | 'error';

/**
 * Extra lock for /admin routes: requires a TOTP authenticator-app factor.
 * Non-blocking by default (reminder banner). Set VITE_REQUIRE_ADMIN_MFA=true
 * to enforce once the owner has enrolled.
 */
export default function AdminMfaGate({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<Stage>('checking');
  const [factorId, setFactorId] = useState<string | null>(null);
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Enforced MFA + no backend = fail closed. Soft mode stays open.
      if (ENFORCE) { setError('Admin verification is unavailable. Check Supabase configuration.'); setStage('error'); }
      else setStage('ok');
      return;
    }
    (async () => {
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (error) throw error;
        const verified = data?.totp?.find((f) => f.status === 'verified') ?? null;
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (verified && aal?.currentLevel === 'aal2') {
          setStage('ok');
        } else if (verified) {
          // Enrolled but this session isn't MFA-verified yet → verify below.
          setFactorId(verified.id);
          setStage('verifying');
        } else {
          setStage('needed');
        }
      } catch {
        // Enforced mode fails closed; soft mode never locks the owner out.
        if (ENFORCE) { setError('Admin verification is unavailable. Try again shortly.'); setStage('error'); }
        else setStage('ok');
      }
    })();
  }, []);

  const startEnroll = async () => {
    setError(''); setBusy(true);
    try {
      // Clear stale unverified factors from earlier attempts (they block re-enroll).
      const { data: existing } = await supabase.auth.mfa.listFactors();
      for (const f of existing?.all ?? []) {
        if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Atelier owner' });
      if (error) throw error;
      setFactorId(data.id);
      setSecret(data.totp.secret);
      setStage('enrolling');
    } catch (e: any) {
      setError(e.message || 'Enrollment failed.');
      setStage('needed');
    } finally { setBusy(false); }
  };

  const confirmEnroll = async () => {
    if (!factorId || code.trim().length < 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setError(''); setBusy(true);
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;
      const { error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (error) throw error;
      await supabase.auth.refreshSession();
      window.location.assign('/admin');
      return;
    } catch (e: any) {
      setError(e.message || 'Verification failed. Try again.');
    } finally { setBusy(false); }
  };

  const verifySession = async () => {
    if (!factorId || code.trim().length < 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setError('');
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;
      const { error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (error) throw error;
      await supabase.auth.refreshSession();
      window.location.assign('/admin');
      return;
    } catch (e: any) {
      setError(e.message || 'Verification failed. Try again.');
    }
  };

  if (stage === 'checking') {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-terracotta-dark animate-spin" />
      </div>
    );
  }

  if (stage === 'ok') return <>{children}</>;

  // Soft mode: reminder banner, never blocks.
  if (stage === 'needed' && !ENFORCE) {
    return (
      <>
        <div className="bg-onyx text-bone px-6 py-3 flex items-center justify-center gap-3 text-center">
          <ShieldAlert className="w-4 h-4 text-terracotta-dark shrink-0" />
          <p className="font-label text-xs tracking-[0.2em] uppercase">
            Owner tip: protect the atelier — enroll an authenticator app below, then set VITE_REQUIRE_ADMIN_MFA=true
          </p>
          <button
            onClick={startEnroll}
            className="font-label text-xs tracking-[0.2em] uppercase text-terracotta-dark hover:text-terracotta-light underline underline-offset-4 shrink-0"
          >
            Enroll now
          </button>
        </div>
        {children}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center px-6 py-20">
      <div className="max-w-md w-full bg-ivory border border-stone-200 p-10 text-center">
        <ShieldCheck className="w-10 h-10 text-terracotta-dark mx-auto mb-6" />
        <h1 className="font-heading text-2xl text-stone-800 uppercase tracking-widest mb-2">
          {stage === 'enrolling' ? 'Link authenticator' : 'Owner verification'}
        </h1>
        <div className="w-12 h-px bg-terracotta mx-auto mb-6" />
        {stage === 'needed' && (
          <>
            <p className="font-body text-stone-600 text-sm leading-relaxed mb-8">
              This area requires a second factor. Link Google Authenticator (or any TOTP app) once — it takes a minute.
            </p>
            <button onClick={startEnroll} className="btn-luxury w-full">Start enrollment</button>
          </>
        )}
        {stage === 'enrolling' && (
          <>
            <p className="font-body text-stone-600 text-sm leading-relaxed mb-4">
              In your authenticator app choose <strong>Enter a setup key</strong> and type:
            </p>
            <p className="font-mono text-sm bg-stone-100 border border-stone-200 px-4 py-3 mb-4 break-all select-all">{secret}</p>
            <p className="font-body text-stone-500 text-xs mb-6">Account: Riman Fashion (owner)</p>
            <CodeInput code={code} setCode={setCode} />
            {error && <p role="alert" className="text-sm font-bold text-red-700 bg-red-50 border border-red-200 px-4 py-3 mt-4">{error}</p>}
            <button onClick={confirmEnroll} disabled={busy} className="btn-luxury w-full mt-6 disabled:opacity-60">{busy ? 'Verifying…' : 'Verify & finish'}</button>
          </>
        )}
        {(stage === 'verifying' || stage === 'error') && (
          <>
            <p className="font-body text-stone-600 text-sm leading-relaxed mb-6">
              Enter the current 6-digit code from your authenticator app.
            </p>
            <CodeInput code={code} setCode={setCode} />
            {error && <p role="alert" className="text-sm font-bold text-red-700 bg-red-50 border border-red-200 px-4 py-3 mt-4">{error}</p>}
            <button onClick={verifySession} className="btn-luxury w-full mt-6">Verify</button>
          </>
        )}
      </div>
    </div>
  );
}

function CodeInput({ code, setCode }: { code: string; setCode: (v: string) => void }) {
  return (
    <input
      value={code}
      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="000000"
      className="w-full text-center font-mono text-2xl tracking-[0.5em] bg-stone-50 border border-stone-200 px-4 py-4 outline-none focus:border-terracotta transition-colors"
    />
  );
}
