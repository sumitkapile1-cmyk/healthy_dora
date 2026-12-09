const faqs = [
  { q: 'Are DORA Naturals fruits fried or sugar-coated?', a: 'Never. All our dehydrated fruits are gently air-dried with zero added sugar, zero oil, and zero preservatives.' },
  { q: 'How long do the fruit & vegetable powders stay fresh?', a: 'When stored in a cool, dry place with the zip pouch sealed tightly, our products stay fresh for up to 12 months.' },
  { q: 'Can I use Fruit Powders for smoothies, baking, and baby food?', a: 'Yes! Because our powders contain 100% pure fruit with no maltodextrin or anti-caking agents, they are loved by bakers, athletes, and parents alike.' },
  { q: 'Do you offer free shipping and COD?', a: 'Orders of ₹999 or above qualify for FREE Pan-India shipping. Both Cash on Delivery (COD) and online payments are supported.' },
];

export default function FAQ() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-4xl font-semibold text-forest">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-2xl border border-gold/30 bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-forest">{f.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">{f.a}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
