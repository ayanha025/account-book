import { fundBalance, summarize } from './summary';
import { formatWon } from './money';
import type { Book, FundMove, Month } from './types';

/** 그달에서 뺄 수 있는 돈. 지난달을 보면서 뺄 때 뒷달의 비상금이 0원보다 작아지지 않게 한다 */
export function pullable(book: Book, month: Month): number {
  const later = book.fundMoves.map((m) => m.month).filter((m) => m > month);
  return Math.max(0, Math.min(...[month, ...later].map((m) => fundBalance(book, m))));
}

/** 비상금에서 뺀 돈을 나눈다: 넘게 쓴 생활비 → 넘게 쓴 카테고리(보이는 순서) → 남으면 생활비 */
export function makePull(book: Book, month: Month, amount: number, meta: { id: string; createdAt: string }): Extract<FundMove, { type: 'pull' }> {
  const summary = summarize(book, month, `${month}-01`);
  if (!summary) throw new Error('돈을 나누지 않은 달이에요');
  if (amount <= 0) throw new Error('뺄 돈을 적어 주세요');
  const max = pullable(book, month);
  if (amount > max) throw new Error(`가지고 있는 돈 ${formatWon(max)}보다 많이 뺄 수 없어요`);

  let rest = amount - Math.min(amount, summary.living.short);
  const toCategories: Record<string, number> = {};
  for (const c of summary.categories) {
    const fill = Math.min(rest, c.short);
    if (fill > 0) toCategories[c.category.id] = fill;
    rest -= fill;
  }
  return { ...meta, month, type: 'pull', amount, toLiving: Math.min(amount, summary.living.short) + rest, toCategories };
}
