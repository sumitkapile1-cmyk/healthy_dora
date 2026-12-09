import { Link } from 'react-router-dom';

const stages = [
  { num: '01', title: 'Peak-Ripeness Sourcing', desc: 'Fruits and vegetables are harvested at full natural Brix sweetness and nutrient maturity.' },
  { num: '02', title: 'Sanitized Prep & Slicing', desc: 'Ozone-washed in stainless steel food lines and precision-sliced for uniform dehydration.' },
  { num: '03', title: 'Controlled Low-Heat Drying', desc: 'Gentle warm airflow removes moisture slowly without scorching sugars or destroying Vitamin C.' },
  { num: '04', title: 'Cold Milling (For Powders)', desc: 'Dehydrated chips are cool-milled into ultra-fine, clump-free natural powders.' },
  { num: '05', title: 'Barrier Packaging', desc: 'Sealed immediately into high-barrier zip pouches so crispness and aroma stay locked in.' },
];

export default function Process() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="rounded-3xl bg-forest p-8 text-cream md:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.26em] text-gold">Our Craft</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold">How We Dehydrate Pure Nutrition</h1>
        <p className="mt-3 max-w-2xl text-sm text-cream/80">
          Unlike vacuum-frying or sugar-candied snacks, DORA Naturals uses pure controlled-temperature dehydration to preserve authentic color, fiber, and micronutrients.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {stages.map((s) => (
          <div key={s.num} className="dora-card flex flex-col gap-3 rounded-2xl border border-gold/30 bg-white p-6 sm:flex-row sm:items-center">
            <span className="font-serif text-4xl font-bold text-gold">{s.num}</span>
            <div>
              <h2 className="font-serif text-2xl font-semibold text-forest">{s.title}</h2>
              <p className="mt-1 text-sm text-ink/75">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link to="/shop" className="btn-shimmer inline-block rounded-full bg-gold px-8 py-3.5 text-sm font-semibold text-forest">
          Shop Pure Harvests →
        </Link>
      </div>
    </main>
  );
}
