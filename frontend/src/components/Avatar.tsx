'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}

const PALETTE = ['#e8d5c4', '#cfe0d4', '#d6d9ee', '#f0d9d9', '#e6e2c8', '#d9e8ec'];

function colorFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

/** Round avatar with an initial-letter fallback when there is no image. */
export default function Avatar({ name, src, size = 32, className }: AvatarProps) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size };

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name}
        style={style}
        onError={() => setBroken(true)}
        className={cn('rounded-full object-cover shrink-0', className)}
      />
    );
  }

  return (
    <span
      aria-hidden
      style={{ ...style, background: colorFor(name), fontSize: size * 0.42 }}
      className={cn(
        'rounded-full shrink-0 inline-flex items-center justify-center font-medium text-[#242424] select-none',
        className,
      )}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
