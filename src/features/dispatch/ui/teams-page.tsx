'use client';

import { useQuery } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { useState } from 'react';
import { useWord, Word } from '@/shared/i18n/word';
import { activeAt } from '@/shared/lib/period';
import { Named } from '@/shared/names/named';
import { DistrictPicker, StaffPicker } from '@/shared/pickers/pickers';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Team,
  type TeamMember,
  districtsQuery,
  teamMembersQuery,
  teamsQuery,
  useAddMember,
  useCreateTeam,
  useMoveDistrict,
  useSetAvailability,
} from '../api';
import { groupByDistrict, skillsOf, statusTone, statuses } from '../rules';

type Kind = 'status' | 'move' | 'member';

function Act({ team, kind, onClose }: { team: Team; kind: Kind; onClose: () => void }) {
  const t = useTranslations('teams');
  const toast = useToast();
  const setStatus = useSetAvailability(team);
  const move = useMoveDistrict(team);
  const add = useAddMember(team);
  const [status, setS] = useState<Team['status']>(team.status);
  const [district, setD] = useState<string | null>(null);
  const [staff, setStaff] = useState<string | null>(null);
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const facts = [
    { label: t('status'), value: t(`statuses.${team.status}`) },
    { label: 'v', value: team.version },
  ];
  const open = { open: true, onOpenChange: (o: boolean) => !o && onClose() };
  if (kind === 'status')
    return (
      <Decision
        {...open}
        title={t('statusTitle', { team: team.name })}
        facts={facts}
        confirm={t('setStatus')}
        reason={{ label: t('reason'), required: true }}
        command={setStatus}
        input={(reason) => ({ status, reason })}
        ready={status !== team.status}
        onDone={() => toast(t('statusChanged'))}
      >
        <Field label={t('newStatus')} required>
          <Select
            bare
            value={status}
            onChange={(v) => setS(v as Team['status'])}
            options={statuses.map((s) => ({ value: s, label: t(`statuses.${s}`) }))}
          />
        </Field>
        {team.status === 'busy' && <p className="text-sm text-muted">{t('busyHelp')}</p>}
      </Decision>
    );
  if (kind === 'move')
    return (
      <Decision
        {...open}
        title={t('moveTitle', { team: team.name })}
        facts={facts}
        confirm={t('moveDistrict')}
        command={move}
        input={() => ({ district: district!, starts: starts! })}
        ready={!!district && !!starts}
        onDone={() => toast(t('moved'))}
      >
        <p className="text-sm text-muted">{t('moveHelp')}</p>
        <Field label={t('district')} required>
          <DistrictPicker value={district} onChange={setD} />
        </Field>
        <Field label={t('effective')} required>
          <DateTimeInput value={starts} onChange={setStarts} />
        </Field>
      </Decision>
    );
  return (
    <Decision
      {...open}
      title={t('memberTitle', { team: team.name })}
      facts={facts}
      confirm={t('addMember')}
      command={add}
      input={() => ({ staff: staff!, starts: starts!, ...(ends ? { ends } : {}) })}
      ready={!!staff && !!starts}
      onDone={() => toast(t('memberAdded'))}
      blocker={({ code, department }) => (
        <>{department ? t('conflict', { other: department }) : <Word code={code} />}</>
      )}
    >
      <Field label={t('person')} required>
        <StaffPicker value={staff} onChange={setStaff} />
      </Field>
      <Field label={t('starts')} required>
        <DateTimeInput value={starts} onChange={setStarts} />
      </Field>
      <Field label={t('ends')}>
        <DateTimeInput value={ends} onChange={setEnds} />
      </Field>
    </Decision>
  );
}

