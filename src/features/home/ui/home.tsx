'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Boxes,
  ClipboardList,
  Headset,
  KeyRound,
  type LucideIcon,
  MapPin,
  Scale,
  Sparkles,
  Star,
  Truck,
  UsersRound,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, useCallback, useMemo, useState } from 'react';
import { type Desk, deskOf } from '@/domain/access';
import { stageOf } from '@/domain/stage';
import type { HomeChart, HomeJob, HomeNeed, HomePerson, HomeTile } from '@/shared/api/proposed';
import { cn } from '@/shared/lib/cn';
import { setCookie } from '@/shared/lib/cookie';
import { formatInt, formatMoney, formatMoneyShort } from '@/shared/lib/money';
import { formatDate, formatDay, formatTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Age, Plate, Ref } from '@/shared/ui/data';
import { Art, type ArtName, Avatar, Photo, Picture } from '@/shared/ui/picture';
import { BarsPlot, LinePlot, Spark } from '@/shared/ui/plots';
import { QueryView } from '@/shared/ui/query-view';
import { homeQuery } from '../api';
import { CountUp } from './count-up';

export const guideCookie = 'guide-off';

/** A page this person may open, given by the app, which owns the menu. */
export interface Shortcut {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
}

const art: Record<Desk, ArtName | 'car'> = {
  owner: 'car',
  executive: 'chart',
  customer_service: 'headset',
  operations: 'tow',
  technical: 'wrench',
  procurement: 'parcel',
  quality: 'shield',
  finance: 'coins',
  hr: 'calendar',
  staff: 'clipboard',
};
const guideArt: Record<Desk, [ArtName, ArtName, ArtName]> = {
  owner: ['clipboard', 'key', 'chart'],
  executive: ['calendar', 'chart', 'parcel'],
  customer_service: ['headset', 'clipboard', 'calendar'],
  operations: ['clipboard', 'tow', 'pin'],
  technical: ['wrench', 'calendar', 'shield'],
  procurement: ['parcel', 'clipboard', 'badge'],
  quality: ['shield', 'wrench', 'clipboard'],
  finance: ['coins', 'clipboard', 'key'],
  hr: ['calendar', 'clipboard', 'badge'],
  staff: ['badge', 'clipboard', 'calendar'],
};
/** The menu item each guide step opens. Kept beside the words in messages/home. */
export const guidePages: Record<Desk, [string, string, string]> = {
  owner: ['approvals', 'teamAccess', 'reports'],
  executive: ['reports', 'reports', 'exports'],
  customer_service: ['emergency', 'requests', 'support'],
  operations: ['dispatch', 'map', 'jobs'],
  technical: ['workOrders', 'workshop', 'quality'],
  procurement: ['parts', 'orders', 'partners'],
  quality: ['quality', 'workOrders', 'quality'],
  finance: ['payments', 'invoices', 'cash'],
  hr: ['roster', 'attendance', 'training'],
  staff: ['me', 'work', 'me'],
};

const order = (i: number) => ({ '--i': i }) as CSSProperties;

function Card({
  title,
  more,
  children,
  className,
}: {
  title: string;
  more?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'grid min-w-0 content-start gap-4 rounded-card border border-line bg-surface p-5 shadow-card',
        className,
      )}
    >
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  );
}

const More = ({ href, children }: { href: string; children: string }) => (
  <Link
    href={href as Route}
    className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-link hover:underline"
  >
    {children}
    <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
  </Link>
);

function Hero({
  desk,
  needs,
  guide,
  onGuide,
}: {
  desk: Desk;
  needs?: HomeNeed[];
  guide: boolean;
  onGuide: () => void;
}) {
  const t = useTranslations('home');
  const locale = useLocale();
  const who = useSession().profile;
  const [now] = useState(() => new Date());
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(now)); // prettier-ignore
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const picture = art[desk];
  return (
    <header className="night grid items-center gap-6 rounded-lg p-6 md:grid-cols-[1fr_auto] md:p-8">
      <div className="grid gap-3">
        <p className="text-sm text-nav-muted">{formatDate(now.toISOString(), locale)}</p>
        <h1 className="text-2xl font-bold md:text-3xl">
          {who ? t(part, { name: who.name.split(' ')[0]! }) : t('plain')}
        </h1>
        <p className="max-w-prose text-lg text-nav-muted">
          {t(`lines.${desk}`)} {needs && desk !== 'executive' && t('waiting', { count: needs.length })}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          {needs?.[0] && (
            <Button asChild variant="primary">
              <Link href={needs[0].href as Route}>
                {t('start')}
                <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
              </Link>
            </Button>
          )}
          <Button
            variant="quiet"
            className="text-nav-ink hover:bg-nav-ink/10 active:bg-nav-ink/10"
            aria-expanded={guide}
            onClick={onGuide}
          >
            <Sparkles aria-hidden className="size-4" />
            {guide ? t('guideHide') : t('guideShow')}
          </Button>
        </div>
      </div>
      {picture === 'car' ? (
        <span className="floor drive-in block max-md:hidden">
          <Picture eager src="/art/car-front.webp" width={414} height={190} className="w-80 lg:w-[26rem]" />
        </span>
      ) : (
        <span className="floor drive-in block max-md:hidden">
          <Art name={picture} size={176} float eager className="me-6" />
        </span>
      )}
    </header>
  );
}

