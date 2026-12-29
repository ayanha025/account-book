import { describe, expect, it } from 'vitest';
import { makePull, pullable } from './fund';
import { november, put, spend } from './sample';
import { summarize } from './summary';

const meta = { id: 'p', createdAt: '2026-11-18T00:00:00.000Z' };

describe('비상금에서 빼기', () => {
  it('넘게 쓴 생활비를 먼저, 그다음 카테고리를 메우고 남으면 생활비에 더한다', () => {
    const b = november([spend('item', 'food', 823_000), spend('category', 'train', 129_000)]);
    expect(makePull(b, '2026-11', 30_000, meta)).toMatchObject({ toLiving: 23_000, toCategories: { train: 7000 } });
    expect(makePull(b, '2026-11', 50_000, meta)).toMatchObject({ toLiving: 36_000, toCategories: { train: 14_000 } });
  });
  it('넘게 쓴 곳이 없으면 모두 생활비에 더한다', () => {
    expect(makePull(november(), '2026-11', 30_000, meta)).toMatchObject({ amount: 30_000, toLiving: 30_000, toCategories: {} });
  });
  it('가지고 있는 돈보다 많이 뺄 수 없고 0원도 뺄 수 없다', () => {
    expect(() => makePull(november(), '2026-11', 200_001, meta)).toThrow('가지고 있는 돈');
    expect(() => makePull(november(), '2026-11', 0, meta)).toThrow();
  });
  it('지난달을 보면서 뺄 때는 뒷달에 이미 쓴 비상금까지 빼지 않는다', () => {
    const b = november();
    const plans = [...b.plans, { month: '2026-12', incomes: [], allocations: {}, livingCarry: 0 }];
    const used = makePull({ ...b, plans }, '2026-12', 150_000, meta);
    const after = { ...b, plans, fundMoves: [...b.fundMoves, used] };
    expect(summarize(after, '2026-11', '2026-12-05')!.fund.balance).toBe(200_000);
    expect(pullable(after, '2026-11')).toBe(50_000);
    expect(pullable({ ...after, fundMoves: [...after.fundMoves, put(500_000, '2026-12')] }, '2026-11')).toBe(200_000);
  });
});
