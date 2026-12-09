import { Link } from 'react-router-dom';

export default function About() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <section className="rounded-3xl bg-forest p-8 text-cream md:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.26em] text-gold">Our Story</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold md:text-5xl">
          DORA — Dehydrated Organic Resources &amp; Authenticity
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-cream/85">
          Born in Pune under DORA Industries, DORA Naturals bridges the gap between peak-season Indian farms and everyday modern kitchens. We partner directly with orchards and growers to transform fresh mangoes, kiwis, oranges, apples, bananas, onions, tomatoes, garlic, and moringa leaves into shelf-stable, nutrient-dense nutrition without a single drop of oil or grain of refined sugar.
        </p>
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          { title: 'Clean Label Promise', body: 'Only 1 ingredient on every pouch. No maltodextrin, no sulphites, no artificial flavors, and no anti-caking fillers.' },
          { title: 'Zero Waste Harvests', body: 'Dehydration locks in farm freshness for 12+ months, empowering farmers and reducing post-harvest food waste.' },
          { title: 'Crafted in Pune', body: 'Hygienically processed, lab-verified for moisture control, and packed in food-grade resealable pouches.' },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-gold/30 bg-white p-6">
            <h2 className="font-serif text-2xl font-semibold text-forest">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">{card.body}</p>
          </div>
        ))}
      </section>

      <div className="mt-10 text-center">
        <Link to="/shop" className="btn-shimmer inline-block rounded-full bg-forest px-8 py-3.5 text-sm font-semibold text-cream">
          Explore Our Products →
        </Link>
      </div>
    </main>
  );
}
