import { FormEvent, useState } from 'react';
import { errorText } from '../context/Auth';
import { api } from '../services/api';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{ message: string }>('/enquiries', { method: 'POST', body: { ...form, type: 'contact' } });
      setDone(res.message);
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="rounded-3xl bg-forest p-8 text-cream">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Get in Touch</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">We&apos;d Love to Hear From You</h1>
          <p className="mt-3 text-sm text-cream/80">
            Questions about orders, nutrition specs, or custom blends? Reach our Pune facility team directly.
          </p>
          <div className="mt-8 space-y-3 text-sm">
            <p><strong className="text-gold">Brand:</strong> DORA Naturals (DORA Industries)</p>
            <p><strong className="text-gold">Location:</strong> Wagholi, Pune, Maharashtra, India</p>
            <p><strong className="text-gold">Support Hours:</strong> Mon – Sat, 9:30 AM – 6:30 PM IST</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-gold/35 bg-white p-6 md:p-8">
          <h2 className="font-serif text-2xl font-semibold text-forest">Send a Message</h2>
          {done ? (
            <div className="rounded-2xl bg-emerald-50 p-5 text-sm font-medium text-emerald-800">{done}</div>
          ) : (
            <>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your Name"
                className="w-full rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email Address"
                className="w-full rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Mobile Number (optional)"
                className="w-full rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help?"
                className="w-full rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
              <button type="submit" disabled={busy} className="btn-shimmer w-full rounded-full bg-forest py-3.5 text-sm font-semibold text-cream">
                {busy ? 'Sending...' : 'Send Message'}
              </button>
            </>
          )}
        </form>
      </div>
    </main>
  );
}
