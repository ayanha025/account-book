import { describe, expect, it } from 'vitest';
import { percentOf, spentByItem, spentByMemo, summarize } from './summary';
import { NOVEMBER, november, put, spend } from './sample';
import type { Book, FundMove } from './types';

const TODAY = '2026-11-18';
const nov = (b: Book, today = TODAY) => summarize(b, '2026-11', today)!;
const pull = (amount: number, toLiving: number, toCategories: Record<string, number> = {}, month = '2026-11'): FundMove => ({ id: `p${amount}${month}`, month, type: 'pull', amount, toLiving, toCategories, createdAt: '2026-11-18T00:00:00.000Z' });
const category = (b: Book, id: string) => nov(b).categories.find((c) => c.category.id === id)!;

describe('한 달 정리', () => {
  it('돈을 나누지 않은 달은 null', () => {
    expect(summarize(november(), '2026-12', '2026-12-01')).toBeNull();
  });

  it('8번: 수입에서 나눈 돈을 뺀 나머지가 생활비. 비상금은 빼지 않는다', () => {
    const s = nov(november());
    expect(s.income).toBe(2_550_000);
    expect(s.living.given).toBe(800_000);
    expect(s.fund).toEqual({ balance: 200_000, toFill: 0 });
  });

  it('12번: 수입보다 많이 나누면 얼마나 많은지 알려 준다', () => {
    const plan = { ...NOVEMBER, allocations: { ...NOVEMBER.allocations, save: { amount: 1_750_000, carry: 0 } } };
    expect(nov(november([], { plans: [plan] })).overIncome).toBe(100_000);
    expect(nov(november()).overIncome).toBe(0);
  });

  it('지난달 남은 돈은 생활비를 늘리지만 수입보다 많이 나눈 것을 가리지 않는다', () => {
    const plan = { ...NOVEMBER, livingCarry: 30_000, allocations: { ...NOVEMBER.allocations, save: { amount: 1_660_000, carry: 0 } } };
    expect(nov(november([], { plans: [plan] })).overIncome).toBe(10_000);
    expect(nov(november([], { plans: [{ ...NOVEMBER, livingCarry: 30_000 }] })).living.given).toBe(830_000);
  });

  it('카테고리의 남은 돈에는 지난달 남은 돈도 들어간다', () => {
    expect(category(november([spend('category', 'train', 64_000)]), 'train')).toMatchObject({ given: 115_000, spent: 64_000, left: 51_000, over: false, note: null });
  });

  it('카테고리는 순서대로, 비상금은 빼고 보여 준다', () => {
    expect(nov(november()).categories.map((c) => c.category.name)).toEqual(['자동이체', '기차비', '경조사비', '저금']);
  });

  it('다른 달에 쓴 돈은 세지 않는다', () => {
    expect(nov(november([spend('item', 'food', 1000, '2026-10-31'), spend('item', 'food', 2000, '2026-12-01')])).living.spent).toBe(0);
  });
});

describe('하루에 쓸 돈', () => {
  const day = (spent: number, date: string, today: string) => nov(november(spent ? [spend('item', 'food', spent, date)] : []), today).living.note;
  it('1번: 오늘 쓴 돈이 있으면 내일부터 센다', () => {
    expect(day(432_000, '2026-11-18', '2026-11-18')).toEqual({ type: 'perDay', days: 12, amount: 30_600 });
  });
  it('9번: 오늘 쓴 돈이 없으면 오늘도 센다', () => {
    expect(day(0, '', '2026-11-01')).toEqual({ type: 'perDay', days: 30, amount: 26_600 });
  });
  it('마지막 날 이미 썼어도 0일로 나누지 않는다', () => {
    expect(day(768_000, '2026-11-30', '2026-11-30')).toEqual({ type: 'perDay', days: 1, amount: 32_000 });
  });
  it('64번: 지난달은 하루에 쓴 돈을 알려 준다', () => {
    expect(day(432_000, '2026-11-18', '2026-12-05')).toEqual({ type: 'spentPerDay', amount: 14_400 });
  });
  it('정한 돈을 딱 맞게 다 쓴 것은 넘게 쓴 것이 아니다', () => {
    const s = nov(november([spend('item', 'food', 800_000)]));
    expect(s.living).toMatchObject({ left: 0, short: 0, over: false, note: { type: 'perDay', days: 12, amount: 0 } });
  });
});