function Guide({ desk, shortcuts }: { desk: Desk; shortcuts: Shortcut[] }) {
  const t = useTranslations('home');
  return (
    <section aria-label={t('guideTitle')} className="fade grid gap-3">
      <h2 className="text-lg font-semibold">{t('guideTitle')}</h2>
      <ol className="grid gap-4 md:grid-cols-3">
        {(['1', '2', '3'] as const).map((n, i) => {
          const title = t(`guide.${desk}.${n}.title`);
          const to = shortcuts.find((x) => x.id === guidePages[desk][i]);
          const inside = (
            <>
              <Art name={guideArt[desk][i]!} size={72} />
              <span className="grid content-start gap-1">
                <span className="font-semibold">
                  {i + 1}
                  {'. '}
                  {title}
                </span>
                <span className="text-sm text-muted">{t(`guide.${desk}.${n}.text`)}</span>
              </span>
            </>
          );
          const box =
            'rise flex h-full items-center gap-4 rounded-card border border-line bg-surface p-4 shadow-card';
          return (
            <li key={n}>
              {to ? (
                <Link href={to.href as Route} className={cn(box, 'lift')} style={order(i)}>
                  {inside}
                </Link>
              ) : (
                <div className={box} style={order(i)}>
                  {inside}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function useFormat() {
  const locale = useLocale();
  const t = useTranslations('home');
  return useCallback(
    (unit: HomeTile['unit'], exact = false) =>
      (n: number) =>
        unit === 'money'
          ? (exact ? formatMoney : formatMoneyShort)(n, locale)
          : unit === 'percent'
            ? `${formatInt(n, locale)}%`
            : unit === 'minutes'
              ? t('minutes', { value: formatInt(n, locale) })
              : unit === 'rating'
                ? n.toFixed(1)
                : formatInt(n, locale),
    [locale, t],
  );
}

function Tile({ tile: x, i }: { tile: HomeTile; i: number }) {
  const t = useTranslations('home');
  const format = useFormat();
  const write = useMemo(() => format(x.unit), [format, x.unit]);
  const good = x.change !== undefined && x.change > 0 === (x.better === 'up');
  const Arrow = (x.change ?? 0) > 0 ? ArrowUpRight : ArrowDownRight;
  const inside = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className="text-sm font-semibold text-muted">{t(`tiles.${x.id}` as 'tiles.open_jobs')}</span>
        {x.unit === 'rating' ? (
          <Star aria-hidden className="size-5 shrink-0 fill-chart-3 text-chart-3" />
        ) : (
          x.trend && <Spark points={x.trend} className="w-20 shrink-0" />
        )}
      </span>
      <span className="ltr-data text-3xl font-bold whitespace-nowrap">
        <CountUp value={x.value} format={write} />
      </span>
      {x.change !== undefined && (
        <span
          className={cn(
            'flex items-center gap-1 text-sm font-semibold',
            good ? 'text-success-fg' : 'text-danger-fg',
          )}
        >
          <Arrow aria-hidden className="size-4" />
          <span className="font-medium">
            {t('change', { value: `${x.change > 0 ? '+' : ''}${x.change}%` })}
          </span>
        </span>
      )}
    </>
  );
  const box =
    'rise grid h-full content-start gap-2 rounded-card border border-line bg-surface p-5 shadow-card';
  return x.href ? (
    <Link href={x.href as Route} className={cn(box, 'lift')} style={order(i)}>
      {inside}
    </Link>
  ) : (
    <div className={box} style={order(i)}>
      {inside}
    </div>
  );
}

const needIcon: Record<HomeNeed['kind'], LucideIcon> = {
  request: ClipboardList,
  dispatch: Truck,
  approval: Scale,
  money: Banknote,
  part: Boxes,
  quality: Wrench,
  people: UsersRound,
  support: Headset,
  custody: Warehouse,
  access: KeyRound,
};

function Needs({ needs }: { needs: HomeNeed[] }) {
  const t = useTranslations('home');
  if (!needs.length)
    return (
      <div className="grid justify-items-center gap-2 py-6 text-center text-muted">
        <Art name="empty" size={140} />
        <p>{t('needsEmpty')}</p>
      </div>
    );
  return (
    <ul className="grid gap-1">
      {needs.map((n, i) => {
        const Icon = needIcon[n.kind];
        return (
          <li key={n.id} className="rise" style={order(i)}>
            <Link
              href={n.href as Route}
              className="openable flex items-center gap-4 overflow-hidden rounded-md px-3 py-2.5"
            >
              <span className="relative shrink-0">
                {n.photo ? (
                  n.kind === 'people' || n.kind === 'access' ? (
                    <Avatar name={n.detail} photo={n.photo} size={48} />
                  ) : (
                    <Photo src={n.photo} className="size-12" />
                  )
                ) : (
                  <span
                    aria-hidden
                    className="grid size-12 place-items-center rounded-md bg-accent-soft text-brand"
                  >
                    <Icon className="size-5" />
                  </span>
                )}
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="truncate font-semibold">{n.title}</span>
                <span className="truncate text-sm text-muted">{n.detail}</span>
              </span>
              <span className="grid shrink-0 justify-items-end gap-1 text-sm text-muted">
                {n.urgent ? (
                  <span className="rounded-full bg-danger-bg px-2.5 py-0.5 text-xs font-semibold text-danger-fg">
                    {t('urgent')}
                  </span>
                ) : (
                  <span className="rounded-full bg-neutral-bg px-2.5 py-0.5 text-xs font-medium text-neutral-fg">
                    {t(`needKinds.${n.kind}`)}
                  </span>
                )}
                {n.at && <Age at={n.at} />}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function JobCard({ job: j, i }: { job: HomeJob; i: number }) {
  const t = useTranslations('home');
  const s = useTranslations('record.stage');
  const locale = useLocale();
  const stage = stageOf({
    job: j.state,
    custody: j.custody ? 'held' : null,
    workOrders: j.working ? ['in_progress'] : [],
  });
  const name = s(stage.stops[stage.at]!);
  const inside = (
    <>
      <span className="relative block h-36 overflow-hidden rounded-t-card bg-sunken">
        {j.photo && (
          <Picture
            src={j.photo}
            width={480}
            height={320}
            className="size-full object-cover transition-transform duration-(--travel) ease-brand group-hover:scale-105"
          />
        )}
        <span className="absolute start-3 top-3 rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-ink shadow-card">
          <Ref>{j.ref}</Ref>
        </span>
      </span>
      <span className="grid gap-3 p-4">
        <span className="flex items-start justify-between gap-2">
          <span className="grid min-w-0">
            <span className="truncate font-semibold">{j.car}</span>
            <span className="truncate text-sm text-muted">{j.customer}</span>
          </span>
          {j.plate && <Plate>{j.plate}</Plate>}
        </span>
        {j.place && (
          <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
            <MapPin aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{j.place}</span>
          </span>
        )}
        <span className="grid gap-2">
          <span className="flex gap-1" aria-hidden>
            {stage.stops.map((x, k) => (
              <span
                key={x}
                className={cn(
                  'h-1.5 flex-1 rounded-full',
                  k < stage.at
                    ? 'bg-action'
                    : k === stage.at
                      ? cn('bg-brand', stage.moving && 'pulse')
                      : 'bg-line',
                )}
              />
            ))}
          </span>
          <span className="flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold">
              <span aria-hidden>{name}</span>
              <span className="sr-only">
                {t('step', { at: stage.at + 1, all: stage.stops.length, name })}
              </span>
            </span>
            {j.eta ? (
              <span className="text-muted">{t('eta', { time: formatTime(j.eta, locale) })}</span>
            ) : (
              j.lead && (
                <span className="flex min-w-0 items-center gap-2 text-muted">
                  <Avatar name={j.lead} photo={j.lead_photo} size={24} />
                  <span className="truncate">{j.lead}</span>
                </span>
              )
            )}
          </span>
        </span>
      </span>
    </>
  );
  const box = 'group rise block h-full rounded-card border border-line bg-surface shadow-card';
  return j.href ? (
    <Link href={j.href as Route} className={cn(box, 'lift')} style={order(i)}>
      {inside}
    </Link>
  ) : (
    <div className={box} style={order(i)}>
      {inside}
    </div>
  );
}

const statusTone: Record<HomePerson['status'], string> = {
  working: 'bg-progress-bg text-progress-fg',
  free: 'bg-success-bg text-success-fg',
  late: 'bg-danger-bg text-danger-fg',
  off: 'bg-neutral-bg text-neutral-fg',
  leave: 'bg-waiting-bg text-waiting-fg',
};
function People({ people }: { people: HomePerson[] }) {
  const t = useTranslations('home');
  if (!people.length) return <p className="py-6 text-center text-muted">{t('peopleEmpty')}</p>;
  return (
    <ul className="grid gap-3">
      {people.map((p) => (
        <li key={p.id} className="flex items-center gap-3">
          <Avatar name={p.name} photo={p.photo} size={40} />
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-semibold">{p.name}</span>
            <span className="truncate text-sm text-muted">
              {p.title}
              {p.note && ` · ${p.note}`}
            </span>
          </span>
          <span
            className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold', statusTone[p.status])}
          >
            {t(`status.${p.status}`)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Chart({ chart: c }: { chart: HomeChart }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const format = useFormat();
  const name = c.id as 'income';
  const props = {
    label: t(`charts.${name}`),
    series: t(`series.${name}`),
    compare: c.points.some((p) => p.compare !== undefined) ? t(`compare.${name}`) : undefined,
    format: format(c.unit, true),
    short: format(c.unit),
    points: c.points.map((p) => ({
      name: p.label ?? formatDay(p.day!, locale),
      value: p.value,
      compare: p.compare,
    })),
  };
  return (
    <div className="min-w-0 rounded-card border border-line bg-surface p-5 shadow-card">
      {c.shape === 'area' ? <LinePlot {...props} /> : <BarsPlot {...props} ordered={!!c.points[0]?.day} />}
    </div>
  );
}

/** The first screen after sign-in. One component for every desk: the server decides what is in it. */
export function HomePage({ shortcuts, guided }: { shortcuts: Shortcut[]; guided: boolean }) {
  const t = useTranslations('home');
  const desk = deskOf(useSession());
  const query = useQuery(homeQuery());
  const [guide, setGuide] = useState(guided);
  const toggle = () => {
    setCookie(guideCookie, guide ? '1' : '0');
    setGuide(!guide);
  };
  const first = shortcuts.filter((s) => s.id !== 'home').slice(0, 6);
  return (
    <div className="grid gap-6">
      <Hero desk={desk} needs={query.data?.needs} guide={guide} onGuide={toggle} />
      {guide && (
        <div className="relative">
          <Guide desk={desk} shortcuts={shortcuts} />
          <button
            type="button"
            aria-label={t('guideHide')}
            onClick={toggle}
            className="absolute end-0 top-0 grid size-8 place-items-center rounded-md text-muted hover:bg-sunken"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
      {first.length > 0 && (
        <nav aria-label={t('quick')} className="flex flex-wrap gap-3">
          {first.map((s) => (
            <Link
              key={s.id}
              href={s.href as Route}
              className="lift inline-flex h-11 items-center gap-2.5 rounded-full border border-line bg-surface ps-3 pe-5 text-sm font-semibold shadow-card"
            >
              <s.icon aria-hidden className="size-5 text-brand" />
              {s.label}
            </Link>
          ))}
        </nav>
      )}
      <QueryView query={query} empty={t('needsEmpty')}>
        {(home) => (
          <div className="grid gap-6">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {home.tiles.map((x, i) => (
                <Tile key={x.id} tile={x} i={i} />
              ))}
            </div>
            {desk !== 'executive' && (
              <div
                className={cn(
                  'grid items-start gap-6',
                  home.people.length > 0 && 'lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]',
                )}
              >
                <Card title={t('needs')} more={<More href="/work">{t('needsAll')}</More>}>
                  <Needs needs={home.needs} />
                </Card>
                {home.people.length > 0 && (
                  <Card title={t('people')}>
                    <People people={home.people} />
                  </Card>
                )}
              </div>
            )}
            {home.jobs.length > 0 && (
              <section className="grid gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{t('jobs')}</h2>
                  {shortcuts.some((s) => s.id === 'jobs') && <More href="/jobs">{t('jobsAll')}</More>}
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {home.jobs.map((j, i) => (
                    <JobCard key={j.id} job={j} i={i} />
                  ))}
                </div>
              </section>
            )}
            <div
              className={cn(
                'grid gap-6',
                home.charts.length > 1 && 'lg:grid-cols-2 lg:[&>*:last-child:nth-child(odd)]:col-span-2',
              )}
            >
              {home.charts.map((c) => (
                <Chart key={c.id} chart={c} />
              ))}
            </div>
          </div>
        )}
      </QueryView>
    </div>
  );
}
