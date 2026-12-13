import React from 'react';

interface IconProps {
  className?: string;
}

const BASE = 'h-[18px] w-[18px] shrink-0 fill-none stroke-current [stroke-width:1.5] [stroke-linecap:round] [stroke-linejoin:round]';

export const ArrowRightIcon: React.FC<IconProps> = ({ className }) => (
  <svg className={className ? `${BASE} ${className}` : BASE} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const ArrowLeftIcon: React.FC<IconProps> = ({ className }) => (
  <svg className={className ? `${BASE} ${className}` : BASE} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className }) => (
  <svg className={className ? `${BASE} ${className}` : BASE} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
