import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { KeyRound, RefreshCw } from 'lucide-react';
import { ApiError, apiRequest, type AuthUser } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

type Mode = 'otp' | 'login' | 'register' | 'forgot';

interface SendOtpResponse {
  ok: boolean;
  channel: 'email' | 'phone';
  identifier: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  deliveredVia: string;
  devOtp?: string;
}

export default function LoginPage() {
  const { showToast } = useToast();
  const { user, isAdmin, setAuthSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/shop';

  const [mode, setMode] = useState<Mode>('otp');
  const [identifier, setIdentifier] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [expiresLeft, setExpiresLeft] = useState(0);
  const [resendLeft, setResendLeft] = useState(0);
  const [expiresDeadline, setExpiresDeadline] = useState<number | null>(null);
  const [resendDeadline, setResendDeadline] = useState<number | null>(null);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && !isAdmin) {
      navigate(from, { replace: true });
    }
  }, [user, isAdmin, from, navigate]);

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

  const titles: Record<Mode, string> = {
    otp: otpSent ? 'Verify OTP' : 'Customer Sign In',
    login: 'Welcome Back',
    register: 'Create Account',
    forgot: 'Reset Password',
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const requestOtp = async () => {
    if (!identifier.trim()) {
      showToast('Enter your mobile number or email', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<SendOtpResponse>('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      setOtpSent(true);
      setOtpCode('');
      const timerStart = performance.now();
      setExpiresDeadline(timerStart + res.expiresInSeconds * 1000);
      setResendDeadline(timerStart + res.cooldownSeconds * 1000);
      setExpiresLeft(res.expiresInSeconds);
      setResendLeft(res.cooldownSeconds);
      setDevOtpHint(res.devOtp ?? null);
      showToast(
        res.channel === 'phone'
          ? 'OTP sent to your mobile number'
          : 'OTP sent to your email address'
      );
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to send OTP. Check that the API server and MongoDB are running.';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      await requestOtp();
      return;
    }
    const digits = otpCode.replace(/\D/g, '');
    if (digits.length !== 6) {
      showToast('Please enter the 6-digit OTP', 'error');
      return;
    }
    if (expiresLeft === 0) {
      showToast('OTP expired — please resend a new OTP', 'error');
      return;
    }
    setBusy(true);
    try {
      const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          otp: digits,
          full_name: fullName.trim() || undefined,
        }),
      });
      setAuthSession(data.token, data.user);
      showToast('Signed in successfully!');
      navigate(from, { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Could not verify OTP. Please try again.';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    if (mode === 'otp') {
      await handleOtpSubmit(e);
      return;
    }
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'forgot') {
      showToast('Use OTP Sign In or contact ragulmurugavel07@gmail.com / +91 98945 25130.', 'info');
      setMode('otp');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: normalizedEmail, password }),
        });
        setAuthSession(data.token, data.user);
        showToast('Welcome back!');
        navigate(from, { replace: true });
        return;
      }

      if (fullName.trim().length < 2) {
        showToast('Please enter your name', 'error');
        return;
      }
      if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
      }
      const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: normalizedEmail,
          phone: phone.trim() || undefined,
          password,
          full_name: fullName.trim(),
        }),
      });
      setAuthSession(data.token, data.user);
      showToast('Account created! You are now signed in.');
      navigate(from, { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach authentication service. Check that the API server and MongoDB are running.';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setOtpSent(false);
    setOtpCode('');
    setDevOtpHint(null);
  };

  return (
    <div className="min-h-[calc(100vh-100px)] bg-white px-4 py-8 sm:py-12">
      <Link to="/home" className="mx-auto flex w-fit items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#febd69] bg-[#232f3e] font-display text-xl text-[#febd69]">ॐ</span>
        <span className="font-display text-xl text-[#0f1111]">Clay Statues &amp; Idols</span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto mt-6 w-full max-w-[350px] rounded-lg border border-[#d5d9d9] p-5"
      >
        <h1 className="font-body text-[28px] leading-tight font-normal text-[#0f1111]">
          {mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Password assistance' : titles[mode]}
        </h1>

        {mode !== 'register' && mode !== 'forgot' && (
          <div className="mt-4 grid grid-cols-2 rounded-md border border-[#d5d9d9] p-1">
            <button
              type="button"
              onClick={() => switchMode('otp')}
              className={`rounded py-2 text-xs font-bold ${mode === 'otp' ? 'bg-[#f0f2f2] text-[#0f1111]' : 'text-[#007185]'}`}
            >
              OTP sign in
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded py-2 text-xs font-bold ${mode === 'login' ? 'bg-[#f0f2f2] text-[#0f1111]' : 'text-[#007185]'}`}
            >
              Password
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'otp' ? (
            <>
              {!otpSent ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0f1111]">Email or mobile number</label>
                    <input
                      className="auth-input h-8"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="10-digit mobile or you@example.com"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0f1111]">Full name <span className="font-normal text-[#565959]">(new account only)</span></label>
                    <input
                      className="auth-input h-8"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                </>
              ) : (
                <>
                  {devOtpHint && (
                    <div className="rounded border border-[#fcd200] bg-[#fffacd] px-3 py-2 text-xs text-[#0f1111]">
                      Local dev OTP (no SMTP/SMS gateway configured):{' '}
                      <strong className="font-extrabold tracking-widest text-clay-800">{devOtpHint}</strong>
                    </div>
                  )}
                  <div>
                    <label className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#0f1111]">
                      <span className="flex items-center gap-1.5">
                        <KeyRound size={13} /> 6-Digit OTP
                      </span>
                      <span className={`text-xs ${expiresLeft === 0 ? 'text-red-600' : 'text-earth-500'}`}>
                        {expiresLeft > 0 ? `Expires in ${formatTimer(expiresLeft)}` : 'OTP expired'}
                      </span>
                    </label>
                    <input
                      className="input-field auth-input h-12 text-center font-display text-2xl tracking-[0.45em]"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                      placeholder="000000"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      autoFocus
                      required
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
                      className="text-earth-600 hover:text-clay-700"
                    >
                      Change number / email
                    </button>
                    <button
                      type="button"
                      disabled={busy || resendLeft > 0}
                      onClick={() => void requestOtp()}
                      className="inline-flex items-center gap-1 text-clay-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RefreshCw size={12} />
                      {resendLeft > 0 ? `Resend in ${resendLeft}s` : 'Resend OTP'}
                    </button>
                  </div>
                </>
              )}
              <button type="submit" disabled={busy} className="h-9 w-full rounded-lg border border-[#a88734] bg-[#ffd814] text-xs font-bold shadow-sm hover:bg-[#f7ca00] disabled:opacity-60">
                {busy ? 'Please wait…' : otpSent ? 'Verify & Sign In' : 'Send OTP'}
              </button>
            </>
          ) : (
            <>
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold">Full name</label>
                    <input className="auth-input h-8" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-extrabold">Mobile number <span className="font-normal text-[#565959]">(optional)</span></label>
                    <input
                      className="auth-input h-8"
                      value={phone}
                      inputMode="numeric"
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="mb-1 block text-xs font-extrabold">{mode === 'login' ? 'Email or mobile phone number' : 'Email'}</label>
                <input
                  type={mode === 'login' ? 'text' : 'email'}
                  className="auth-input h-8"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'login' ? 'you@example.com or 10-digit mobile' : 'you@example.com'}
                  required
                />
              </div>
              {mode !== 'forgot' && (
                <div>
                  <label className="mb-1 block text-xs font-extrabold">Password</label>
                  <input type="password" className="auth-input h-8" value={password} onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Your password'} required minLength={6} />
                </div>
              )}

              <button type="submit" disabled={busy} className="h-9 w-full rounded-lg border border-[#a88734] bg-[#ffd814] text-xs font-bold shadow-sm hover:bg-[#f7ca00] disabled:opacity-60">
                {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Use OTP Sign In'}
              </button>
            </>
          )}
        </form>

        {mode !== 'register' && mode !== 'forgot' && (
          <div className="my-5 flex items-center gap-2 text-[11px] text-[#767676]">
            <span className="h-px flex-1 bg-[#e7e7e7]" />
            New to Clay Statues &amp; Idols?
            <span className="h-px flex-1 bg-[#e7e7e7]" />
          </div>
        )}

        {mode !== 'register' && mode !== 'forgot' && (
          <button
            type="button"
            onClick={() => switchMode('register')}
            className="h-9 w-full rounded-lg border border-[#d5d9d9] bg-[#f7fafa] text-xs font-bold text-[#0f1111] shadow-sm hover:bg-[#edf1f2]"
          >
            Create your Clay Statues &amp; Idols account
          </button>
        )}

        <div className="mt-5 space-y-2 text-center text-xs">
          {mode === 'login' && (
            <>
              <button onClick={() => switchMode('forgot')} className="text-[#0066c0] hover:text-[#c45500] hover:underline">Forgot password?</button>
            </>
          )}
          {mode === 'register' && (
            <p className="text-[#565959]">
              Already have an account?{' '}
              <button onClick={() => switchMode('login')} className="font-bold text-[#0066c0] hover:text-[#c45500] hover:underline">Sign in</button>
            </p>
          )}
          {mode === 'forgot' && (
            <button onClick={() => switchMode('otp')} className="font-bold text-[#0066c0] hover:underline">← Back to OTP sign in</button>
          )}
        </div>
      </motion.div>

      <div className="mx-auto mt-6 max-w-[350px] border-t border-[#ddd] pt-4 text-center text-[11px] text-[#767676]">
        <div className="flex justify-center gap-5">
          <Link to="/shop" className="text-[#0066c0] hover:underline">Continue shopping</Link>
          <Link to="/admin/login" className="text-[#0066c0] hover:underline">Admin sign in</Link>
          <Link to="/contact" className="text-[#0066c0] hover:underline">Need help?</Link>
        </div>
        <p className="mt-3">© 2026 Clay Statues &amp; Idols</p>
      </div>
    </div>
  );
}
