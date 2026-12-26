'use client';

import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Decision } from '@/shared/ui/decision';
import { useToast } from '@/shared/ui/toast';
import { type Task, tasksQuery, useSubmit } from '../api';

/** On every record page: while one of my tasks is about this record, it says so and takes the finished work. */
export function TaskBar({ path }: { path: string }) {
  const t = useTranslations('tasks');
  const word = useWord();
  const owner = useSession().actor_id;
  const mine = useQuery(tasksQuery({ state: 'claimed', owner }));
  const task = mine.data?.items.find((x) => path.split('/').includes(x.target));
  if (!task) return null;
  return (
    <aside
      aria-label={t('working')}
      className="rise mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border border-line bg-accent-soft p-4 print:hidden"
    >
      <ClipboardCheck aria-hidden className="size-6 shrink-0 text-brand" strokeWidth={1.8} />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-sm text-muted">{t('working')}</span>
        <strong>{word(task.kind)}</strong>
      </div>
      <HandIn task={task} />
    </aside>
  );
}

/**
 * Hands the finished work to the head of the department, who approves it or sends it back (R-02). The result is the
 * record the task is about, because the contract does not say which of its parts is meant (backend question Q84).
 */
export function HandIn({ task }: { task: Task }) {
  const t = useTranslations('tasks');
  const word = useWord();
  const toast = useToast();
  const submit = useSubmit(task);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{t('submit')}</Button>
      <Decision
        open={open}
        onOpenChange={setOpen}
        title={t('submitTitle')}
        facts={[
          { label: t('taskTitle'), value: word(task.kind) },
          { label: t('target'), value: <Named id={task.target} detail /> },
        ]}
        confirm={t('submit')}
        command={submit}
        input={() => ({ result_id: task.target })}
        onDone={() => toast(t('submitted'))}
      >
        <p className="text-muted">{t('submitHelp')}</p>
      </Decision>
    </>
  );
}
