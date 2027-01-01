import { FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { errorText, useAuth } from '../context/Auth';
import { useCart } from '../context/Cart';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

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

type Pricing = { subtotal: number; discount: number; shippingFee: number; total: number; couponCode?: string };

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { user, loading: authLoading } = useAuth();
  const { items, refreshCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [selectedAddr, setSelectedAddr] = useState<string>('');
  const [useNewAddr, setUseNewAddr] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('Pune');
  const [state, setState] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'razorpay'>('cod');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<{ _id: string; orderNumber: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    api<{ addresses: AddressItem[] }>('/addresses')
      .then((r) => {
        setAddresses(r.addresses || []);
        const def = r.addresses.find((a) => a.isDefault) || r.addresses[0];
        if (def) setSelectedAddr(def._id);
        else setUseNewAddr(true);
      })
      .catch(() => setUseNewAddr(true));
  }, [user]);

  useEffect(() => {
    if (!user || items.length === 0) return;
    const qs = appliedCoupon ? `?coupon=${encodeURIComponent(appliedCoupon)}` : '';
    api<{ pricing: Pricing }>(`/orders/preview${qs}`)
      .then((r) => {
        setPricing(r.pricing);
        setError('');
      })
      .catch((err) => {
        setError(errorText(err));
        setAppliedCoupon('');
      });
  }, [user, items.length, appliedCoupon]);

  if (authLoading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: '/checkout' }} />;

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl text-forest">Your bag is empty</h1>
        <Link to="/shop" className="mt-5 inline-block rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream">
          Return to Shop
        </Link>
      </main>
    );
  }

  async function startRazorpayCheckout(order: { _id: string; orderNumber: string }) {
    const gw = await api<{
      mode: 'live' | 'demo';
      keyId: string;
      razorpayOrderId: string;
      amountPaise: number;
      currency: string;
    }>('/payments/create-order', {
      method: 'POST',
      body: { orderId: order._id },
    });

    if (gw.mode === 'demo') {
      await api('/payments/verify', {
        method: 'POST',
        body: {
          orderId: order._id,
          razorpayOrderId: gw.razorpayOrderId,
          razorpayPaymentId: `pay_demo_${Date.now()}`,
          razorpaySignature: 'demo_verified',
        },
      });
      await refreshCart();
      navigate(`/orders/${order._id}`, { replace: true });
      return;
    }

    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      throw new Error('Could not load Razorpay checkout. Please check your connection and retry.');
    }

    await new Promise<void>((resolve, reject) => {
      const rzp = new window.Razorpay!({
        key: gw.keyId,
        amount: gw.amountPaise,
        currency: gw.currency,
        name: 'Healthy DORA',
        description: `Order #${order.orderNumber}`,
        order_id: gw.razorpayOrderId,
        prefill: {
          name: fullName || user?.name || '',
          email: user?.email || '',
          contact: phone || user?.phone || '',
        },
        theme: { color: '#5B0A22' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await api('/payments/verify', {
              method: 'POST',
              body: {
                orderId: order._id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
            });
            await refreshCart();
            navigate(`/orders/${order._id}`, { replace: true });
            resolve();
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => reject(new Error('Payment was cancelled. You can retry payment below.')),
        },
      });
      rzp.on('payment.failed', (resp) => {
        reject(new Error(resp?.error?.description || 'Payment failed. Please retry.'));
      });
      rzp.open();
    });
  }

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      let order = pendingOrder;
      if (!order) {
        const body: Record<string, unknown> = {
          paymentMethod,
          couponCode: appliedCoupon || undefined,
          notes: notes.trim() || undefined,
        };
        if (!useNewAddr && selectedAddr) {
          body.addressId = selectedAddr;
        } else {
          body.shippingAddress = { label: 'Home', fullName, phone, line1, line2, city, state, pincode };
        }

        const res = await api<{ order: { _id: string; orderNumber: string } }>('/orders', {
          method: 'POST',
          body,
        });
        order = res.order;
        setPendingOrder(order);
      }

      if (paymentMethod === 'razorpay') {
        await startRazorpayCheckout(order);
        return;
      }

      await refreshCart();
      navigate(`/orders/${order._id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-forest">Secure Checkout</h1>

      <form onSubmit={placeOrder} className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Shipping Address */}
          <section className="rounded-3xl border border-gold/30 bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-forest">1. Shipping Address</h2>

            {addresses.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {addresses.map((a) => (
                  <label
                    key={a._id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                      !useNewAddr && selectedAddr === a._id ? 'border-forest bg-cream/60' : 'border-gold/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="addrChoice"
                      checked={!useNewAddr && selectedAddr === a._id}
                      onChange={() => {
                        setUseNewAddr(false);
                        setSelectedAddr(a._id);
                      }}
                      className="mt-1 accent-forest"
                    />
                    <div className="text-sm">
                      <p className="font-semibold text-forest">
                        {a.fullName} <span className="ml-2 rounded bg-gold/25 px-2 py-0.5 text-[10px]">{a.label}</span>
                      </p>
                      <p className="text-ink/75">
                        {a.line1}
                        {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.pincode}
                      </p>
                      <p className="text-xs text-ink/60">Phone: {a.phone}</p>
                    </div>
                  </label>
                ))}

                <button
                  type="button"
                  onClick={() => setUseNewAddr((v) => !v)}
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  {useNewAddr ? 'Use saved address' : '+ Ship to a new address'}
                </button>
              </div>
            )}

            {(useNewAddr || addresses.length === 0) && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
                />
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit Mobile"
                  pattern="[6-9][0-9]{9}"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
                />
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House / Flat / Street"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest sm:col-span-2"
                />
                <input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Landmark (Optional)"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest sm:col-span-2"
                />
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
                />
                <input
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
                />
                <input
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="6-digit Pincode"
                  pattern="[0-9]{6}"
                  className="rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
                />
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="rounded-3xl border border-gold/30 bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-forest">2. Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${
                  paymentMethod === 'cod' ? 'border-forest bg-cream/60' : 'border-gold/30'
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="accent-forest"
                />
                <div>
                  <p className="text-sm font-semibold text-forest">Cash on Delivery (COD)</p>
                  <p className="text-xs text-ink/60">Pay via cash or UPI upon delivery</p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${
                  paymentMethod === 'razorpay' ? 'border-forest bg-cream/60' : 'border-gold/30'
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="accent-forest"
                />
                <div>
                  <p className="text-sm font-semibold text-forest">UPI / Cards / NetBanking</p>
                  <p className="text-xs text-ink/60">Instant verified online checkout</p>
                </div>
              </label>
            </div>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Delivery instructions (optional)"
              className="mt-4 w-full rounded-xl border border-gold/40 px-4 py-2.5 text-sm outline-none focus:border-forest"
            />
          </section>
        </div>

        {/* Order Summary */}
        <aside className="h-fit rounded-3xl border border-gold/40 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-xl font-semibold text-forest">Order Summary</h2>

          <div className="mt-4 flex gap-2">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon (DORA10 / FRESH100)"
              className="min-w-0 flex-1 rounded-full border border-gold/40 px-4 py-2 text-xs outline-none focus:border-forest"
            />
            <button
              type="button"
              onClick={() => setAppliedCoupon(couponInput.trim())}
              className="rounded-full bg-gold px-4 py-2 text-xs font-bold text-forest"
            >
              Apply
            </button>
          </div>

          {pricing && (
            <dl className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink/70">Items ({items.length})</dt>
                <dd className="font-semibold">{formatINR(pricing.subtotal)}</dd>
              </div>
              {pricing.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount ({pricing.couponCode})</dt>
                  <dd className="font-semibold">−{formatINR(pricing.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink/70">Shipping</dt>
                <dd className="font-semibold text-emerald-700">
                  {pricing.shippingFee === 0 ? 'FREE' : formatINR(pricing.shippingFee)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-gold/30 pt-3 text-base font-bold text-forest">
                <dt>Payable Total</dt>
                <dd>{formatINR(pricing.total)}</dd>
              </div>
            </dl>
          )}

          {error && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-shimmer mt-5 w-full rounded-full bg-forest py-3.5 text-sm font-semibold text-cream hover:bg-deep disabled:opacity-60"
          >
            {busy ? 'Placing Order...' : 'Place Order'}
          </button>
        </aside>
      </form>
    </main>
  );
}
