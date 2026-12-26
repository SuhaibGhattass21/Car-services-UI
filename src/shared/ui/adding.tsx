'use client';

import { Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Button } from './button';
import { Drawer } from './drawer';
import { useUnsavedGuard } from './unsaved';

/**
 * The button that opens the form of a new record beside the list, so the list stays the page. The form keeps what was
 * typed when the panel closes by mistake: its state lives in the component around this one. `children` gets `close`.
 */
export function Adding({
  label,
  help,
  wide,
  primary = true,
  children,
}: {
  label: string;
  help?: string;
  wide?: boolean;
  primary?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  useUnsavedGuard(open && typed);
  return (
    <>
      <Button variant={primary ? 'primary' : undefined} onClick={() => setOpen(true)}>
        <Plus aria-hidden className="size-4" />
        {label}
      </Button>
      {open && (
        <Drawer open onOpenChange={setOpen} title={label} description={help} wide={wide}>
          <div className="contents" onInput={() => setTyped(true)}>
            {children(() => {
              setTyped(false);
              setOpen(false);
            })}
          </div>
        </Drawer>
      )}
    </>
  );
}
