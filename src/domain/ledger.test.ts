import { describe, expect, it } from 'vitest';
import { blockRows, editExpense, editItem, hideItem, recordsOf, removeExpense } from './ledger';
import { november, spend } from './sample';

const item = (id: string) => ({ id, name: id, icon: '기타', order: 0 });
const spents = (...amounts: number[]) => amounts.map((spent, i) => ({ item: item(`i${i}`), spent }));

describe('생활비 내역의 블록', () => {
  it('먼저 적은 항목부터 한 줄에 둘씩, 맨 윗줄이 앞에 온다', () => {
    const rows = blockRows(spents(96, 120, 58, 94, 34));
    expect(rows.map((r) => r.cells.map((c) => c.item.id))).toEqual([['i4'], ['i2', 'i3'], ['i0', 'i1']]);
    expect(rows.map((r) => r.spent)).toEqual([34, 152, 216]);
  });
  it('많이 쓴 순서대로 진한 색이고, 여섯째부터는 가장 옅다', () => {
    const shades = Object.fromEntries(blockRows(spents(96, 120, 58, 94, 34, 30, 10)).flatMap((r) => r.cells.map((c) => [c.item.id, c.shade])));
    expect(shades).toEqual({ i1: 0, i0: 1, i3: 2, i2: 3, i4: 4, i5: 5, i6: 5 });
  });
});

describe('적은 기록', () => {
  const b = november([spend('item', 'food', 1, '2026-11-02', '음료'), spend('item', 'food', 2, '2026-11-18', '저녁'), spend('item', 'food', 3, '2026-11-18', '야식'), spend('item', 'food', 4, '2026-10-18', '저녁'), spend('category', 'auto', 5, '2026-11-01', '월세'), spend('category', 'auto', 6, '2026-11-03', '보험')]);
  it('그달 것만, 최근 날짜와 나중에 적은 것이 위에 온다', () => {
    expect(recordsOf(b, '2026-11', { type: 'item', id: 'food' }).map((e) => e.amount)).toEqual([3, 2, 1]);
    expect(recordsOf(b, '2026-11', { type: 'category', id: 'auto' }, '월세').map((e) => e.amount)).toEqual([5]);
  });
  it('메모 · 금액 · 날짜를 고치고, 나머지는 그대로다', () => {
    const e = b.expenses[0]!;
    expect(editExpense(b, e.id, { memo: ' 커피 ', amount: 9, date: '2026-11-03' }).expenses[0]).toEqual({ ...e, memo: '커피', amount: 9, date: '2026-11-03' });
    expect(() => editExpense(b, e.id, { memo: ' ', amount: 9, date: '2026-11-03' })).toThrow();
    expect(() => editExpense(b, e.id, { memo: 'a', amount: 0, date: '2026-11-03' })).toThrow();
  });
  it('하나만 지운다', () => {
    expect(removeExpense(b, b.expenses[0]!.id).expenses).toEqual(b.expenses.slice(1));
  });
});

describe('항목 고치기 · 지우기', () => {
  const edit = (name: string) => editItem(november(), '2026-11', 'cafe', { name, icon: '케이크' });
  it('이름과 아이콘을 바꾼다', () => {
    expect(edit(' 카페 간식 ').items[1]).toEqual({ id: 'cafe', name: '카페 간식', icon: '케이크', order: 1 });
  });
  it('빈 이름 · 겹치는 이름 · 비상금은 막는다', () => {
    for (const name of [' ', '식비', '기차비', '비상금']) expect(() => edit(name)).toThrow();
  });
  it('지우면 기록은 남고 고르는 목록에서만 빠진다', () => {
    const b = hideItem(november([spend('item', 'cafe', 1)]), 'cafe');
    expect(b.items[1]!.hidden).toBe(true);
    expect(b.expenses).toHaveLength(1);
  });
});
