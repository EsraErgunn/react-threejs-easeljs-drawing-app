// src/components/ui/icons.tsx
//
// Stroke-based SVG icons matching the "Taslak Masası" design direction.
// Replaces the Material Icons font glyphs used previously so the whole UI
// shares one consistent icon language.

import React from 'react'

type IconProps = { className?: string }

const base = 'w-[18px] h-[18px] flex-shrink-0'

export const RectangleIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <rect
      x='4'
      y='6'
      width='16'
      height='12'
      rx='2'
    />
  </svg>
)

export const CircleIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <circle
      cx='12'
      cy='12'
      r='8'
    />
  </svg>
)

export const LineIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <line
      x1='4'
      y1='18'
      x2='20'
      y2='6'
    />
  </svg>
)

export const ArrowIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <line
      x1='4'
      y1='18'
      x2='18'
      y2='6'
    />
    <polyline points='10,6 18,6 18,14' />
  </svg>
)

export const PathIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <path d='M4 16 Q10 4 12 12 Q14 20 20 8' />
  </svg>
)

export const PolygonIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <polygon points='12,4 20,18 4,18' />
  </svg>
)

export const ClearAllIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <path d='M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13' />
  </svg>
)

export const DeleteSelectedIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <circle
      cx='12'
      cy='12'
      r='9'
    />
    <path d='M9 9l6 6M15 9l-6 6' />
  </svg>
)

export const SmoothIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <path d='M3 12c3-6 6 6 9 0s6-6 9 0' />
  </svg>
)

export const ImportIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <path d='M12 3v12m0 0l-4-4m4 4l4-4M4 19h16' />
  </svg>
)

export const ExportIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <path d='M12 15V3m0 0l-4 4m4-4l4 4M4 21h16' />
  </svg>
)

export const ViewIn3DIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <path d='M3 15V6a2 2 0 012-2h6l2 2h6a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2z' />
  </svg>
)

export const ViewIn2DIcon: React.FC<IconProps> = ({ className = base }) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    className={className}
  >
    <rect
      x='4'
      y='4'
      width='16'
      height='16'
      rx='2'
    />
  </svg>
)

// Registry so Sidebar can look icons up by shape type, same spirit as the
// draw2D/build3D registries.
export const shapeIconRegistry: Record<string, React.FC<IconProps>> = {
  rectangle: RectangleIcon,
  circle: CircleIcon,
  line: LineIcon,
  arrow: ArrowIcon,
  path: PathIcon,
  polygon: PolygonIcon,
}