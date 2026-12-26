'use client';

import { cn } from '@/shared/lib/cn';
import { type DialogProps, Frame } from './dialog';

/** A side panel for a record that stays beside the list. Same focus and Escape behaviour as `Dialog`. */
export const Drawer = ({ wide, ...props }: DialogProps & { wide?: boolean }) => (
  <Frame
    {...props}
    className={cn(
      'slide-in inset-y-0 end-0 content-start rounded-s-lg',
      wide ? 'w-[min(100%,52rem)]' : 'w-[min(100%,32rem)]',
    )}
  />
);
