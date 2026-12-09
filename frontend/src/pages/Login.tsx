import { ClipboardEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorText, OtpChallenge, useAuth } from '../context/Auth';
import './Auth.css';

export default function Login({ initialSignup = false }: { initialSignup?: boolean }) {
  const { user, loading, login, register, verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSignup, setIsSignup] = useState(initialSignup || location.pathname === '/register');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // OTP state (matches OTP Embossed Form video)
  const [otpChallenge, setOtpChallenge] = useState<OtpChallenge | null>(null);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [shake, setShake] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const from = (location.state as { from?: string } | null)?.from || '/';

  useEffect(() => {
    setIsSignup(initialSignup || location.pathname === '/register');
    setError('');
  }, [initialSignup, location.pathname]);

  useEffect(() => {
    if (!otpChallenge || countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpChallenge, countdown]);

  useEffect(() => {
    if (otpChallenge && !verifiedSuccess) {
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    }
  }, [otpChallenge, verifiedSuccess]);

  if (!loading && user && !verifiedSuccess) return <Navigate to={from} replace />;

  function switchView(signup: boolean) {
    setError('');
    setIsSignup(signup);
  }

  async function onSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const challenge = await login(String(f.get('email')), String(f.get('password')));
      if (challenge) {
        setOtpChallenge(challenge);
        setCountdown(challenge.resendInSeconds);
        setDigits(['', '', '', '', '', '']);
        return;
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function onSignUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const phone = String(f.get('phone') || '').trim();
    setBusy(true);
    setError('');
    try {
      const challenge = await register({
        name: String(f.get('name')),
        email: String(f.get('email')),
        phone: phone || undefined,
        password: String(f.get('password')),
      });
      setOtpChallenge(challenge);
      setCountdown(challenge.resendInSeconds);
      setDigits(['', '', '', '', '', '']);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function handleDigitChange(index: number, val: string) {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setOtpError('');
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    setOtpError('');
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (!otpChallenge) return;
    const code = digits.join('');
    if (code.length < 6) {
      setOtpError('Please enter all 6 digits.');
      setShake(true);
      setTimeout(() => setShake(false), 450);
      return;
    }
    setBusy(true);
    setOtpError('');
    try {
      await verifyOtp(otpChallenge.email, code);
      setVerifiedSuccess(true);
      setTimeout(() => navigate(from, { replace: true }), 1600);
    } catch (err) {
      setOtpError(errorText(err) || 'Invalid OTP. Please try again.');
      setShake(true);
      setTimeout(() => setShake(false), 450);
    } finally {
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    if (!otpChallenge || countdown > 0) return;
    setOtpError('');
    try {
      const res = await resendOtp(otpChallenge.email);
      setOtpChallenge((prev) => (prev ? { ...prev, devOtp: res.devOtp } : prev));
      setCountdown(res.resendInSeconds);
      setDigits(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } catch (err) {
      setOtpError(errorText(err));
    }
  }

  function fillDemoOtp() {
    if (!otpChallenge?.devOtp) return;
    setDigits(otpChallenge.devOtp.split('').slice(0, 6));
    setOtpError('');
  }

  return (
    <div className="auth20-page">
      {otpChallenge ? (
        <div className="otp-embossed-card" role="region" aria-label="OTP Verification">
          {verifiedSuccess ? (
            <div>
              <div className="otp-success-circle" aria-hidden="true">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <h2 className="otp-success-title">Verification Successful</h2>
              <p className="otp-desc">
                Your OTP has been verified successfully.
                <br />
                Your DORA Naturals account is now secure.
              </p>
            </div>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="otp-lock-badge" aria-hidden="true">
                🔒
              </div>
              <h2>Verify Your OTP</h2>
              <p className="otp-desc">
                We&apos;ve sent a 6-digit verification code to
                <span className="otp-phone">{otpChallenge.maskedTarget}</span>
              </p>

              <div className={`otp-inputs${shake ? ' is-shake' : ''}`}>
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      otpRefs.current[i] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={d}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(i, e)}
                    onPaste={handleOtpPaste}
                    aria-label={`OTP digit ${i + 1}`}
                    className="otp-input"
                  />
                ))}
              </div>

              <button type="submit" className="otp-verify-btn" disabled={busy}>
                {busy ? 'VERIFYING...' : 'VERIFY OTP'}
              </button>

              <div className="otp-resend-wrap">
                {countdown > 0 ? (
                  <span>Resend OTP in {countdown} seconds</span>
                ) : (
                  <button type="button" className="otp-resend-btn" onClick={handleResendOtp}>
                    RESEND OTP
                  </button>
                )}
              </div>

              {otpError && (
                <p className="otp-error-msg" role="alert">
                  {otpError}
                </p>
              )}

              {otpChallenge.devOtp && (
                <button type="button" onClick={fillDemoOtp} className="otp-dev-pill">
                  Demo OTP: <strong>{otpChallenge.devOtp}</strong> (Click to fill)
                </button>
              )}

              <button
                type="button"
                onClick={() => setOtpChallenge(null)}
                className="auth20-back"
                style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer', marginTop: 14 }}
              >
                ← Change email or go back
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className={`auth20-card${isSignup ? ' is-signup' : ''}`}>
          <input
            type="radio"
            name="view"
            id="view-signin"
            className="auth20-toggle"
            checked={!isSignup}
            onChange={() => switchView(false)}
          />
          <input
            type="radio"
            name="view"
            id="view-signup"
            className="auth20-toggle"
            checked={isSignup}
            onChange={() => switchView(true)}
          />

          <ul className="auth20-nav">
            <li>
              <Link to="/" aria-label="DORA Naturals Home">
                <img src="/images/logo/dora-logo.svg" alt="DORA Naturals" />
              </Link>
              <span className="active-bar" />
            </li>
            <li>
              <label htmlFor="view-signin" className="signin">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <polyline points="16 11 18 13 22 9" />
                </svg>
                <span>Sign In</span>
              </label>
            </li>
            <li>
              <label htmlFor="view-signup" className="signup">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
                <span>Sign Up</span>
              </label>
            </li>
          </ul>

          <div className="auth20-hero">
            <div className="auth20-hero-bg" />
            <div className="auth20-hero-inner">
              <div className="auth20-hero-content signin">
                <span className="auth20-hero-badge">DORA Naturals</span>
                <h2>Welcome back</h2>
                <h3>Sign in to explore pure dehydrated fruits, vibrant powders, and faster checkout.</h3>
                <Link className="terms" to="/terms">
                  Terms &amp; Conditions →
                </Link>
              </div>
              <div className="auth20-hero-content signup">
                <span className="auth20-hero-badge">DORA Industries</span>
                <h2>Join us today</h2>
                <h3>Create your verified account with instant 6-digit OTP security in seconds.</h3>
                <Link className="terms" to="/terms">
                  Terms &amp; Conditions →
                </Link>
              </div>
            </div>
          </div>

          <div className="auth20-form">
            <div className="forms">
              <form className="signin" onSubmit={onSignIn}>
                <h2>Sign In</h2>
                <p className="sub">Access your orders, wishlist &amp; saved addresses</p>
                <input type="email" name="email" placeholder="Email address" required autoComplete="email" />
                <input type="password" name="password" placeholder="Password" required autoComplete="current-password" />
                {!isSignup && error && (
                  <p className="auth20-error" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={busy}>
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>
                <Link to="/" className="auth20-back">
                  ← Back to DORA Naturals
                </Link>
              </form>

              <form className="signup" onSubmit={onSignUp}>
                <h2>Sign Up</h2>
                <p className="sub">Verify with 6-digit OTP to activate</p>
                <input type="text" name="name" placeholder="Full Name" required minLength={2} autoComplete="name" />
                <input type="email" name="email" placeholder="Email address" required autoComplete="email" />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Mobile (10 digits, optional)"
                  pattern="[6-9][0-9]{9}"
                  title="10-digit Indian mobile number"
                  autoComplete="tel"
                />
                <input
                  type="password"
                  name="password"
                  placeholder="Password (min 8 chars)"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                {isSignup && error && (
                  <p className="auth20-error" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={busy}>
                  {busy ? 'Sending OTP...' : 'Sign Up & Get OTP'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
