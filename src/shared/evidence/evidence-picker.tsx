'use client';

import { CircleAlert, CircleCheck, FileText, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ClipboardEvent, type DragEvent, useEffect, useId, useRef, useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { Loader } from '@/shared/brand/loader';
import { useProblemText } from '@/shared/i18n/problem';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { UploadRejected, uploadFile, type UploadProgress } from './upload';

type Status = 'working' | 'clean' | 'rejected' | 'failed' | 'too_big' | 'wrong_type';
interface Item {
  key: string;
  file: File;
  progress?: UploadProgress;
  status: Status;
  assetId?: string;
  problem?: unknown;
  preview?: string;
}

const accepts = (accept: string | undefined, type: string) =>
  !accept ||
  accept
    .split(',')
    .map((a) => a.trim())
    .some((a) => (a.endsWith('/*') ? type.startsWith(a.slice(0, -1)) : a === type));

/**
 * Drop, choose or paste. Each file is hashed, sent and checked; the asset id is added to `value` only when the
 * file is clean. `onBusyChange(true)` while anything is still being checked: the form must not send then.
 * `accept` and `maxBytes` come from the form template or policy (OP-09). With none, nothing is refused here.
 */
export function EvidencePicker({
  value,
  onChange,
  purpose,
  target,
  previous,
  accept,
  maxBytes,
  label,
  onBusyChange,
  onFilesChange,
  pollEvery,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  purpose: string;
  target?: string;
  previous?: string;
  accept?: string;
  maxBytes?: number;
  label: string;
  onBusyChange?: (busy: boolean) => void;
  /** The clean files by name, so a screen can list what is about to be sent. */
  onFilesChange?: (files: { id: string; name: string }[]) => void;
  pollEvery?: number;
}) {
  const t = useTranslations('evidence');
  const problemText = useProblemText();
  const input = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const cancels = useRef(new Map<string, () => void>());
  const latest = useRef(value);
  const sent = useRef(onChange);
  useEffect(() => {
    latest.current = value;
    sent.current = onChange;
  });

  const busy = items.some((i) => i.status === 'working');
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  const cleanKey = items
    .filter((i) => i.status === 'clean')
    .map((i) => `${i.assetId}:${i.file.name}`)
    .join('|');
  useEffect(() => {
    onFilesChange?.(
      items
        .filter((i) => i.status === 'clean' && i.assetId)
        .map((i) => ({ id: i.assetId!, name: i.file.name })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanKey]);
  useEffect(() => () => cancels.current.forEach((c) => c()), []);

  const patch = (key: string, change: Partial<Item>) =>
    setItems((all) => all.map((i) => (i.key === key ? { ...i, ...change } : i)));

  const start = (file: File, key = crypto.randomUUID()) => {
    const run = uploadFile(file, {
      purpose,
      target,
      previous,
      pollEvery,
      onProgress: (progress) => patch(key, { progress }),
    });
    cancels.current.set(key, run.cancel);
    run.promise
      .then((assetId) => {
        patch(key, { status: 'clean', assetId });
        sent.current([...latest.current, assetId]);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'UploadCancelled') return;
        patch(
          key,
          error instanceof UploadRejected ? { status: 'rejected' } : { status: 'failed', problem: error },
        );
      })
      .finally(() => cancels.current.delete(key));
    return key;
  };

  const add = (files: File[]) => {
    const fresh: Item[] = files.map((file) => {
      const key = crypto.randomUUID();
      const status: Status = !accepts(accept, file.type)
        ? 'wrong_type'
        : maxBytes && file.size > maxBytes
          ? 'too_big'
          : 'working';
      return {
        key,
        file,
        status,
        preview:
          file.type.startsWith('image/') && typeof URL.createObjectURL === 'function'
            ? URL.createObjectURL(file)
            : undefined,
      };
    });
    setItems((all) => [...all, ...fresh]);
    fresh.filter((i) => i.status === 'working').forEach((i) => start(i.file, i.key));
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    add([...e.dataTransfer.files]);
  };
  const paste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files];
    if (!files.length) return;
    e.preventDefault();
    add(files);
  };
  const remove = (item: Item) => {
    cancels.current.get(item.key)?.();
    cancels.current.delete(item.key);
    if (item.preview) URL.revokeObjectURL(item.preview);
    setItems((all) => all.filter((i) => i.key !== item.key));
    if (item.assetId) onChange(value.filter((id) => id !== item.assetId));
  };

  const name = (i: Item) => i.file.name;
  const message = (i: Item) => {
    const n = { name: name(i) };
    switch (i.status) {
      case 'working':
        return t(i.progress?.phase ?? 'hashing', n);
      case 'clean':
        return t('clean', n);
      case 'rejected':
        return t('rejected', n);
      case 'too_big':
        return t('tooBig', {
          ...n,
          max: t('mb', { value: Math.round(((maxBytes ?? 0) / 1_048_576) * 10) / 10 }),
        });
      case 'wrong_type':
        return t('wrongType', n);
      default:
        return `${t('failed', n)} ${i.problem instanceof ApiProblem || i.problem ? problemText(i.problem) : ''}`;
    }
  };

  return (
    <div className="grid gap-3">
      <div
        role="group"
        aria-label={label}
        tabIndex={0}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        onPaste={paste}
        className={cn(
          'grid justify-items-center gap-2 rounded-md border-2 border-dashed border-line-strong bg-surface p-6 text-center',
          over && 'border-brand bg-accent-soft',
        )}
      >
        <p>
          {t('drop')}{' '}
          <label htmlFor={input} className="cursor-pointer font-semibold text-link underline">
            {t('choose')}
          </label>
        </p>
        <input
          id={input}
          type="file"
          multiple
          accept={accept}
          className="sr-only"
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
      </div>
      {busy && (
        <p role="status" className="text-sm text-muted">
          {t('busy')}
        </p>
      )}
      <ul className="sm:grid-cols-2 grid gap-2">
        {items.map((i) => (
          <li
            key={i.key}
            className={cn(
              'flex items-center gap-3 rounded-md border border-line bg-surface p-3',
              i.status === 'working' && 'opacity-60',
            )}
            aria-busy={i.status === 'working' || undefined}
          >
            {i.preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={i.preview} alt="" className="size-12 shrink-0 rounded-sm object-cover" />
            ) : (
              <FileText aria-hidden className="size-8 shrink-0 text-muted" />
            )}
            <div className="grid min-w-0 flex-1 gap-1 text-sm">
              <span className="flex items-center gap-2">
                {i.status === 'working' && <Loader label="" className="[&>svg]:w-6" />}
                {i.status === 'clean' && (
                  <CircleCheck aria-hidden className="size-4 shrink-0 text-success-fg" />
                )}
                {(i.status === 'rejected' ||
                  i.status === 'failed' ||
                  i.status === 'too_big' ||
                  i.status === 'wrong_type') && (
                  <CircleAlert aria-hidden className="size-4 shrink-0 text-danger-fg" />
                )}
                <span
                  className={cn(
                    'break-words',
                    i.status !== 'clean' && i.status !== 'working' && 'text-danger-fg',
                  )}
                >
                  {message(i)}
                </span>
              </span>
              {i.status === 'working' && i.progress?.fraction !== undefined && (
                <progress
                  max={1}
                  value={i.progress.fraction}
                  aria-label={t('uploading', { name: name(i) })}
                  className="h-1.5 w-full"
                />
              )}
            </div>
            {i.status === 'failed' && (
              <Button
                size="sm"
                onClick={() => {
                  patch(i.key, { status: 'working', problem: undefined });
                  start(i.file, i.key);
                }}
              >
                {t('retry')}
              </Button>
            )}
            <Button
              size="sm"
              variant="quiet"
              aria-label={
                i.status === 'working' ? `${t('cancel')} ${name(i)}` : t('remove', { name: name(i) })
              }
              onClick={() => remove(i)}
            >
              <X aria-hidden className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
