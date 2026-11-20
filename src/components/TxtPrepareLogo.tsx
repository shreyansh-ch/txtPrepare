import React from 'react';

interface TxtPrepareLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  hideWordmarkOnMobile?: boolean;
  inverted?: boolean;
  className?: string;
}

export const TxtPrepareLogo: React.FC<TxtPrepareLogoProps> = ({
  size = 'sm',
  showWordmark = true,
  hideWordmarkOnMobile = false,
  inverted = false,
  className = '',
}) => {
  const iconDimensions =
    size === 'lg' ? 'w-10 h-10' : size === 'md' ? 'w-8 h-8' : 'w-7 h-7';
  const textClass =
    size === 'lg'
      ? 'text-xl font-bold tracking-tight'
      : size === 'md'
        ? 'text-lg font-bold tracking-tight'
        : 'text-[15px] font-bold tracking-tight';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        {/* Solid Collegiate Navy badge with crisp yellow accent corner */}
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="8"
          className={
            inverted
              ? 'fill-[#FACC15]'
              : 'fill-[#0B1F3A] dark:fill-[#132B4D]'
          }
        />
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="7.5"
          className={
            inverted
              ? 'stroke-[#0B1F3A]/15'
              : 'stroke-[#0B1F3A] dark:stroke-[#FACC15]/55'
          }
          strokeWidth="1.25"
        />
        {/* Playful yellow ruled notebook highlight line */}
        <rect
          x="7"
          y="26.5"
          width="11"
          height="2.2"
          rx="1.1"
          className={inverted ? 'fill-[#0B1F3A]/25' : 'fill-[#FACC15]/55'}
        />
        {/* Crisp geometric T monogram */}
        <path
          d="M8.5 10.5H22.5M15.5 10.5V23"
          className={inverted ? 'stroke-[#0B1F3A]' : 'stroke-white'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Vibrant sunlit yellow examiner checkmark */}
        <path
          d="M21.2 21.6L24.2 24.6L29.2 17.8"
          className={inverted ? 'stroke-[#0B1F3A]' : 'stroke-[#FACC15]'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={`${textClass} ${
            hideWordmarkOnMobile ? 'hidden sm:inline' : 'inline'
          } ${
            inverted
              ? 'text-white'
              : 'text-[#0B1F3A] dark:text-white'
          }`}
        >
          txt
          <span
            className={
              inverted
                ? 'font-medium text-[#FACC15]'
                : 'font-medium text-[#334E73] dark:text-[#FACC15]'
            }
          >
            Prepare
          </span>
        </span>
      )}
    </span>
  );
};
