import { FormEvent, useState } from 'react';
import { errorText } from '../context/Auth';
import { api } from '../services/api';

export default function BulkOrders() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    productInterest: 'Dehydrated Mango Powder, Tomato Powder, Onion Powder',
    quantityKg: '25',
    message: '',
  });
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{ message: string }>('/enquiries', {
        method: 'POST',
        body: { ...form, type: 'bulk', quantityKg: Number(form.quantityKg) || 10 },
      });
      setDone(res.message);
      setForm({ ...form, message: '' });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <div className="rounded-3xl bg-forest p-8 text-cream md:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">DORA B2B &amp; Wholesale</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold">Bulk &amp; Private Label Supply</h1>
        <p className="mt-2 text-sm text-cream/85">
          Supplying D2C food brands, bakeries, nutraceutical formulators, HoReCa kitchens, and export partners across India.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl border border-gold/35 bg-white p-6 md:p-8">
        <h2 className="font-serif text-2xl font-semibold text-forest">Request Wholesale Quotation</h2>
        {done ? (
          <div className="rounded-2xl bg-emerald-50 p-5 text-sm font-medium text-emerald-800">{done}</div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your Full Name"
                className="rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Business Email"
                className="rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone / WhatsApp"
                className="rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Company / Brand Name"
                className="rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                value={form.productInterest}
                onChange={(e) => setForm({ ...form, productInterest: e.target.value })}
                placeholder="Products Needed"
                className="rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
              <input
                type="number"
                min={5}
                value={form.quantityKg}
                onChange={(e) => setForm({ ...form, quantityKg: e.target.value })}
                placeholder="Estimated Quantity (kg)"
                className="rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
              />
            </div>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us about your packaging format, mesh size, or monthly requirement..."
              className="w-full rounded-xl border border-gold/40 px-4 py-3 text-sm outline-none focus:border-forest"
            />
            {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
            <button type="submit" disabled={busy} className="btn-shimmer rounded-full bg-forest px-8 py-3.5 text-sm font-semibold text-cream">
              {busy ? 'Sending...' : 'Submit Bulk Enquiry'}
            </button>
          </>
        )}
      </form>
    </main>
  );
}
