export interface HeritageIconProps {
  className?: string;
  size?: number;
  'aria-hidden'?: boolean;
}

const baseProps = (size: number, className?: string, ariaHidden = true) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.65,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': ariaHidden,
});

export const HeritageIcon = {
  Monogram: ({ size = 36, className, 'aria-hidden': hidden = true }: HeritageIconProps) => (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden={hidden}>
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="32" cy="32" r="24.5" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 2.5" opacity="0.65" />
      <path
        d="M27.5 18.5C24.5 23 23 29.5 21.5 39.5C20.8 43.2 22.8 45.8 26.8 45.5C32.2 45.1 37.8 43.2 42.5 41.2"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23 24.5C26.5 20.5 34.5 17 37.2 20.4C39.2 22.9 35.6 27.6 31.2 31.2C35.8 33.4 39.8 38.2 43.5 44.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),

  ShoppingBag: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M5 8.5h14l-1.1 11.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" />
      <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" />
      <path d="M10 13h4" />
    </svg>
  ),

  GiftBox: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v8a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 20v-8" />
      <path d="M12 8v13.5" />
      <path d="M12 8c-1.8-3.4-5.2-3.2-5.2-1 0 1.7 2.2 1 5.2 1Z" />
      <path d="M12 8c1.8-3.4 5.2-3.2 5.2-1 0 1.7-2.2 1-5.2 1Z" />
    </svg>
  ),

  CorporateBriefcase: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2" />
      <path d="M8.5 7.5V5.8A1.8 1.8 0 0 1 10.3 4h3.4a1.8 1.8 0 0 1 1.8 1.8v1.7" />
      <path d="M3 13h18" />
      <path d="M11 13v2h2v-2" />
    </svg>
  ),

  SpecialtyLeaf: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M19.5 4.5C12.5 4.5 6 8.8 5 16.5c4.5 1.5 11.5-.8 13.8-7.2.6-1.6.7-3.2.7-4.8Z" />
      <path d="M4.5 19.5c2.8-3.5 6.8-7.2 12-9.5" />
    </svg>
  ),

  CalendarDelivery: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="5" width="18" height="15.5" rx="2" />
      <path d="M7.5 3v4M16.5 3v4M3 9.5h18" />
      <path d="m9.5 15 1.8 1.8 3.6-3.8" />
    </svg>
  ),

  UnboxSparkle: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21" />
      <path d="m12 6.8 1.6 3.6 3.6 1.6-3.6 1.6L12 17.2l-1.6-3.6-3.6-1.6 3.6-1.6L12 6.8Z" />
    </svg>
  ),

  MotionActive: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12c1.2-2.4 2.4-2.4 3.5 0s2.3 2.4 3.5 0" />
    </svg>
  ),

  MotionPaused: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.5 8.5v7M14.5 8.5v7" />
    </svg>
  ),

  ArrowHeritage: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M4.5 12h14.5" />
      <path d="m13.5 6.5 5.5 5.5-5.5 5.5" />
    </svg>
  ),

  ChevronLeft: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="m15 5.5-6.5 6.5L15 18.5" />
    </svg>
  ),

  ChevronRight: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="m9 5.5 6.5 6.5L9 18.5" />
    </svg>
  ),

  CloseOrnate: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),

  CheckSeal: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5.2" />
    </svg>
  ),

  LotusDivider: ({ size = 24, className }: HeritageIconProps) => (
    <svg width={size * 2.4} height={size} viewBox="0 0 64 24" fill="none" className={className} aria-hidden="true">
      <path d="M2 12h18M44 12h18" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <path
        d="M32 4c2.4 3.4 2.8 6.4 0 11-2.8-4.6-2.4-7.6 0-11Z"
        stroke="currentColor"
        strokeWidth="1.3"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <path
        d="M32 15c-4.4-.8-7-3.4-7.8-6.4 3.4.6 5.8 2.6 7.8 6.4ZM32 15c4.4-.8 7-3.4 7.8-6.4-3.4.6-5.8 2.6-7.8 6.4Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="32" cy="18.5" r="1.4" fill="currentColor" />
    </svg>
  ),

  MenuScroll: ({ size = 20, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M4 7h16M4 12h12M4 17h16" />
    </svg>
  ),

  Cube3D: ({ size = 18, className }: HeritageIconProps) => (
    <svg {...baseProps(size, className)}>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" />
    </svg>
  ),
};