describe('넘게 썼을 때', () => {
  const spent = (amount: number, fundMoves: FundMove[]) => nov(november([spend('item', 'food', amount)], { fundMoves }));

  it('6번: 0원 · 주황 · 비상금에서 빼 달라고 한다. 비상금은 저절로 빠지지 않는다', () => {
    const s = spent(823_000, [put(200_000)]);
    expect(s.living).toMatchObject({ left: 0, short: 23_000, over: true, note: { type: 'pull' } });
    expect(s.fund.balance).toBe(200_000);
  });
  it('90번: 모자란 돈을 먼저 메우고 남은 만큼만 보인다. 계속 주황이다', () => {
    const s = spent(823_000, [put(200_000), pull(30_000, 30_000)]);
    expect(s.living).toMatchObject({ left: 7000, short: 0, over: true, note: { type: 'added', amount: 30_000 } });
    expect(s.fund).toEqual({ balance: 170_000, toFill: 30_000 });
  });
  it('모자란 만큼 딱 맞게 메우면 0원이지만 더 빼 달라고 하지 않는다', () => {
    expect(spent(823_000, [put(200_000), pull(23_000, 23_000)]).living).toMatchObject({ left: 0, short: 0, note: { type: 'added', amount: 23_000 } });
  });
  it('20번: 비상금까지 다 쓰면 비상금에 더 넣어 달라고 한다', () => {
    const s = spent(1_013_000, [put(200_000), pull(200_000, 200_000)]);
    expect(s.living).toMatchObject({ left: 0, short: 13_000, over: true, note: { type: 'refill' } });
    expect(s.fund).toEqual({ balance: 0, toFill: 200_000 });
  });
  it('93번: 비상금에 다시 넣으면 빼 달라고 한다. 생활비는 그대로다', () => {
    const s = spent(1_013_000, [put(200_000), pull(200_000, 200_000), put(100_000)]);
    expect(s.living).toMatchObject({ given: 800_000, left: 0, note: { type: 'pull' } });
    expect(s.fund).toEqual({ balance: 100_000, toFill: 100_000 });
  });
  it('106번: 또 빼면 그달에 더한 돈을 모두 합쳐 보여 준다', () => {
    const s = spent(1_013_000, [put(200_000), pull(200_000, 200_000), put(100_000), pull(100_000, 100_000)]);
    expect(s.living).toMatchObject({ left: 87_000, over: true, note: { type: 'added', amount: 300_000 } });
  });
  it('41번: 넘게 쓰기 전에 뺀 돈은 생활비에 더해지고 색은 그대로다', () => {
    const s = spent(432_000, [put(200_000), pull(30_000, 30_000)]);
    expect(s.living).toMatchObject({ left: 398_000, over: false, note: { type: 'perDay', days: 12, amount: 33_100 } });
  });
  it('10번: 카테고리도 같은 규칙을 쓴다', () => {
    const over = [spend('category', 'train', 129_000)];
    expect(category(november(over), 'train')).toMatchObject({ left: 0, short: 14_000, over: true, note: { type: 'pull' } });
    const filled = november(over, { fundMoves: [put(200_000), pull(14_000, 0, { train: 14_000 })] });
    expect(category(filled, 'train')).toMatchObject({ left: 0, short: 0, over: true, note: { type: 'added', amount: 14_000 } });
  });
  it('기록과 함께 사라진 카테고리에 더했던 돈은 생활비로 돌아온다', () => {
    expect(nov(november([], { fundMoves: [put(200_000), pull(14_000, 0, { gone: 14_000 })] })).living.left).toBe(814_000);
  });
});

