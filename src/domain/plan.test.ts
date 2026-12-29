import { describe, expect, it } from 'vitest';
import { addCategory, editCategory, keepCategory, lastMonthLeft, nameTaken, removeCategory, startPlan } from './plan';
import { NOVEMBER, cat, november, spend } from './sample';
import { summarize } from './summary';
import { emptyBook, type Book } from './types';

describe('새 달 시작하기', () => {
  it('98번: 카테고리 이름만 남고 수입과 나눈 금액은 0원', () => {
    expect(startPlan(november(), '2026-12')).toEqual({
      month: '2026-12',
      incomes: [],
      allocations: { auto: { amount: 0, carry: 0 }, train: { amount: 0, carry: 0 }, event: { amount: 0, carry: 0 }, save: { amount: 0, carry: 0 } },
      livingCarry: 0,
    });
  });
  it('이미 나눈 달은 나눈 그대로 연다. 나눈 뒤 생긴 카테고리는 0원으로 더한다', () => {
    const b = november();
    const p = startPlan({ ...b, categories: [...b.categories, cat('trip', '여행', 5)] }, '2026-11');
    expect(p).toEqual({ ...NOVEMBER, allocations: { ...NOVEMBER.allocations, trip: { amount: 0, carry: 0 } } });
  });
});

describe('지난달 남은 돈 불러오기', () => {
  const b = november([spend('category', 'train', 64_000), spend('item', 'food', 770_000)]);
  it('100번 · 103번: 지난달에 남은 돈을 돌려준다', () => {
    expect(lastMonthLeft(b, '2026-12', 'train')).toBe(51_000);
    expect(lastMonthLeft(b, '2026-12', 'living')).toBe(30_000);
  });
  it('넘게 썼으면 0원', () => {
    expect(lastMonthLeft(november([spend('item', 'food', 900_000)]), '2026-12', 'living')).toBe(0);
  });
  it('지난달 기록이 없으면 null(불러오기 비활성)', () => {
    expect(lastMonthLeft(b, '2026-11', 'living')).toBeNull();
    expect(lastMonthLeft(b, '2026-12', '새 카테고리')).toBeNull();
    expect(lastMonthLeft(emptyBook(), '2026-11', 'living')).toBeNull();
  });
});

describe('이름 겹침', () => {
  const b = november();
  it('54번: 카테고리 · 항목 이름과 생활비는 다시 쓸 수 없다. 앞뒤 빈칸은 무시한다', () => {
    for (const name of ['기차비', ' 기차비 ', '식비', '생활비']) expect(nameTaken(b, '2026-11', name)).toBe(true);
    expect(nameTaken(b, '2026-11', '여행')).toBe(false);
  });
  it('자기 이름은 겹친 것이 아니다', () => {
    expect(nameTaken(b, '2026-11', '기차비', 'train')).toBe(false);
  });
  it('끝난 카테고리의 이름은 다음 달부터 다시 쓸 수 있다', () => {
    const ended = { ...b, categories: b.categories.map((c) => (c.id === 'train' ? { ...c, until: '2026-11' } : c)) };
    expect(nameTaken(ended, '2026-11', '기차비')).toBe(true);
    expect(nameTaken(ended, '2026-12', '기차비')).toBe(false);
  });
});

