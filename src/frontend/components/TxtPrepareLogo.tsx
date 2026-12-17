import React from 'react';

interface TxtPrepareLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  className?: string;
}

export const TxtMathsMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    {/* Top-left: Navy + */}
    <rect x="1" y="1" width="14" height="14" rx="3.5" fill="#2B4570" />
    <path
      d="M8 5.2v5.6M5.2 8h5.6"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      strokeLinecap="round"
    />

    {/* Top-right: Coral − */}
    <rect x="17" y="1" width="14" height="14" rx="3.5" fill="#E49273" />
    <path d="M21.2 8h5.6" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />

    {/* Bottom-left: Glaucous ink × */}
    <rect x="1" y="17" width="14" height="14" rx="3.5" fill="#56648C" />
    <path
      d="M5.7 21.7l4.6 4.6M10.3 21.7l-4.6 4.6"
      stroke="#FFFFFF"
      strokeWidth="2.1"
      strokeLinecap="round"
    />

    {/* Bottom-right: Light blue ÷ */}
    <rect x="17" y="17" width="14" height="14" rx="3.5" fill="#A8D0DB" />
    <path d="M21.2 24h5.6" stroke="#2B4570" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="24" cy="20.7" r="1.25" fill="#2B4570" />
    <circle cx="24" cy="27.3" r="1.25" fill="#2B4570" />
  </svg>
);

export const TxtPrepareLogo: React.FC<TxtPrepareLogoProps> = ({
  size = 'sm',
  showWordmark = true,
  className = '',
}) => {
  const iconDimensions =
    size === 'xl'
      ? 'w-12 h-12'
      : size === 'lg'
        ? 'w-8 h-8'
        : size === 'md'
          ? 'w-7 h-7'
          : 'w-7 h-7';
  const textClass =
    size === 'xl'
      ? 'text-[26px]'
      : size === 'lg'
        ? 'text-[22px]'
        : size === 'md'
          ? 'text-[19px]'
          : 'text-[18px]';

  return (
    <span
      className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 leading-none tracking-[-0.02em] text-[var(--color-fg)] ${textClass} ${className}`}
    >
      <TxtMathsMark className={iconDimensions} />
      {showWordmark && (
        <span>
          <span className="font-normal text-[var(--color-muted)]">txt</span>
          <span className="font-semibold text-[var(--color-fg)]">Maths</span>
        </span>
      )}
    </span>
  );
};

export const TxtMathsLogo = TxtPrepareLogo;
