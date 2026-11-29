import type { SVGProps } from "react";

interface BrandMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Minimal VATTARAM AgriVoice emblem combining a leaf silhouette,
 * voice waveform, and regional connection nodes.
 */
export function BrandMark({ size = 36, className, ...props }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect width="40" height="40" rx="10" fill="#176B45" />
      {/* Leaf outline */}
      <path
        d="M11 26C11 16.5 18 11 28.5 11C28.5 21.5 23 28.5 13.5 28.5C12.6 28.5 11.8 28.4 11 28.2V26Z"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Acoustic wave stem inside leaf */}
      <path
        d="M14.5 23.5L17.5 19.5L20 22L23 16.5L25.5 18.5"
        stroke="#78A96B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Regional connection nodes */}
      <circle cx="14.5" cy="23.5" r="1.5" fill="#FFFFFF" />
      <circle cx="25.5" cy="18.5" r="1.5" fill="#FFFFFF" />
    </svg>
  );
}
