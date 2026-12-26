import { cn } from '@/lib/utils';
import React from 'react';

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm select-none shrink-0',
        className
      )}
      aria-label="Codebody"
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[68%] w-[68%]"
        aria-hidden="true"
      >
        {/* Clean geometric open-book + code-chevron emblem */}
        <path
          d="M12.5 11.5L6.5 18L12.5 24.5"
          stroke="currentColor"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23.5 11.5L29.5 18L23.5 24.5"
          stroke="currentColor"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 8.5L16 27.5"
          stroke="hsl(var(--accent))"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
