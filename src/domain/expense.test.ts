import { describe, expect, it } from 'vitest';
import { addExpense, findTarget, recentMemos, spendTargets } from './expense';
import { cat, CATEGORIES, november, spend } from './sample';
import { emptyBook } from './types';

const names = (b: Parameters<typeof spendTargets>[0], month = '2026-11') => spendTargets(b, month).map((t) => t.name);

describe('쓴 돈 적기의 항목', () => {
  it('아직 아무것도 적지 않았으면 비어 있다(직접 적기만 보인다)', () => {
    expect(names(november())).toEqual([]);
  });

  it('최근에 쓰던 항목 → 기타 → 자동이체 · 경조사비 · 저금 순서이고 비상금은 없다', () => {
    const b = november([spend('category', 'auto', 1), spend('item', 'cafe', 1), spend('category', 'train', 1), spend('item', 'food', 1)]);
    expect(names(b)).toEqual(['식비', '기차비', '카페', '기타', '자동이체', '경조사비', '저금']);
  });

  it('아직 안 쓴 항목과 카테고리도 고를 수 있다', () => {
    const b = november([spend('item', 'food', 1)], { categories: [...CATEGORIES, cat('trip', '여행', 5)] });
    expect(names(b)).toEqual(['식비', '카페', '기차비', '여행', '기타', '자동이체', '경조사비', '저금']);
  });

  it('지운 항목과 그달에 안 쓰는 카테고리는 빠진다', () => {
    const b = november([spend('item', 'food', 1)], {
      items: [
        { id: 'food', name: '식비', icon: '식비', order: 0 },
        { id: 'cafe', name: '카페', icon: '커피', order: 1, hidden: true },
      ],
      categories: CATEGORIES.map((c) => (c.id === 'train' ? { ...c, until: '2026-11' } : c)),
    });
    expect(names(b)).toEqual(['식비', '기차비', '기타', '자동이체', '경조사비', '저금']);
    expect(names(b, '2026-12')).toEqual(['식비', '기타', '자동이체', '경조사비', '저금']);
  });
});

describe('메모', () => {
  const b = november([spend('item', 'cafe', 1, '2026-11-01', '라떼'), spend('item', 'food', 1, '2026-11-02', '저녁'), spend('item', 'cafe', 1, '2026-11-01', '스터디 카페'), spend('item', 'cafe', 1, '2026-11-01', '라떼')]);
  it('고른 항목에 적었던 메모를 최근 것부터 한 번씩 보여 준다', () => {
    expect(recentMemos(b, '2026-11', '카페')).toEqual(['라떼', '스터디 카페']);
  });
  it('항목을 고르기 전에는 모든 메모에서 고른다', () => {
    expect(recentMemos(b, '2026-11', null)).toEqual(['라떼', '스터디 카페', '저녁']);
  });
  it('새 항목이면 비어 있다', () => {
    expect(recentMemos(b, '2026-11', '병원')).toEqual([]);
  });
});

describe('쓴 돈 저장', () => {
  const add = (b: Parameters<typeof addExpense>[0], name: string, over = {}) =>
    addExpense(b, { name, icon: '커피', memo: ' 라떼 ', amount: 5_900, date: '2026-11-18', ...over }, { id: 'e-new', itemId: 'i-new', createdAt: '2026-11-18T00:00:00Z' });

  it('있는 항목에 더한다', () => {
    const b = add(november(), '카페');
    expect(b.items).toHaveLength(2);
    expect(b.expenses.at(-1)).toEqual({ id: 'e-new', date: '2026-11-18', target: { type: 'item', id: 'cafe' }, memo: '라떼', amount: 5_900, createdAt: '2026-11-18T00:00:00Z' });
  });
  it('카테고리 이름이면 카테고리에서 쓴 돈이 된다', () => {
    expect(add(november(), '저금').expenses.at(-1)!.target).toEqual({ type: 'category', id: 'save' });
  });
  it('없는 이름이면 항목을 새로 만든다', () => {
    const b = add(emptyBook(), ' 카페 ');
    expect(b.items).toEqual([{ id: 'i-new', name: '카페', icon: '커피', order: 0 }]);
    expect(b.expenses[0]!.target).toEqual({ type: 'item', id: 'i-new' });
  });
  it('지운 항목과 같은 이름을 적으면 그 항목을 되살린다', () => {
    const b = add(november([], { items: [{ id: 'cafe', name: '카페', icon: '카페', order: 0, hidden: true }] }), '카페');
    expect(b.items).toEqual([{ id: 'cafe', name: '카페', icon: '커피', order: 0 }]);
  });
  it('항목 · 메모 · 금액이 없거나 비상금이면 저장하지 않는다', () => {
    expect(() => add(november(), ' ')).toThrow();
    expect(() => add(november(), '카페', { memo: ' ' })).toThrow();
    expect(() => add(november(), '카페', { amount: 0 })).toThrow();
    expect(() => add(november(), '비상금')).toThrow('비상금');
  });
  it('이름으로 항목과 카테고리를 찾는다', () => {
    expect(findTarget(november(), '2026-11', ' 카페 ')).toMatchObject({ type: 'item', id: 'cafe', icon: '커피' });
    expect(findTarget(november(), '2026-10', '기차비')).toBeNull();
  });
});