function TeamCard({
  team,
  crew,
  now,
  open,
}: {
  team: Team;
  crew: TeamMember[];
  now: number;
  open: (k: Kind) => void;
}) {
  const t = useTranslations('teams');
  const skills = skillsOf(team);
  const word = useWord();
  return (
    <li className="grid gap-3 rounded-card border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          {team.name}
          <ToneBadge tone={statusTone[team.status]}>{t(`statuses.${team.status}`)}</ToneBadge>
        </h3>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button size="sm" aria-label={t('actions', { team: team.name })}>
              <Ellipsis aria-hidden className="size-4" />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              className="z-50 min-w-52 rounded-md border border-line bg-raised p-1 shadow-float"
            >
              {(
                [
                  ['status', 'setStatus'],
                  ['move', 'moveDistrict'],
                  ['member', 'addMember'],
                ] as const
              ).map(([k, label]) => (
                <DropdownMenu.Item
                  key={k}
                  onSelect={() => open(k)}
                  className="flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                >
                  {t(label)}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      <p className="text-sm text-muted">
        {skills.length ? `${t('skills')}: ${skills.map(word).join(', ')}` : t('noSkills')}
      </p>
      <div className="grid gap-1">
        <h4 className="text-sm font-semibold">{t('crew')}</h4>
        {crew.length === 0 ? (
          <p className="text-sm text-muted">{t('noCrew')}</p>
        ) : (
          <ul className="grid gap-1">
            {crew.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <Named id={m.staff} />
                <span className="flex items-center gap-2 text-muted">
                  <Age at={m.starts} />
                  {m.ends && <span>{t('until', { time: m.ends.slice(0, 10) })}</span>}
                  {!activeAt(m, now) && <ToneBadge tone="neutral">{t('notActive')}</ToneBadge>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

function NewTeam() {
  const t = useTranslations('teams');
  const toast = useToast();
  const create = useCreateTeam();
  const [district, setDistrict] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [skills, setSkills] = useState('');
  const [tried, setTried] = useState(false);
  return (
    <Adding label={t('create')}>
      {(close) => (
        <div className="grid gap-4">
          <div className="grid gap-3">
            <Field
              label={t('district')}
              required
              error={tried && !district ? { message: 'required' } : undefined}
            >
              <DistrictPicker value={district} onChange={setDistrict} />
            </Field>
            <Field
              label={t('name')}
              required
              error={tried && !name.trim() ? { message: 'required' } : undefined}
            >
              <TextInput value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label={t('skillsInput')}>
              <TextInput value={skills} onChange={(e) => setSkills(e.target.value)} />
            </Field>
          </div>
          <div>
            <Button
              variant="primary"
              busy={create.isPending}
              onClick={() => {
                setTried(true);
                if (!district || !name.trim()) return;
                create.mutate(
                  {
                    district,
                    name: name.trim(),
                    skills: skills
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                  {
                    onSuccess: () => {
                      close();
                      toast(t('created'));
                      setName('');
                      setSkills('');
                      setTried(false);
                    },
                  },
                );
              }}
            >
              {t('create')}
            </Button>
          </div>
        </div>
      )}
    </Adding>
  );
}

export function TeamsPage() {
  const t = useTranslations('teams');
  const teams = useQuery(teamsQuery());
  const members = useQuery(teamMembersQuery());
  const districts = useQuery(districtsQuery());
  const [dialog, setDialog] = useState<{ kind: Kind; team: Team } | null>(null);
  const [now] = useState(() => Date.now());
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <NewTeam />
      </div>
      <QueryView query={teams} empty={t('empty')}>
        {(page) => (
          <div className="grid gap-6">
            {groupByDistrict(page.items, districts.data?.items ?? []).map((g) => (
              <section key={g.district} aria-label={g.name ?? t('unknownDistrict')} className="grid gap-3">
                <h2 className="text-xl font-semibold">{g.name ?? t('unknownDistrict')}</h2>
                <ul className="grid gap-3 md:grid-cols-2">
                  {g.teams.map((team) => (
                    <TeamCard
                      key={team.id}
                      team={team}
                      now={now}
                      crew={(members.data?.items ?? []).filter((m) => m.team === team.id)}
                      open={(kind) => setDialog({ kind, team })}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </QueryView>
      {dialog && <Act team={dialog.team} kind={dialog.kind} onClose={() => setDialog(null)} />}
    </div>
  );
}
