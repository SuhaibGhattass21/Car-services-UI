'use client';

import { type DialogProps, Frame } from './dialog';

/** A side panel for a record that stays beside the list. Same focus and Escape behaviour as `Dialog`. */
export const Drawer = (props: DialogProps) => (
  <Frame {...props} className="inset-y-0 end-0 w-[min(100%,28rem)] rounded-s-lg" />
);
