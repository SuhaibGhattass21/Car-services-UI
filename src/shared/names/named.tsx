'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import { cn } from '@/shared/lib/cn';
import { Plate, Ref } from '@/shared/ui/data';
import { Avatar, Photo } from '@/shared/ui/picture';
import { nameQuery } from './api';

const short = (id: string) => id.slice(0, 8);

/** Names for a list of ids, for places that need plain text: the options of a select, a label for a screen reader. */
export function useNames(ids: (string | null | undefined)[]) {
  const wanted = [...new Set(ids.filter((x): x is string => !!x))];
  const answers = useQueries({ queries: wanted.map(nameQuery) });
  const map = new Map(answers.flatMap((a) => (a.data ? [[a.data.id, a.data] as const] : [])));
  return (id: string) => {
    const e = map.get(id);
    return e ? (e.detail && e.kind !== 'person' ? `${e.label} · ${e.detail}` : e.label) : short(id);
  };
}

/**
 * A record by its id, in words a person can read: a face and a name, a car with its photo and plate, a reference with
 * its car. Until the name is known, and for a record this person may not read, it is the short reference.
 */
export function Named({
  id,
  link,
  detail,
  picture = true,
  className,
}: {
  id: string;
  /** Lead to the record. Leave it out inside a row or a card that is already a link. */
  link?: boolean;
  /** Show the second line: a title, a plate, the car of a job. */
  detail?: boolean;
  picture?: boolean;
  className?: string;
}) {
  const { data: e } = useQuery(nameQuery(id));
  if (!e) return <Ref className={className}>{short(id)}</Ref>;
  const size = detail ? 40 : 28;
  const inside = (
    <>
      {picture &&
        (e.kind === 'person' || e.kind === 'customer' ? (
          <Avatar name={e.label} photo={e.photo} size={size} />
        ) : (
          e.photo && (
            <Photo src={e.photo} className={detail ? 'h-10 w-14 rounded-sm' : 'h-7 w-10 rounded-sm'} />
          )
        ))}
      <span className="grid min-w-0">
        <span className="truncate font-semibold">{e.label}</span>
        {detail && e.detail && <span className="truncate text-sm font-normal text-muted">{e.detail}</span>}
      </span>
    </>
  );
  const box = cn('inline-flex max-w-full min-w-0 items-center gap-2.5 align-middle', className);
  return link && e.href ? (
    <Link href={e.href as Route} className={cn(box, 'text-link hover:underline')}>
      {inside}
    </Link>
  ) : (
    <span className={box}>{inside}</span>
  );
}

/** A car in a table: its photo, its name and its plate. Without the name, the plate the caller already knows. */
export function CarCell({ id, plate }: { id: string; plate?: string }) {
  const { data: e } = useQuery(nameQuery(id));
  const number = plate ?? e?.detail;
  if (!e) return number ? <Plate>{number}</Plate> : <Ref>{short(id)}</Ref>;
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-3 align-middle">
      <Photo src={e.photo} className="h-11 w-16 rounded-sm max-md:hidden" />
      <span className="grid min-w-0 justify-items-start gap-1">
        <span className="truncate text-sm font-semibold">{e.label}</span>
        {number && <Plate>{number}</Plate>}
      </span>
    </span>
  );
}

/** The picture at the top of a record: a car in a wide frame, a person in a circle. Nothing when there is no picture. */
export function Cover({ id }: { id: string }) {
  const { data: e } = useQuery(nameQuery(id));
  if (!e) return null;
  return e.kind === 'person' || e.kind === 'customer' ? (
    <Avatar name={e.label} photo={e.photo} size={72} />
  ) : (
    e.photo && <Photo src={e.photo} className="h-14 w-20 md:h-24 md:w-36" />
  );
}

/** Under a reference: what it is about, in words. Silent when the reference already says it. */
export function SubjectName({ id, besides }: { id: string; besides: string }) {
  const { data: e } = useQuery(nameQuery(id));
  const words = [e?.label, e?.detail].filter((x) => x && !besides.includes(x)).join(' · ');
  return words ? <p className="font-medium text-muted md:truncate">{words}</p> : null;
}

/** Words the row already has, with the picture the company has for them: a face, a part, a van. */
export function Pictured({
  id,
  round,
  children,
}: {
  id: string;
  /** A person: a round photo, or the first letters of the name. */
  round?: boolean;
  children: string;
}) {
  const { data: e } = useQuery(nameQuery(id));
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-3 align-middle">
      {round ? (
        <Avatar name={children} photo={e?.photo} size={36} />
      ) : (
        <Photo src={e?.photo} className="h-10 w-14 rounded-sm" />
      )}
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/** What a record is about: the car of a job, of a quote, of an invoice. The photo and the car's name, not the reference. */
export function About({ id }: { id: string }) {
  const { data: e } = useQuery(nameQuery(id));
  if (!e) return <Ref>{short(id)}</Ref>;
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-3 align-middle">
      {e.photo && <Photo src={e.photo} className="h-10 w-14 rounded-sm" />}
      <span className="text-sm font-semibold md:truncate">{e.detail ?? e.label}</span>
    </span>
  );
}

/** The small picture at the start of a row, and beside it what the row is about. Nothing until the name is known. */
export function useAbout(id: string) {
  const { data: e } = useQuery(nameQuery(id));
  const person = e?.kind === 'person' || e?.kind === 'customer';
  return {
    text: e ? (person ? e.label : (e.detail ?? e.label)) : undefined,
    picture: !e ? null : person ? (
      <Avatar name={e.label} photo={e.photo} size={48} />
    ) : e.photo ? (
      <Photo src={e.photo} className="h-12 w-16 rounded-sm" />
    ) : null,
  };
}

/** Only that small picture, for a row that has its own words. */
export const Thumb = ({ id }: { id: string }) => useAbout(id).picture;
