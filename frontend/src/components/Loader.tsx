export default function Loader({ label = 'Loading pure goodness...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center" role="status">
      <div className="relative h-12 w-12">
        <span className="absolute inset-0 rounded-full border-2 border-gold/30" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-forest border-r-gold" />
      </div>
      <p className="text-xs font-medium tracking-wider text-ink/60">{label}</p>
    </div>
  );
}
