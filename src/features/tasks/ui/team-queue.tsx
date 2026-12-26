'use client';

import { useQuery } from '@tanstack/react-query';
import { Ellipsis } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { type ReactNode, useState } from 'react';
import { hasRole } from '@/domain/roles';
import { Word } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { StaffPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Drawer } from '@/shared/ui/drawer';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Timeline } from '@/shared/ui/timeline';
import { useToast } from '@/shared/ui/toast';
import {
  type Task,
  tasksQuery,
  transitionsQuery,
  useCancelTask,
  useParallel,
  useReassign,
  useRoute,
} from '../api';
import { byUrgency, canApprove, canCancelTask, canParallel, canReassign, canReturn } from '../rules';
import { TaskRow } from './task-row';

type Kind = 'approve' | 'return' | 'reassign' | 'cancel' | 'parallel' | 'history';

const facts = (t: ReturnType<typeof useTranslations<'tasks'>>, task: Task) => [
  { label: t('kind'), value: <Word code={task.kind} /> },
  { label: t('target'), value: <Named id={task.target} /> },
  { label: 'v', value: task.version },
];

function ApproveReturn({
  task,
  kind,
  onClose,
}: {
  task: Task;
  kind: 'approve' | 'return';
  onClose: () => void;
}) {
  const t = useTranslations('tasks');
  const toast = useToast();
  const route = useRoute(task);
  const approving = kind === 'approve';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(approving ? 'team.approveTitle' : 'team.returnTitle')}
      facts={facts(t, task)}
      confirm={t(approving ? 'team.approve' : 'team.return')}
      danger={!approving}
      reason={approving ? undefined : { label: t('team.reason'), required: true }}
      command={route}
      input={(reason) =>
        approving ? { decision: 'approve' as const } : { decision: 'return' as const, reason }
      }
      onDone={() => toast(t(approving ? 'team.approved' : 'team.returned'))}
    />
  );
}

function Reassign({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useTranslations('tasks');
  const toast = useToast();
  const reassign = useReassign(task);
  const [staff, setStaff] = useState<string | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('team.reassignTitle')}
      facts={facts(t, task)}
      confirm={t('team.reassign')}
      reason={{ label: t('team.reason'), required: true }}
      command={reassign}
      input={(reason) => ({ staff: staff ?? '', reason })}
      ready={!!staff}
      onDone={() => toast(t('team.reassigned'))}
    >
      <Field label={t('team.assignee')} required>
        <StaffPicker value={staff} onChange={setStaff} />
      </Field>
    </Decision>
  );
}

function Cancel({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useTranslations('tasks');
  const toast = useToast();
  const cancel = useCancelTask(task);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('team.cancelTitle')}
      facts={facts(t, task)}
      confirm={t('team.cancel')}
      danger
      reason={{ label: t('team.reason'), required: true }}
      command={cancel}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('team.cancelled'))}
    />
  );
}

/** Ops lets the next step start early. If something must finish first, the server says what (a 422 the dialog lists). */
function Parallel({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useTranslations('tasks');
  const toast = useToast();
  const parallel = useParallel(task);
  const [successor, setSuccessor] = useState('');
  const siblings = useQuery(
    tasksQuery({ state: 'queued', job: task.job, request: task.request, work: task.work }),
  );
  const options = (siblings.data?.items ?? [])
    .filter((x) => x.id !== task.id)
    .map((x) => ({ value: x.id, label: x.kind }));
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('team.parallelTitle')}
      facts={facts(t, task)}
      confirm={t('team.parallel')}
      command={parallel}
      input={() => ({ successor })}
      ready={!!successor}
      onDone={() => toast(t('team.paralleled'))}
    >
      <Field
        label={t('team.successor')}
        hint={options.length ? t('team.parallelHelp') : t('team.noSuccessor')}
      >
        <Select value={successor} onChange={setSuccessor} options={options} disabled={!options.length} />
      </Field>
    </Decision>
  );
}

