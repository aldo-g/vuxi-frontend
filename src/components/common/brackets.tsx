import { cn } from '@/lib/utils';

interface BracketsProps {
  /** Sets the colour with a border class, e.g. "border-teal-600" */
  className?: string;
  size?: number;
  thickness?: number;
}

const CORNERS = [
  { left: 0, top: 0, sides: ['Left', 'Top'] },
  { right: 0, top: 0, sides: ['Right', 'Top'] },
  { left: 0, bottom: 0, sides: ['Left', 'Bottom'] },
  { right: 0, bottom: 0, sides: ['Right', 'Bottom'] },
];

/** The capture brackets from the logo, around the nearest positioned parent. */
export function Brackets({ className, size = 56, thickness = 10 }: BracketsProps) {
  return (
    <>
      {CORNERS.map(({ sides, ...position }) => (
        <span
          key={sides.join()}
          aria-hidden="true"
          className={cn('pointer-events-none absolute border-0', className)}
          style={{
            ...position,
            margin: 0, // so the parent's space-y does not move the corners
            width: `min(${size}px, 45%)`,
            height: `min(${size}px, 45%)`,
            ...Object.fromEntries(sides.map((side) => [`border${side}Width`, thickness])),
          }}
        />
      ))}
    </>
  );
}
