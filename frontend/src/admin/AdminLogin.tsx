import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorText, OtpChallenge, useAuth } from '../context/Auth';

export default function AdminLogin() {
  const { login, verifyOtp, resendOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpChallenge, setOtpChallenge] = useState<OtpChallenge | null>(null);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Subtle 3D particle network background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 34 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140) {
            ctx.strokeStyle = `rgba(244, 201, 199, ${(1 - dist / 140) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(244, 201, 199, 0.55)';
        ctx.beginPath();
        ctx.arc(nodes[i].x, nodes[i].y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const challenge = await login(email.trim(), password);
      if (challenge) setOtpChallenge(challenge);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function onVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (!otpChallenge) return;
    setBusy(true);
    setError('');
    try {
      await verifyOtp(otpChallenge.email, otp.trim());
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#1b030a] via-[#3d0516] to-[#5b0a22] p-4 text-[#fbf2f0]"
      onMouseMove={(e) => {
        const rx = ((e.clientY / window.innerHeight) - 0.5) * -8;
        const ry = ((e.clientX / window.innerWidth) - 0.5) * 8;
        setTilt({ rx, ry });
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(244,201,199,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(244,201,199,0.16) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
        aria-hidden="true"
      />

      <div
        className="relative z-10 w-full max-w-md rounded-3xl border border-[#f4c9c7]/35 bg-[#1b030a]/80 p-7 shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-transform duration-200"
        style={{ transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f4c9c7]/40 bg-[#5b0a22]/70 shadow-lg">
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#f4c9c7]" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <img src="/images/logo/dora-logo-light.svg" alt="Healthy DORA" className="h-12 w-auto object-contain" />
          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.26em] text-[#f4c9c7]">
            Owner Security Gateway
          </p>
        </div>

        {otpChallenge ? (
          <form onSubmit={onVerifyOtp} className="space-y-4">
            <p className="text-center text-xs text-[#fbf2f0]/80">
              Enter the 6-digit OTP sent to <strong>{otpChallenge.maskedTarget}</strong>
            </p>
            <input
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              maxLength={6}
              className="w-full rounded-xl border border-[#f4c9c7]/35 bg-black/35 px-4 py-3 text-center text-lg tracking-[0.4em] text-white outline-none focus:border-[#f4c9c7]"
            />
            {error && <p className="text-center text-xs text-rose-300">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#f4c9c7] py-3 text-xs font-bold uppercase tracking-wider text-[#3d0516] transition hover:bg-white"
            >
              {busy ? 'Verifying...' : 'Verify & Enter Admin'}
            </button>
            <button
              type="button"
              onClick={() => void resendOtp(otpChallenge.email).catch((e) => setError(errorText(e)))}
              className="w-full text-center text-xs text-[#f4c9c7] hover:underline"
            >
              Resend OTP
            </button>
          </form>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#f4c9c7]">Owner Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter authorized owner email"
                className="mt-1 w-full rounded-xl border border-[#f4c9c7]/30 bg-black/35 px-4 py-2.5 text-sm text-white outline-none focus:border-[#f4c9c7]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#f4c9c7]">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1 w-full rounded-xl border border-[#f4c9c7]/30 bg-black/35 px-4 py-2.5 text-sm text-white outline-none focus:border-[#f4c9c7]"
              />
            </div>
            {error && <p className="text-xs text-rose-300">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#f4c9c7] py-3 text-xs font-bold uppercase tracking-wider text-[#3d0516] shadow-lg transition hover:bg-white"
            >
              {busy ? 'Authenticating...' : 'Authenticate Owner Session'}
            </button>
          </form>
        )}

        <div className="mt-5 text-center">
          <Link to="/" className="text-xs text-[#f4c9c7]/80 hover:text-white">
            ← Return to Healthy DORA Store
          </Link>
        </div>
      </div>
    </div>
  );
}
