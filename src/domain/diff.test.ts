import { expect, it } from 'vitest';
import { diffBook, isEmptyChange } from './diff';
import { NOVEMBER, cat, november, put } from './sample';

it('바뀐 것만 고른다', () => {
  const before = november();
  const trip = cat('trip', '여행', 9);
  const plan = { ...NOVEMBER, livingCarry: 1 };
  const move = put(1);
  const after = { ...before, categories: [...before.categories.filter((c) => c.id !== 'train'), trip], plans: [plan], fundMoves: [...before.fundMoves, move] };
  expect(diffBook(before, after)).toEqual({ put: { categories: [trip], items: [], expenses: [], plans: [plan], fundMoves: [move] }, remove: { categories: ['train'], expenses: [] } });
});
it('내용이 같으면 새로 만든 것이어도 바뀐 게 없다', () => {
  const b = november();
  expect(isEmptyChange(diffBook(b, structuredClone(b)))).toBe(true);
  expect(isEmptyChange(diffBook(b, { ...b, plans: [{ ...NOVEMBER, livingCarry: 5 }] }))).toBe(false);
});
