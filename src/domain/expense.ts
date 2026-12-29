import { monthOf } from './dates';
import { isActive } from './summary';
import type { Book, Category, Day, Expense, Month } from './types';

/** 쓴 돈 적기에서 고르는 것 하나. id 가 없으면 아직 만들지 않은 항목이다 */
export type Target = { type: 'item' | 'category'; id: string | null; name: string; icon: string };

const ETC = '기타';
/** 한 달에 한두 번만 적는 카테고리는 뒤에 둔다 */
const isRare = (c: Category) => c.kind === 'saving' || ['자동이체', '경조사비'].includes(c.name);

const newestFirst = (expenses: Expense[]) => [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

function allTargets(book: Book, month: Month): { target: Target; rare: boolean }[] {
  return [
    ...book.items.filter((i) => !i.hidden).sort((a, b) => a.order - b.order).map((i) => ({ target: { type: 'item' as const, id: i.id, name: i.name, icon: i.icon }, rare: false })),
    ...book.categories
      .filter((c) => c.kind !== 'fund' && isActive(c, month))
      .sort((a, b) => a.order - b.order)
      .map((c) => ({ target: { type: 'category' as const, id: c.id, name: c.name, icon: c.icon }, rare: isRare(c) })),
  ];
}

/** 최근에 쓰던 것 → 기타 → 자동이체 · 경조사비 · 저금. 아직 아무것도 적지 않았으면 비어 있다 */
export function spendTargets(book: Book, month: Month): Target[] {
  if (book.expenses.length === 0) return [];
  const order = [...new Set(newestFirst(book.expenses).map((e) => e.target.id))];
  const rank = (t: Target) => (order.includes(t.id!) ? order.indexOf(t.id!) : order.length); // 안 쓴 것은 맨 뒤
  const all = allTargets(book, month);
  const front = all.filter((x) => !x.rare && x.target.name !== ETC).map((x) => x.target);
  const etc = all.find((x) => x.target.name === ETC)?.target;
  // 지운 '기타' 는 다시 보이지 않는다
  const etcHidden = book.items.some((i) => i.name === ETC && i.hidden);
  return [
    ...front.sort((a, b) => rank(a) - rank(b)),
    ...(etc ? [etc] : etcHidden ? [] : [{ type: 'item' as const, id: null, name: ETC, icon: ETC }]),
    ...all.filter((x) => x.rare && x.target.name !== ETC).map((x) => x.target),
  ];
}

export const findTarget = (book: Book, month: Month, name: string): Target | null => allTargets(book, month).find((x) => x.target.name === name.trim())?.target ?? null;

/** 최근에 적은 메모부터 10개까지. 항목을 고르기 전(null)에는 모든 메모에서 고른다 */
export function recentMemos(book: Book, month: Month, name: string | null): string[] {
  const id = name === null ? null : findTarget(book, month, name)?.id;
  if (id === undefined) return [];
  return [...new Set(newestFirst(book.expenses).filter((e) => id === null || e.target.id === id).map((e) => e.memo))].slice(0, 10);
}

/** 쓴 돈을 하나 더한다. 없는 항목이면 만들고, 지운 항목이면 되살린다 */
export function addExpense(book: Book, input: { name: string; icon: string; memo: string; amount: number; date: Day }, meta: { id: string; itemId: string; createdAt: string }): Book {
  const name = input.name.trim();
  const memo = input.memo.trim();
  if (!name || !memo || input.amount <= 0) throw new Error('항목 · 메모 · 금액이 모두 있어야 해요');
  if (name === '비상금') throw new Error('비상금은 비상금 창에서 빼요');
  const found = findTarget(book, monthOf(input.date), name);
  let items = book.items;
  let target: Expense['target'];
  if (found?.id) target = { type: found.type, id: found.id };
  else {
    const old = items.find((i) => i.hidden && i.name === name);
    const item = { id: old?.id ?? meta.itemId, name, icon: input.icon, order: old?.order ?? Math.max(-1, ...items.map((i) => i.order)) + 1 };
    items = old ? items.map((i) => (i.id === old.id ? item : i)) : [...items, item];
    target = { type: 'item', id: item.id };
  }
  return { ...book, items, expenses: [...book.expenses, { id: meta.id, date: input.date, target, memo, amount: input.amount, createdAt: meta.createdAt }] };
}
