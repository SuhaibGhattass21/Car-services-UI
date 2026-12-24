'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Film, ZoomIn } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Loader } from '@/shared/brand/loader';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { accessQuery } from './api';

export interface EvidenceItem {
  id: string;
  mediaType: string;
  /** What the file shows, in words. Used as the picture's alt text. */
  label: string;
}

/** Ask for a link; if the file will not load (the link expired), ask for a new one, once. */
function useLink(id: string, scope: 'thumb' | 'view', enabled: boolean) {
  const query = useQuery({ ...accessQuery(id, scope), enabled });
  const [errors, setErrors] = useState(0);
  return {
    url: query.data?.url,
    failed: query.isError || errors >= 2,
    expired: () => {
      setErrors((n) => n + 1);
      if (errors === 0) void query.refetch();
    },
  };
}

function Viewer({ item, onClose }: { item: EvidenceItem; onClose: () => void }) {
  const t = useTranslations('evidence');
  const link = useLink(item.id, 'view', true);
  const [zoom, setZoom] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={item.label}>
      <div className="grid max-h-[70dvh] place-items-center overflow-auto">
        {!link.url && !link.failed && <Loader label={t('open', { name: item.label })} />}
        {link.failed && <p role="alert">{t('loadFailed')}</p>}
        {link.url && item.mediaType.startsWith('image/') && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={link.url}
            alt={item.label}
            onError={link.expired}
            className={zoom ? 'max-w-none' : 'max-h-[70dvh] max-w-full'}
          />
        )}
        {link.url && item.mediaType.startsWith('video/') && (
          <video src={link.url} controls onError={link.expired} className="max-h-[70dvh] max-w-full" />
        )}
      </div>
      {item.mediaType.startsWith('image/') && (
        <Button onClick={() => setZoom((z) => !z)} aria-pressed={zoom}>
          <ZoomIn aria-hidden className="size-4" />
          {t('zoom')}
        </Button>
      )}
    </Dialog>
  );
}

function Thumb({ item, visible }: { item: EvidenceItem; visible: boolean }) {
  const thumb = useLink(item.id, 'thumb', visible);
  if (thumb.url)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={thumb.url}
        alt={item.label}
        loading="lazy"
        onError={thumb.expired}
        className="size-full object-cover"
      />
    );
  return visible && !thumb.failed ? (
    <Loader label="" />
  ) : (
    <FileText aria-hidden className="size-8 text-muted" />
  );
}

function Tile({ item }: { item: EvidenceItem }) {
  const t = useTranslations('evidence');
  const client = useQueryClient();
  const box = useRef<HTMLLIElement>(null);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const isImage = item.mediaType.startsWith('image/');
  const isVideo = item.mediaType.startsWith('video/');

  // Thumbnails ask for their link only once they are on screen.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setVisible(true);
    const seen = new IntersectionObserver(([e]) => e?.isIntersecting && setVisible(true), {
      rootMargin: '200px',
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const openIt = async () => {
    if (isImage || isVideo) return setOpen(true);
    // A PDF or anything else: a fresh link, in a new tab that cannot reach this page.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    const { url } = await client.fetchQuery(accessQuery(item.id, 'view'));
    if (tab) tab.location.href = url;
  };

  return (
    <li ref={box} className="grid gap-1">
      <button
        type="button"
        onClick={() => void openIt()}
        aria-label={t('open', { name: item.label })}
        className="openable relative grid aspect-square place-items-center overflow-hidden rounded-md border border-line bg-sunken"
      >
        {isImage ? (
          <Thumb item={item} visible={visible} />
        ) : isVideo ? (
          <Film aria-hidden className="size-8 text-muted" />
        ) : (
          <FileText aria-hidden className="size-8 text-muted" />
        )}
      </button>
      <span className="truncate text-sm text-muted">{item.label}</span>
      {open && <Viewer item={item} onClose={() => setOpen(false)} />}
    </li>
  );
}

/** Thumbnails load when seen. Opening one asks for a new link; the link is never kept. */
export function EvidenceGrid({ items }: { items: EvidenceItem[] }) {
  return (
    <ul className="sm:grid-cols-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <Tile key={item.id} item={item} />
      ))}
    </ul>
  );
}
