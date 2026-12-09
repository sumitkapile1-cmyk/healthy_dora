import { FormEvent, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { errorText, useAuth } from '../context/Auth';
import { api } from '../services/api';

type AddressItem = {
  _id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

export default function Addresses() {
  const { user, loading: authLoading } = useAuth();
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
  });

  async function load() {
    setLoading(true);
    try {
      const res = await api<{ addresses: AddressItem[] }>('/addresses');
      setAddresses(res.addresses || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) void load();
  }, [user]);

  if (authLoading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: '/addresses' }} />;

  async function addAddress(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/addresses', { method: 'POST', body: form });
      setForm({ label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: 'Maharashtra', pincode: '' });
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function setDefault(id: string) {
    await api(`/addresses/${id}`, { method: 'PUT', body: { isDefault: true } });
    await load();
  }

  async function remove(id: string) {
    await api(`/addresses/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-forest">Saved Addresses</h1>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="space-y-4">
          {loading ? (
            <Loader />
          ) : addresses.length === 0 ? (
            <p className="rounded-2xl border border-gold/30 bg-white p-6 text-sm text-ink/65">No saved addresses yet.</p>
          ) : (
            addresses.map((a) => (
              <div key={a._id} className="rounded-2xl border border-gold/30 bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-forest px-3 py-0.5 text-xs font-semibold text-gold">{a.label}</span>
                  {a.isDefault && <span className="text-xs font-semibold text-emerald-700">Default</span>}
                </div>
                <p className="mt-2 font-semibold text-forest">{a.fullName}</p>
                <p className="text-sm text-ink/75">
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.pincode}
                </p>
                <p className="mt-1 text-xs text-ink/60">Phone: {a.phone}</p>
                <div className="mt-3 flex gap-4 text-xs font-semibold">
                  {!a.isDefault && (
                    <button onClick={() => setDefault(a._id)} className="text-forest hover:underline">
                      Make Default
                    </button>
                  )}
                  <button onClick={() => remove(a._id)} className="text-rose-700 hover:underline">
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={addAddress} className="h-fit space-y-3 rounded-3xl border border-gold/35 bg-white p-6">
          <h2 className="font-serif text-xl font-semibold text-forest">Add New Address</h2>
          <input
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            placeholder="Label (Home / Office)"
            className="w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          <input
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Full Name"
            className="w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          <input
            required
            pattern="[6-9][0-9]{9}"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="10-digit Mobile"
            className="w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          <input
            required
            value={form.line1}
            onChange={(e) => setForm({ ...form, line1: e.target.value })}
            placeholder="Address Line 1"
            className="w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          <input
            value={form.line2}
            onChange={(e) => setForm({ ...form, line2: e.target.value })}
            placeholder="Landmark (Optional)"
            className="w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="City"
              className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
            />
            <input
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              placeholder="State"
              className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
            />
          </div>
          <input
            required
            pattern="[0-9]{6}"
            value={form.pincode}
            onChange={(e) => setForm({ ...form, pincode: e.target.value })}
            placeholder="6-digit Pincode"
            className="w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
          />
          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
          <button type="submit" className="btn-shimmer w-full rounded-full bg-forest py-3 text-sm font-semibold text-cream">
            Save Address
          </button>
        </form>
      </div>
    </main>
  );
}
