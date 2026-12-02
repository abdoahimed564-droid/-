import type { CSSProperties } from 'react';
import { getProfileFont } from '../lib/cosmetics';

interface StyledNameProps {
  name: string;
  fontId?: string | null;
  className?: string;
}

export function getDisplayNameStyle(fontId?: string | null): CSSProperties | undefined {
  if (!fontId || fontId === 'default') return undefined;
  const font = getProfileFont(fontId);
  if (font.id === 'default') return undefined;
  return {
    fontFamily: font.cssFamily,
    letterSpacing: font.letterSpacing,
    fontWeight: font.fontWeight,
    textTransform: font.textTransform,
  };
}

export function StyledName({ name, fontId, className = '' }: StyledNameProps) {
  const style = getDisplayNameStyle(fontId);
  return (
    <span className={className} style={style}>
      {name}
    </span>
  );
}
