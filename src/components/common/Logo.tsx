import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
}

export const Logo: React.FC<LogoProps> = ({ className = '', size = 'md' }) => {
  const getPixelSize = () => {
    if (typeof size === 'number') return size;
    switch (size) {
      case 'sm': return 36;
      case 'md': return 48;
      case 'lg': return 64;
      case 'xl': return 120;
      default: return 48;
    }
  };

  const px = getPixelSize();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={px}
      height={px}
      className={`inline-block select-none shrink-0 ${className}`}
      role="img"
      aria-label="A2Z Logo"
    >
      <rect width="512" height="512" rx="90" fill="#005CBB" />
      <path
        fill="#fff"
        d="M142 306H80.4L70.6 333.9H31L87.6 180.9H134.7L191.3 333.9H151.7ZM90.2 277.6H132.1L111.2 216.8ZM252.8 304.9H320.1V333.9H208.9V304.9L264.8 255.6Q272.2 248.8 275.8 242.4 279.4 235.9 279.4 229 279.4 218.2 272.2 211.6 265 205.1 253 205.1 243.8 205.1 232.8 209 221.8 213 209.3 220.8V187.2Q222.7 182.8 235.7 180.5 248.7 178.1 261.2 178.1 288.6 178.1 303.8 190.2 319 202.3 319 223.9 319 236.4 312.6 247.2 306.1 258 285.5 276.2ZM350.1 180.9H478.6V204.8L396.6 304H481V333.9H347.7V310L429.8 210.7H350.1Z"
      />
    </svg>
  );
};
