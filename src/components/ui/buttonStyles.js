import { cn } from '@/lib/utils';

// Shared button styling. Plain module (no 'use client') so server components, links and <button>s can use it too.
export const variantMap = {
  primary: 'bg-brand text-mist hover:bg-brand-dark active:bg-brand-dark border border-transparent',
  secondary: 'bg-lilac-soft text-ink border border-lilac hover:bg-lilac/50 active:bg-lilac/70',
  ghost: 'text-plum hover:bg-lilac-soft/60 border border-transparent',
  danger: 'bg-red-600 text-white hover:bg-red-700 border border-transparent',
  outline: 'border border-brand text-plum hover:bg-brand hover:text-mist',
};

export const sizeMap = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-2.5 text-base',
};

export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium',
    'transition-colors duration-150 cursor-pointer',
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    variantMap[variant] ?? variantMap.primary,
    sizeMap[size] ?? sizeMap.md,
    className
  );
}
