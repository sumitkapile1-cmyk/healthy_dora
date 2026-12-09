import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'gold' | 'forest' | 'outline' | 'ghost';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
};

const styles: Record<Variant, string> = {
  gold: 'bg-gold text-forest hover:bg-[#e3c679] shadow-md btn-shimmer',
  forest: 'bg-forest text-cream hover:bg-deep shadow-md btn-shimmer',
  outline: 'border border-gold/60 text-forest hover:bg-gold/15',
  ghost: 'text-forest hover:bg-forest/5',
};

export default function Button({ variant = 'gold', className = '', children, ...rest }: Props) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