describe('다음 달', () => {
  const december = (over: Partial<Book> = {}): Book => {
    const b = november([spend('category', 'train', 64_000), spend('item', 'food', 823_000)], over);
    return { ...b, plans: [...b.plans, { month: '2026-12', incomes: [{ id: 'x', name: '월급', amount: 1_000_000 }], allocations: { train: { amount: 100_000, carry: 0 } }, livingCarry: 0 }] };
  };
  const dec = (b: Book) => summarize(b, '2026-12', '2026-12-01')!;

  it('주황은 풀리고, 비상금은 지난달 금액이 이어진다', () => {
    const s = dec(december({ fundMoves: [put(200_000), pull(30_000, 30_000)] }));
    expect(s.living).toMatchObject({ given: 900_000, over: false, pulled: 0 });
    expect(s.fund).toEqual({ balance: 170_000, toFill: 30_000 });
  });
  it('23번: 돈 나누기에서 비상금에 넣은 돈은 생활비에서 뺀다', () => {
    expect(dec(december({ fundMoves: [put(180_000), put(20_000, '2026-12', true)] })).living.given).toBe(880_000);
  });
  it('뒷달에 넣은 비상금은 앞달에 보이지 않는다', () => {
    expect(nov(december({ fundMoves: [put(180_000), put(20_000, '2026-12')] })).fund.balance).toBe(180_000);
  });
  it('16번: 11월까지만 쓰는 카테고리의 남은 돈은 12월 생활비에 더하고, 12월에는 보이지 않는다', () => {
    const b = december();
    const s = dec({ ...b, categories: b.categories.map((c) => (c.id === 'train' ? { ...c, until: '2026-11' } : c)) });
    expect(s.living.given).toBe(1_051_000);
    expect(s.categories.map((c) => c.category.id)).not.toContain('train');
  });
  it('끝난 카테고리라도 그달 기록이 있으면 숨기지 않는다', () => {
    const b = december();
    const s = dec({ ...b, categories: b.categories.map((c) => (c.id === 'train' ? { ...c, until: '2026-11' } : c)), expenses: [...b.expenses, spend('category', 'train', 1000, '2026-12-02')] });
    expect(s.categories.find((c) => c.category.id === 'train')).toMatchObject({ given: 0, spent: 1000, over: true });
  });
});

describe('내역', () => {
  it('항목마다 더하고 그달에 먼저 적은 순서로 둔다', () => {
    const b = november([spend('item', 'cafe', 4500), spend('item', 'food', 8500), spend('item', 'cafe', 5000), spend('category', 'train', 100)]);
    expect(spentByItem(b, '2026-11').map((x) => [x.item.name, x.spent])).toEqual([['카페', 9500], ['식비', 8500]]);
  });
  it('카테고리는 메모마다 더한다', () => {
    const b = november([spend('category', 'auto', 400_000, '2026-11-01', '월세'), spend('category', 'auto', 45_000, '2026-11-02', '휴대폰'), spend('category', 'auto', 1000, '2026-11-03', '월세')]);
    expect(spentByMemo(b, '2026-11', 'auto')).toEqual([{ memo: '월세', spent: 401_000 }, { memo: '휴대폰', spent: 45_000 }]);
  });
  it('비율은 한 달 돈 기준, 넘게 썼으면 쓴 돈 전체 기준', () => {
    expect(percentOf(96_000, { given: 800_000, pulled: 0, spent: 432_000 })).toBe(12);
    expect(percentOf(82_000, { given: 800_000, pulled: 0, spent: 832_000 })).toBe(10);
    expect(percentOf(0, { given: 0, pulled: 0, spent: 0 })).toBe(0);
  });
});
