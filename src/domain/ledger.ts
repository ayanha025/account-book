import { nameTaken } from './plan';
import { expensesIn } from './summary';
import type { Book, Day, Expense, Item, Month } from './types';

export type BlockRow = { spent: number; cells: { item: Item; spent: number; /** 0 이 가장 진하다 */ shade: number }[] };

const SHADES = 6;

/** 먼저 적은 항목부터 한 줄에 둘씩 아래에서 위로 쌓는다. 돌려주는 줄은 화면처럼 위에서 아래 순서다 */
export function blockRows(spents: { item: Item; spent: number }[]): BlockRow[] {
  const rank = new Map([...spents].sort((a, b) => b.spent - a.spent).map((s, i) => [s.item.id, Math.min(i, SHADES - 1)]));
  const cells = spents.map((s) => ({ ...s, shade: rank.get(s.item.id)! }));
  const rows: BlockRow[] = [];
  for (let i = 0; i < cells.length; i += 2) {
    const pair = cells.slice(i, i + 2);
    rows.unshift({ spent: pair.reduce((n, c) => n + c.spent, 0), cells: pair });
  }
  return rows;
}

/** 한 항목(또는 카테고리의 한 메모)에 그달 적은 기록. 최근 날짜, 나중에 적은 것이 위에 온다 */
export const recordsOf = (book: Book, month: Month, target: Expense['target'], memo?: string): Expense[] =>
  expensesIn(book, month)
    .filter((e) => e.target.type === target.type && e.target.id === target.id && (memo === undefined || e.memo === memo))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

export function editExpense(book: Book, id: string, input: { memo: string; amount: number; date: Day }): Book {
  const memo = input.memo.trim();
  if (!memo || input.amount <= 0) throw new Error('메모와 금액이 있어야 해요');
  return { ...book, expenses: book.expenses.map((e) => (e.id === id ? { ...e, ...input, memo } : e)) };
}

export const removeExpense = (book: Book, id: string): Book => ({ ...book, expenses: book.expenses.filter((e) => e.id !== id) });

/** 항목에 쓸 수 없는 이름이면 까닭 */
export function itemNameError(book: Book, month: Month, name: string, selfId: string): string | undefined {
  if (name.trim() === '비상금') return '비상금은 돈 나누기의 카테고리 추가에서 만들어 주세요';
  return nameTaken(book, month, name, selfId) ? '이미 있는 이름이에요. 다른 이름을 적어 주세요' : undefined;
}

export function editItem(book: Book, month: Month, id: string, input: { name: string; icon: string }): Book {
  const name = input.name.trim();
  const error = name ? itemNameError(book, month, name, id) : '이름을 적어 주세요';
  if (error) throw new Error(error);
  return { ...book, items: book.items.map((i) => (i.id === id ? { ...i, name, icon: input.icon } : i)) };
}

/** 항목을 지워도 기록은 남고, 쓴 돈 적기의 고르는 목록에서만 빠진다 */
export const hideItem = (book: Book, id: string): Book => ({ ...book, items: book.items.map((i) => (i.id === id ? { ...i, hidden: true } : i)) });
