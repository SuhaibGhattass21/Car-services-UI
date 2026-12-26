import { render } from '@testing-library/react';
import { Sliding } from './sliding';

const list = (...ids: string[]) => <Sliding items={ids.map((id) => ({ id }))}>{(i) => i.id}</Sliding>;
const moves: { row: string; from: Keyframe }[] = [];
let reduce = false;

beforeEach(() => {
  moves.length = 0;
  reduce = false;
  Element.prototype.animate = function (this: Element, frames: unknown) {
    moves.push({ row: this.id, from: (frames as Keyframe[])[0]! });
    return {} as Animation;
  };
  vi.stubGlobal('matchMedia', () => ({ matches: reduce }));
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return [...(this.parentElement?.children ?? [])].indexOf(this) * 50;
  });
});
afterEach(() => vi.unstubAllGlobals());

test('the first rows stand still, a new row slides in and the others make room', () => {
  const { rerender } = render(list('a', 'b'));
  expect(moves).toEqual([]);
  rerender(list('new', 'a', 'b'));
  expect(moves).toEqual([
    { row: 'row-new', from: { opacity: 0, transform: 'translateX(-32px)' } },
    { row: 'row-a', from: { transform: 'translateY(-50px)' } },
    { row: 'row-b', from: { transform: 'translateY(-50px)' } },
  ]);
});

test('when a row leaves, the ones below glide up', () => {
  const { rerender } = render(list('a', 'b'));
  rerender(list('b'));
  expect(moves).toEqual([{ row: 'row-b', from: { transform: 'translateY(50px)' } }]);
});

test('nothing moves for people who asked for less motion', () => {
  reduce = true;
  const { rerender } = render(list('a'));
  rerender(list('b', 'a'));
  expect(moves).toEqual([]);
});
