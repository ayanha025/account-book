import type { Book, Category, Expense, FundMove, Plan } from './types';

/** 시험용 가짜 자료. 금액은 Figma 확정안 화면의 예시와 같다(실제 가계 자료가 아니다) */
export const cat = (id: string, name: string, order: number, over: Partial<Category> = {}): Category => ({ id, name, icon: '기타', kind: 'normal', order, from: '2026-11', ...over });

export const CATEGORIES: Category[] = [
  cat('auto', '자동이체', 0),
  cat('train', '기차비', 1),
  cat('fund', '비상금', 2, { kind: 'fund' }),
  cat('event', '경조사비', 3),
  cat('save', '저금', 4, { kind: 'saving' }),
];

let n = 0;
const at = () => new Date(Date.UTC(2026, 10, 1, 0, 0, n++)).toISOString();
export const spend = (type: 'item' | 'category', id: string, amount: number, date = '2026-11-18', memo = '메모'): Expense => ({ id: `e${n}`, date, target: { type, id }, memo, amount, createdAt: at() });
export const put = (amount: number, month = '2026-11', fromLiving = false): FundMove => ({ id: `m${n}`, month, type: 'put', amount, fromLiving, createdAt: at() });

/** 11월 돈 나누기(8번 화면): 수입 2,550,000원, 생활비 800,000원, 비상금 200,000원 */
export const NOVEMBER: Plan = {
  month: '2026-11',
  incomes: [
    { id: 'pay', name: '월급', amount: 2_500_000 },
    { id: 'bus', name: '교통비 환급', amount: 50_000 },
  ],
  allocations: { auto: { amount: 750_000, carry: 0 }, train: { amount: 100_000, carry: 15_000 }, event: { amount: 50_000, carry: 0 }, save: { amount: 850_000, carry: 0 } },
  livingCarry: 0,
};

export const november = (expenses: Expense[] = [], over: Partial<Book> = {}): Book => ({
  version: 1,
  categories: CATEGORIES,
  items: [
    { id: 'food', name: '식비', icon: '식비', order: 0 },
    { id: 'cafe', name: '카페', icon: '커피', order: 1 },
  ],
  expenses,
  plans: [NOVEMBER],
  fundMoves: [put(200_000)],
  ...over,
});
