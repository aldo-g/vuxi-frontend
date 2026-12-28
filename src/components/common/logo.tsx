/**
 * Vuxi Logo
 *
 * Inline SVG wordmark. Letters inherit the current text colour; the capture
 * brackets are teal. Set the size with a height class, e.g. "h-10".
 */

import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <svg
      viewBox="0 -36 412 172"
      role="img"
      aria-label="Vuxi"
      className={cn('h-10 w-auto text-slate-900 dark:text-white', className)}
    >
      <g fill="currentColor">
        <path d="M0 0H18L54 80L90 0H108L62 100H46Z" />
        <path d="M150 0H166V57A27 27 0 0 0 220 57V0H236V57A43 43 0 0 1 150 57Z" />
        <path d="M252 0H271L344 100H325Z" />
        <path d="M325 0H344L271 100H252Z" />
        <path d="M396 0H412V100H396Z" />
        <path d="M396 -36H412V-20H396Z" />
      </g>
      <path
        d="M127 -6V-31H155M339 -31H367V-6M367 106V131H339M155 131H127V106"
        fill="none"
        strokeWidth="10"
        className="stroke-teal-600 dark:stroke-teal-400"
      />
    </svg>
  );
}
