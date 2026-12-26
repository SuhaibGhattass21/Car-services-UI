import type { CSSProperties } from 'react';
import { cn } from '@/shared/lib/cn';

/** The 3D set in public/art. When to use which: docs/brand/identity.md. */
export type ArtName =
  | 'badge'
  | 'calendar'
  | 'chart'
  | 'clipboard'
  | 'coins'
  | 'empty'
  | 'headset'
  | 'key'
  | 'lock'
  | 'parcel'
  | 'pin'
  | 'shield'
  | 'tow'
  | 'wrench';

interface ImageProps {
  src: string;
  width: number;
  height: number;
  className?: string;
  style?: CSSProperties;
  /** Load at once: only for the one picture at the top of a page. */
  eager?: boolean;
  /** Words for a screen reader. Leave it out when the text beside the picture already says it. */
  alt?: string;
}

/** Every picture of the portal. The files are small, sized once and cached for good, so they need no image server. */
export function Picture({ eager, alt = '', className, ...rest }: ImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={cn('select-none', className)}
    />
  );
}

/** One piece of the 3D set. `float` lets it breathe: at most one floating piece on a screen. */
export const Art = ({
  name,
  size,
  float,
  className,
  eager,
}: {
  name: ArtName;
  size: number;
  float?: boolean;
  className?: string;
  eager?: boolean;
}) => (
  <Picture
    src={`/art/${name}.webp`}
    width={size}
    height={size}
    eager={eager}
    className={cn('shrink-0 object-contain', float && 'art-float', className)}
  />
);

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('');

/** A face, or the first letters of the name. Decorative: the name is always written beside it. */
export function Avatar({
  name,
  photo,
  size = 36,
  className,
}: {
  name: string;
  photo?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={{ inlineSize: size, blockSize: size, fontSize: Math.round(size * 0.38) }}
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft leading-none font-semibold text-link',
        className,
      )}
    >
      {photo ? (
        <Picture src={photo} width={size} height={size} className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/** A photo in a rounded frame: a car, a part, a piece of evidence. Without one, the brand's empty tile. */
export const Photo = ({
  src,
  alt,
  className,
  width = 320,
  height = 240,
}: {
  src?: string;
  alt?: string;
  className?: string;
  width?: number;
  height?: number;
}) => (
  <span className={cn('block shrink-0 overflow-hidden rounded-md bg-sunken', className)}>
    {src && <Picture src={src} alt={alt} width={width} height={height} className="size-full object-cover" />}
  </span>
);