describe('카테고리 지우기', () => {
  const find = (b: Book, id: string) => b.categories.find((c) => c.id === id);
  it('17번: 이번 달 기록이 있으면 이번 달까지만 쓰고, 계속 쓰기로 되돌린다', () => {
    const b = removeCategory(november([spend('category', 'train', 64_000)]), '2026-11', 'train');
    expect(find(b, 'train')!.until).toBe('2026-11');
    expect(find(keepCategory(b, 'train'), 'train')).toEqual(find(november(), 'train'));
  });
  it('84번: 기록이 없으면 바로 없애고 나눈 돈은 생활비로 돌아간다', () => {
    const b = removeCategory(november(), '2026-11', 'train');
    expect(find(b, 'train')).toBeUndefined();
    expect(summarize(b, '2026-11', '2026-11-18')!.living.given).toBe(900_000);
  });
  it('이번 달 기록은 없고 지난달부터 있던 카테고리는 지난달까지만 남긴다', () => {
    const b = removeCategory(november([spend('category', 'train', 64_000)]), '2026-12', 'train');
    expect(find(b, 'train')!.until).toBe('2026-11');
  });
  it('지난달을 보며 지워도 뒷달에 적은 기록은 숨기지 않는다', () => {
    const b = removeCategory(november([spend('category', 'train', 1000, '2026-12-03')]), '2026-11', 'train');
    expect(find(b, 'train')!.until).toBe('2026-12');
  });
  it('비상금은 지울 수 없다', () => {
    expect(() => removeCategory(november(), '2026-11', 'fund')).toThrow('비상금');
  });
});

describe('카테고리 추가', () => {
  const meta = { id: 'new', createdAt: '2026-11-18T00:00:00.000Z' };
  const add = (b: Book, name: string, amount: number, carry: number) => addCategory(b, '2026-11', { name, icon: '기타', amount, carry }, meta);
  const totals = (b: Book) => summarize(b, '2026-11', '2026-11-18')!;

  it('55번: 맨 뒤에 붙고 넣을 돈만 생활비에서 뺀다', () => {
    const b = add(november(), ' 여행 ', 100_000, 15_000);
    expect(b.categories.at(-1)).toEqual({ id: 'new', name: '여행', icon: '기타', kind: 'normal', order: 5, from: '2026-11' });
    expect(totals(b).living.given).toBe(700_000);
    expect(totals(b).categories.at(-1)!.given).toBe(115_000);
  });
  it('이름이 비상금이면 비상금이 된다. 지난달 남은 돈은 생활비에서 빼지 않는다', () => {
    const b = add(november([], { categories: [], fundMoves: [] }), '비상금', 50_000, 120_000);
    expect(b.categories[0]!.kind).toBe('fund');
    expect(totals(b).fund).toEqual({ balance: 170_000, toFill: 30_000 });
    expect(totals(b).living.given).toBe(2_500_000);
  });
  it('비상금을 0원으로 만들어도 기록은 남기지 않고 카테고리만 생긴다', () => {
    const b = add(november([], { categories: [], fundMoves: [] }), '비상금', 0, 0);
    expect(b.fundMoves).toEqual([]);
    expect(totals(b).fund).toEqual({ balance: 0, toFill: 200_000 });
  });
  it('이름이 저금이면 보냈어요 문구를 쓰는 저금이 된다', () => {
    expect(add(november([], { categories: [] }), '저금', 0, 0).categories[0]!.kind).toBe('saving');
  });
  it('겹치는 이름과 빈 이름은 추가하지 않는다', () => {
    expect(() => add(november(), '비상금', 0, 0)).toThrow('이미 있는 이름');
    expect(() => add(november(), '  ', 0, 0)).toThrow();
  });
});

describe('카테고리 고치기', () => {
  const edit = (b: Book, id: string, over: object) => editCategory(b, '2026-11', id, { name: '기차비', icon: '기차비', amount: 120_000, carry: 0, ...over });
  it('이름 · 아이콘 · 그달 금액을 바꾼다', () => {
    const b = edit(november(), 'train', { name: ' 명절 기차 ' });
    expect(b.categories[1]).toMatchObject({ id: 'train', name: '명절 기차', icon: '기차비' });
    expect(b.plans[0]!.allocations.train).toEqual({ amount: 120_000, carry: 0 });
  });
  it('겹치는 이름과, 고치면서 비상금으로 바꾸는 것은 막는다', () => {
    expect(() => edit(november(), 'train', { name: '저금' })).toThrow('이미 있는 이름');
    const noFund = november([], { categories: november().categories.filter((c) => c.kind !== 'fund') });
    expect(() => edit(noFund, 'train', { name: '비상금' })).toThrow('카테고리 추가');
  });
});
