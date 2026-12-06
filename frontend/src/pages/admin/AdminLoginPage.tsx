import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { ApiError, apiRequest, type AuthUser } from '@/lib/api';
import { ADMIN_EMAILS, useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export default function AdminLoginPage() {
  const { showToast } = useToast();
  const { user, isAdmin, setAuthSession } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [expiresLeft, setExpiresLeft] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [expiresDeadline, setExpiresDeadline] = useState<number | null>(null);
  const [resendDeadline, setResendDeadline] = useState<number | null>(null);
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [user, isAdmin, navigate]);

  useEffect(() => {
    Promise.all([
      apiRequest<{ ok: boolean; db: string }>('/api/health').catch(() => null),
      apiRequest<{ hasAdmin: boolean }>('/api/auth/admin-status').catch(() => null),
    ]).then(([health, status]) => {
      if (!health || health.db !== 'connected') {
        setDbError('MongoDB is not connected. Make sure your local MongoDB server is running on mongodb://127.0.0.1:27017.');
      } else {
        setDbError(null);
      }
      if (status) {
        setHasAdmin(status.hasAdmin);
      }
    });
  }, []);

  useEffect(() => {
    if (!otpSent || expiresDeadline === null || resendDeadline === null) return;
    const updateTimers = () => {
      const now = performance.now();
      setExpiresLeft(Math.max(0, Math.ceil((expiresDeadline - now) / 1000)));
      setResendLeft(Math.max(0, Math.ceil((resendDeadline - now) / 1000)));
    };
    updateTimers();
    const timer = window.setInterval(updateTimers, 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, expiresDeadline, resendDeadline]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const requestOtp = async () => {
    if (!identifier.trim()) {
      showToast('Enter the authorized admin email or mobile number', 'error');
      return;
    }
    setBusy(true);
    try {
      const data = await apiRequest<{
        channel: 'email' | 'phone';
        expiresInSeconds: number;
        cooldownSeconds: number;
        devOtp?: string;
      }>('/api/auth/admin-send-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      setOtpSent(true);
      setOtpCode('');
      const timerStart = performance.now();
      setExpiresDeadline(timerStart + data.expiresInSeconds * 1000);
      setResendDeadline(timerStart + data.cooldownSeconds * 1000);
      setExpiresLeft(data.expiresInSeconds);
      setResendLeft(data.cooldownSeconds);
      setDevOtpHint(data.devOtp ?? null);
      showToast(data.channel === 'phone' ? 'OTP sent to the admin mobile number' : 'OTP sent to the admin email');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not send admin OTP', 'error');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    if (!otpSent) return;
    if (otpCode.replace(/\D/g, '').length !== 6) {
      showToast('Please enter the 6-digit OTP', 'error');
      return;
    }
    if (expiresLeft === 0) {
      showToast('OTP expired — please resend a new OTP', 'error');
      return;
    }
    setBusy(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/admin-verify-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), otp: otpCode }),
      });
      setAuthSession(data.token, data.user);
      showToast('Admin signed in! Opening console…');
      navigate('/admin', { replace: true });
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not verify admin OTP', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = identifier.trim().toLowerCase();
    if (!ADMIN_EMAILS.includes(normalized)) {
      showToast('This login is for the admin account only', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }

    setBusy(true);
    try {
      const endpoint = hasAdmin === false ? '/api/auth/admin-setup' : '/api/auth/admin-login';
      const data = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: normalized, password }),
      });
      setAuthSession(data.token, data.user);
      showToast(hasAdmin === false ? 'Admin account created! Opening console…' : 'Signed in! Opening console…');
      navigate('/admin', { replace: true });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach the backend server. Start the API server and MongoDB.';
      showToast(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'auth-input h-9';

  return (
    <div className="min-h-screen bg-white px-4 py-8 sm:py-12">
      <Link to="/home" className="mx-auto flex w-fit items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#febd69] bg-[#232f3e] font-display text-xl text-[#febd69]">ॐ</span>
        <span className="font-display text-xl text-[#0f1111]">Clay Statues &amp; Idols</span>
      </Link>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-6 w-full max-w-[350px] rounded-lg border border-[#d5d9d9] p-5">
        {dbError && (
          <div className="mb-4 rounded border border-[#dbaaaa] bg-[#fff6f6] px-3 py-2 text-xs leading-relaxed text-[#c40000]">
            {dbError}
          </div>
        )}

        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-[#232f3e]" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#565959]">Admin portal</span>
          </div>
          <h1 className="mt-2 font-body text-[28px] leading-tight font-normal text-[#0f1111]">Sign in</h1>
          <p className="mt-1 text-xs leading-relaxed text-[#565959]">
            {hasAdmin === false
              ? 'First-time setup: enter your admin email and password to create the MongoDB admin account.'
              : 'Sign in with your admin password or a one-time OTP.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-[#0f1111]">
              <Mail size={13} /> Admin email or mobile
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Admin email or 10-digit mobile"
              autoComplete="username"
              className={inputClass}
              disabled={otpSent}
              required
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-[#0f1111]">
              <Lock size={13} /> Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your admin password"
              autoComplete="current-password"
              className={inputClass}
              required
              minLength={6}
            />
          </div>

          {otpSent && (
            <>
              {devOtpHint && (
                <div className="rounded border border-[#fcd200] bg-[#fffacd] px-3 py-2 text-xs text-[#0f1111]">
                  Local dev OTP (no SMTP/SMS gateway configured):{' '}
                  <strong className="text-base tracking-widest">{devOtpHint}</strong>
                </div>
              )}
              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#0f1111]">
                  <span className="flex items-center gap-1.5"><KeyRound size={13} /> 6-Digit OTP</span>
                  <span className={expiresLeft === 0 ? 'text-red-600' : 'text-[#565959]'}>
                    {expiresLeft > 0 ? formatTimer(expiresLeft) : 'Expired'}
                  </span>
                </label>
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  placeholder="000000"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className={`${inputClass} text-center font-display text-2xl tracking-[0.45em]`}
                  autoFocus
                />
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setDevOtpHint(null);
                  }}
                  className="text-[#0066c0] hover:text-[#c45500] hover:underline"
                >
                  Change email / number
                </button>
                <button
                  type="button"
                  disabled={busy || resendLeft > 0}
                  onClick={() => void requestOtp()}
                  className="inline-flex items-center gap-1 text-[#0066c0] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw size={12} />
                  {resendLeft > 0 ? `Resend in ${resendLeft}s` : 'Resend OTP'}
                </button>
              </div>
            </>
          )}

          <button type="submit" disabled={busy} className="h-9 w-full rounded-lg border border-[#a88734] bg-[#ffd814] text-xs font-bold text-[#0f1111] shadow-sm hover:bg-[#f7ca00] disabled:opacity-60">
            {busy ? 'Please wait…' : hasAdmin === false ? 'Create Admin & Sign In' : 'Sign in with Password'}
          </button>

          {hasAdmin !== false && (
            otpSent ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void verifyOtp()}
                className="h-9 w-full rounded-lg border border-[#d5d9d9] bg-[#f7fafa] text-xs font-bold text-[#0f1111] hover:bg-[#edf1f2] disabled:opacity-60"
              >
                {busy ? 'Please wait…' : 'Verify OTP & Sign In'}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void requestOtp()}
                className="h-9 w-full rounded-lg border border-[#d5d9d9] bg-[#f7fafa] text-xs font-bold text-[#0f1111] hover:bg-[#edf1f2] disabled:opacity-60"
              >
                {busy ? 'Please wait…' : 'Send OTP instead'}
              </button>
            )
          )}
        </form>

        <div className="mt-5 border-t border-[#ddd] pt-4 text-center">
          <Link to="/home" className="inline-flex items-center gap-1.5 text-xs text-[#0066c0] hover:text-[#c45500] hover:underline">
            <ArrowLeft size={13} /> Back to customer store
          </Link>
        </div>
      </motion.div>
      <p className="mx-auto mt-6 max-w-[350px] border-t border-[#ddd] pt-4 text-center text-[11px] text-[#767676]">
        © 2026 Clay Statues &amp; Idols · Secure Admin Access
      </p>
    </div>
  );
}
