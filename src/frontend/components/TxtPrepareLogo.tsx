import React from 'react';

interface TxtPrepareLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const TxtPrepareLogo: React.FC<TxtPrepareLogoProps> = ({
  size = 'sm',
  showWordmark = true,
  className = '',
}) => {
  const iconDimensions =
    size === 'lg' ? 'w-8 h-8' : size === 'md' ? 'w-[28px] h-[28px]' : 'w-[26px] h-[26px]';
  const textClass =
    size === 'lg'
      ? 'text-[22px]'
      : size === 'md'
        ? 'text-[20px]'
        : 'text-[18px]';

  return (
    <span
      className={`inline-flex items-center gap-[9px] select-none whitespace-nowrap shrink-0 leading-none tracking-[-0.03em] font-bold text-[var(--color-fg)] ${textClass} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M5.5 1h9.2L23 9.3v9.2a4.5 4.5 0 0 1-4.5 4.5h-13A4.5 4.5 0 0 1 1 18.5v-13A4.5 4.5 0 0 1 5.5 1Z"
          className="fill-[var(--color-accent-ink)]"
        />
        <path
          d="M14.7 1v5.3a3 3 0 0 0 3 3H23Z"
          className="fill-[var(--color-accent)] dark:fill-[#2E8A6C]"
        />
        <path
          d="M6.2 13.2l3.2 3.2 6.1-6.1"
          className="stroke-[var(--color-surface)]"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span>
          <span className="font-medium text-[var(--color-muted)]">txt</span>
          <span>Prepare</span>
        </span>
      )}
    </span>
  );
};
