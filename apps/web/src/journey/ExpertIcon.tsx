import type { ExpertDomain } from '@fast-start/core';

// One line icon per field of expertise, drawn in the current text colour.
const PATHS: Record<ExpertDomain, string> = {
  // Scales
  legal: 'M12 3v18M8 21h8M4 7h16M12 5l0 2M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z',
  // Rocket
  former_founder:
    'M14.5 4.5C17 2.8 20.5 3 20.5 3s.2 3.5-1.5 6l-6.5 6.5-4-4zM8.5 11.5 5 11l-2 2.5 4 1.5M12.5 15.5l.5 3.5-2.5 2L9 17M6 18c-1 .3-2.5 2.5-2.5 2.5S5.7 19 6 18',
  // Shield with a lock
  data: 'M12 3l7.5 3v5.5c0 4.6-3.2 8.1-7.5 9.5-4.3-1.4-7.5-4.9-7.5-9.5V6zM9.5 12h5v4h-5zM10.5 12v-1.5a1.5 1.5 0 0 1 3 0V12',
  // Calculator
  tax: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 6.5h8v3H8zM8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01',
  // Rising chart
  investor: 'M3 20h18M5 16l5-5 3.5 3.5L20 8M15 8h5v5',
};

export function ExpertIcon({ field, size = 26 }: { field: ExpertDomain; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[field] ?? 'M12 12h.01'} />
    </svg>
  );
}
