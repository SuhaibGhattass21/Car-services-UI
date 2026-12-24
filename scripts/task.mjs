// pnpm task            the next open task with everything needed to build it
// pnpm task 4.2        that task
// pnpm task list       progress
// pnpm task done 4.2   run every check, then tick the task. Nothing else may edit STATUS.md
// pnpm task check      is the plan complete and consistent with the contract?
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { machines } from '../src/domain/states.ts';
import {
  cards,
  expand,
  mobileOps,
  needs,
  notes,
  ops,
  phases,
  read,
  records,
  status,
  statusPath,
} from './plan.mjs';

const [command = 'next', arg] = process.argv.slice(2);
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const cardOf = (id) => cards.find((c) => c.id === id) ?? fail(`No task ${id}. Try: pnpm task list`);
const block = (title, lines) => (lines.length ? `\n### ${title}\n${lines.join('\n')}` : '');

function show(card) {
  const lines = card.ops.map((op) => ops.get(op)?.line ?? `- ${op}: NOT IN CONTRACT`);
  const named = new Set();
  for (const line of lines) {
    for (const m of line.matchAll(/Record_(\w+)/g)) named.add(m[1]);
    for (const m of line.matchAll(/(?::|\*|→ `)(\w+)\b/g)) if (records.has(m[1])) named.add(m[1]);
    for (const m of line.matchAll(/→ `\*?(\w+)\.\w+/g)) if (records.has(m[1])) named.add(m[1]);
  }
  const common = [...read('docs/contract/00-common.md').matchAll(/^- \*\*(\w+)\[?\]?\*\* .*$/gm)];
  for (const [line, name] of common) {
    if (!lines.some((l) => new RegExp(`:${name}\\b|\`\\*?${name}\``).test(l))) continue;
    records.set(name, line);
    named.add(name);
  }
  const moves = [...named]
    .filter((n) => machines[n])
    .map((n) => {
      const steps = Object.entries(machines[n]).map(([s, [, ...next]]) =>
        next.length ? `${s} → ${next.join(', ')}` : s,
      );
      return `- **${n}** ${steps.join(' · ')}`;
    });
  const cited = [...new Set(card.body.match(/\b(?:R|G|OP)-\d\d\b/g) ?? [])]
    .map((id) => notes.get(id))
    .filter(Boolean);
  console.log(
    card.body +
      block('Contract', lines) +
      block(
        'Records (plus id version created_at updated_at)',
        [...named].map((n) => records.get(n)).filter(Boolean),
      ) +
      block('State moves', moves) +
      block('Rules and gaps cited', cited),
  );
}

function check() {
  const problems = [];
  const used = new Set(cards.flatMap((c) => c.ops));
  const outside = [
    ...read('docs/plan/README.md')
      .split('## Not in the portal')[1]
      .matchAll(/`([A-Z]+ \/[^`]+)`/g),
  ].map((m) => m[1]);
  for (const c of cards) {
    for (const ref of c.refs) if (!expand(ref).length) problems.push(`${c.id}: ${ref} matches nothing`);
    for (const op of c.ops)
      if (!ops.has(op))
        problems.push(`${c.id}: ${op} ${mobileOps.has(op) ? 'is mobile only' : 'is not in the contract'}`);
    for (const part of ['Goal', 'Who', 'Test', 'Proves'])
      if (!c.body.includes(`\n${part}: `)) problems.push(`${c.id}: no ${part}`);
    for (const id of c.body.match(/\b(?:R|G|OP)-\d\d\b/g) ?? [])
      if (!notes.has(id)) problems.push(`${c.id}: ${id} is not defined`);
  }
  for (const op of ops.keys())
    if (!used.has(op) && !outside.includes(op))
      problems.push(`${op} has no task and is not listed as out of scope`);
  for (const op of outside)
    if (used.has(op) || !ops.has(op)) problems.push(`${op} is listed as out of scope by mistake`);
  const proven = new Set(cards.flatMap((c) => c.body.match(/BA-\d\d/g) ?? []));
  for (let i = 1; i <= 22; i++) {
    const id = `BA-${String(i).padStart(2, '0')}`;
    if (!proven.has(id)) problems.push(`${id} is proven by no task`);
  }
  for (const p of phases)
    if (!needs.has(p.title.split(' ')[0])) problems.push(`${p.name} is missing from the table in README.md`);
  const listed = status()
    .map((s) => `${s.id} ${s.title}`)
    .join('\n');
  if (listed !== cards.map((c) => `${c.id} ${c.title}`).join('\n'))
    problems.push('STATUS.md and the phase files list different tasks');
  if (problems.length) fail(problems.join('\n'));
  console.log(
    `Plan is consistent: ${cards.length} tasks, ${used.size} operations covered, ${outside.length} out of scope.`,
  );
}

if (command === 'next') {
  const next = status().find((s) => !s.done);
  if (next) show(cardOf(next.id));
  else console.log('Every task is done.');
} else if (command === 'list') {
  const state = new Map(status().map((s) => [s.id, s.done]));
  for (const p of phases) {
    const done = p.cards.filter((c) => state.get(c.id)).length;
    console.log(`${done}/${p.cards.length}  ${p.title}`);
    const open = p.cards.find((c) => !state.get(c.id));
    if (open && done) console.log(`      next: ${open.id} ${open.title}`);
  }
} else if (command === 'check') check();
else if (command === 'done') {
  const card = cardOf(arg);
  const phase = card.id.split('.')[0];
  const open = status().filter((s) => !s.done);
  const first = open.find((s) => s.id.startsWith(`${phase}.`));
  if (first?.id !== card.id)
    fail(first ? `The open task in this phase is ${first.id}.` : `${card.id} is already done.`);
  const waiting = open.find((s) => needs.get(phase)?.includes(s.id.split('.')[0]));
  if (waiting) fail(`Phase ${phase} waits for ${waiting.id} ${waiting.title}.`);
  try {
    execSync('pnpm verify', { stdio: 'inherit' });
  } catch {
    fail(`Checks failed. ${card.id} stays open.`);
  }
  const text = readFileSync(statusPath, 'utf8');
  writeFileSync(statusPath, text.replace(`- [ ] ${card.id} `, `- [x] ${card.id} `));
  console.log(`${card.id} ${card.title}: done.`);
} else show(cardOf(command));