function History({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useTranslations('tasks');
  const states = useTranslations('states');
  const query = useQuery(transitionsQuery());
  const word = (s: string) =>
    states.has(`any.${s}` as 'any.queued') ? states(`any.${s}` as 'any.queued') : s;
  return (
    <Drawer open onOpenChange={(o) => !o && onClose()} title={t('team.historyTitle', { kind: task.kind })}>
      <QueryView query={query} empty={t('team.noHistory')}>
        {(page) => {
          const mine = page.items.filter((x) => x.target === task.id);
          return mine.length ? (
            <Timeline
              entries={mine.map((x) => ({
                id: x.id,
                at: x.occurred,
                actor: x.actor ?? t('team.system'),
                text: (
                  <>
                    {t('team.from', {
                      from: x.previous ? word(x.previous) : t('team.start'),
                      to: word(x.current),
                    })}
                    {x.reason && <span className="block text-sm text-muted">{x.reason}</span>}
                  </>
                ),
              }))}
            />
          ) : (
            <p className="text-muted">{t('team.noHistory')}</p>
          );
        }}
      </QueryView>
    </Drawer>
  );
}

function RowMenu({ task, open }: { task: Task; open: (k: Kind) => void }) {
  const t = useTranslations('tasks');
  const session = useSession();
  const manager = hasRole(session, 'Manager', 'SA');
  const items: { kind: Kind; show: boolean }[] = [
    { kind: 'approve', show: manager && canApprove(task) },
    { kind: 'return', show: manager && canReturn(task) },
    { kind: 'reassign', show: hasRole(session, 'Manager') && canReassign(task) },
    { kind: 'cancel', show: hasRole(session, 'Manager') && canCancelTask(task) },
    { kind: 'parallel', show: hasRole(session, 'Ops') && canParallel(task) },
    { kind: 'history', show: hasRole(session, 'Manager') },
  ];
  const shown = items.filter((i) => i.show);
  if (!shown.length) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button size="sm" aria-label={t('team.actions', { kind: task.kind })}>
          <Ellipsis aria-hidden className="size-4" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-50 min-w-48 rounded-md border border-line bg-raised p-1 shadow-float"
        >
          {shown.map(({ kind }) => (
            <DropdownMenu.Item
              key={kind}
              onSelect={() => open(kind)}
              className="flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
            >
              {t(`team.${kind}`)}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Section({
  title,
  query,
  empty,
  open,
}: {
  title: string;
  query: ReturnType<typeof useQuery<{ items: Task[] }>>;
  empty: string;
  open: (k: Kind, t: Task) => void;
}) {
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <QueryView query={query} empty={empty}>
        {(page) => (
          <ul className="grid gap-2">
            {[...page.items].sort(byUrgency).map((task) => (
              <li key={task.id}>
                <TaskRow task={task} action={<RowMenu task={task} open={(k) => open(k, task)} />} />
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </section>
  );
}

/** Submitted work first, then unclaimed work by age. Every action goes through the same decision dialog. */
export function TeamQueue() {
  const t = useTranslations('tasks');
  const [dialog, setDialog] = useState<{ kind: Kind; task: Task } | null>(null);
  const close = () => setDialog(null);
  const submitted = useQuery(tasksQuery({ state: 'submitted' }));
  const queued = useQuery(tasksQuery({ state: 'queued' }));
  const open = (kind: Kind, task: Task) => setDialog({ kind, task });
  let panel: ReactNode = null;
  if (dialog?.kind === 'approve' || dialog?.kind === 'return')
    panel = <ApproveReturn task={dialog.task} kind={dialog.kind} onClose={close} />;
  if (dialog?.kind === 'reassign') panel = <Reassign task={dialog.task} onClose={close} />;
  if (dialog?.kind === 'cancel') panel = <Cancel task={dialog.task} onClose={close} />;
  if (dialog?.kind === 'parallel') panel = <Parallel task={dialog.task} onClose={close} />;
  if (dialog?.kind === 'history') panel = <History task={dialog.task} onClose={close} />;
  return (
    <div className="grid gap-8">
      <PageTitle>{t('team.title')}</PageTitle>
      <Section title={t('team.review')} query={submitted} empty={t('team.emptyReview')} open={open} />
      <Section title={t('team.unclaimed')} query={queued} empty={t('team.emptyUnclaimed')} open={open} />
      {panel}
    </div>
  );
}
