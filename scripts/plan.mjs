// Reads the plan, the contract index and the rules. Used by task.mjs. No dependencies.
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
export const read = (path) => readFileSync(new URL(path, root), 'utf8');
const files = (dir, test) =>
  readdirSync(new URL(dir, root))
    .filter((f) => test.test(f))
    .sort();

const contract = files('docs/contract/', /^\d\d-.*\.md$/).map((name) => ({
  name,
  text: read(`docs/contract/${name}`),
}));

/** "GET /jobs/{id}" -> { line, file } for portal operations. */
export const ops = new Map();
export const mobileOps = new Set();
export const records = new Map();
for (const { name, text } of contract) {
  for (const line of text.split('\n')) {
    const op = line.match(/^- `([A-Z]+ \/[^`]*)` · /);
    if (op) ops.set(op[1], { line, file: name });
    const record = line.match(/^- \*\*(\w+)(?:\[\])?\*\* /);
    if (record) records.set(record[1], line);
    if (/^`[A-Z]+ \//.test(line)) for (const m of line.matchAll(/`([^`]+)`/g)) mobileOps.add(m[1]);
  }
}

const bullets = (path) =>
  new Map([...read(path).matchAll(/^- \*\*((?:R|G|OP)-\d+)\*\* .*$/gm)].map((m) => [m[1], m[0]]));
export const notes = new Map([...bullets('docs/rules.md'), ...bullets('docs/contract/gaps.md')]);

/** `GET /jobs` is one operation. `/jobs/**` is every portal operation on that path and below. */
export const expand = (ref) =>
  ref.endsWith('/**')
    ? [...ops.keys()].filter((op) => {
        const [path, base] = [op.split(' ')[1], ref.slice(0, -3)];
        return path === base || path.startsWith(`${base}/`);
      })
    : [ref];

const field = (body, name) => body.match(new RegExp(`^${name}: (.*)$`, 'm'))?.[1] ?? '';

export const phases = files('docs/plan/', /^phase-\d\d.*\.md$/).map((name) => {
  const text = read(`docs/plan/${name}`);
  const cards = text
    .split(/^(?=## \d)/m)
    .slice(1)
    .map((body) => {
      const [, id, title] = body.match(/^## (\d+\.\d+) (.*)$/m) ?? [];
      const refs = [...field(body, 'Ops').matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      return { id, title, body: body.trim(), file: name, refs, ops: [...new Set(refs.flatMap(expand))] };
    });
  return { name, title: text.match(/^# (.*)$/m)?.[1], cards };
});
export const cards = phases.flatMap((p) => p.cards);

/** Phase number -> phase numbers that must be finished first, from the table in docs/plan/README.md. */
export const needs = new Map(
  [...read('docs/plan/README.md').matchAll(/^\| (\d+) [^|]*\|[^|]*\| ([^|]*)\|$/gm)].map((m) => [
    m[1],
    m[2].trim() === 'all'
      ? phases.map((p) => p.title.split(' ')[0]).filter((n) => n !== m[1])
      : (m[2].match(/\d+/g) ?? []),
  ]),
);

export const statusPath = new URL('docs/plan/STATUS.md', root);
export const status = () =>
  [...readFileSync(statusPath, 'utf8').matchAll(/^- \[( |x)\] (\d+\.\d+) (.*)$/gm)].map((m) => ({
    done: m[1] === 'x',
    id: m[2],
    title: m[3],
  }));
