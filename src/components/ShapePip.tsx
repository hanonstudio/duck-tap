export type ShapeKind = 'diamond' | 'circle' | 'triangle' | 'square' | 'star';

interface ShapePipProps {
  shape: ShapeKind;
  color?: string;
  className?: string;
}

export function ShapePip({
  shape,
  color = 'currentColor',
  className = 'w-2.5 h-2.5',
}: ShapePipProps) {
  switch (shape) {
    case 'diamond':
      return (
        <svg viewBox="0 0 16 16" fill={color} className={className} aria-hidden="true">
          <path d="M8 1.5L14.5 8L8 14.5L1.5 8Z" />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 16 16" fill={color} className={className} aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 16 16" fill={color} className={className} aria-hidden="true">
          <path d="M8 2.2L14.2 13.5H1.8Z" />
        </svg>
      );
    case 'square':
      return (
        <svg viewBox="0 0 16 16" fill={color} className={className} aria-hidden="true">
          <rect x="2.8" y="2.8" width="10.4" height="10.4" rx="2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 16 16" fill={color} className={className} aria-hidden="true">
          <path d="M8 1.4L9.9 5.5L14.4 6.1L11.1 9.2L11.9 13.7L8 11.5L4.1 13.7L4.9 9.2L1.6 6.1L6.1 5.5Z" />
        </svg>
      );
  }
}

export function GreenStarCoinFallback({ className = 'h-full w-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="greenCoinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="50%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#greenCoinGrad)" stroke="#14532D" strokeWidth="3" />
      <circle cx="32" cy="32" r="24" fill="#16A34A" opacity="0.35" />
      <path
        d="M32 13L37.4 24.4L50 26.2L40.8 35L43 47.6L32 41.6L21 47.6L23.2 35L14 26.2L26.6 24.4Z"
        fill="#4ADE80"
        stroke="#14532D"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse cx="26" cy="20" rx="10" ry="4" fill="#FFFFFF" opacity="0.32" />
    </svg>
  );
}

export function MegaGreenDuckFallback({ className = 'h-full w-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="megaDuckGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="55%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#megaDuckGrad)" stroke="#14532D" strokeWidth="3" />
      <circle cx="32" cy="33" r="18" fill="#4ADE80" stroke="#14532D" strokeWidth="2" />
      <path
        d="M23 23L25 27L29.5 27.6L26.2 30.8L27 35.2L23 33.1L19 35.2L19.8 30.8L16.5 27.6L21 27Z"
        fill="#16A34A"
        stroke="#052E16"
        strokeWidth="1.4"
      />
      <path
        d="M41 23L43 27L47.5 27.6L44.2 30.8L45 35.2L41 33.1L37 35.2L37.8 30.8L34.5 27.6L39 27Z"
        fill="#16A34A"
        stroke="#052E16"
        strokeWidth="1.4"
      />
      <ellipse cx="32" cy="40" rx="10" ry="5.5" fill="#FB923C" stroke="#9A3412" strokeWidth="1.8" />
    </svg>
  );
}
