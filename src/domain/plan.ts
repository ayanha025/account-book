import { monthOf, shiftMonth } from './dates';
import { isActive, planOf, summarize } from './summary';
import type { Book, Category, CategoryKind, FundMove, Month, Plan } from './types';

/** 돈 나누기 화면을 열 때의 내용. 새 달은 카테고리만 남고 모두 0원이다 */
export function startPlan(book: Book, month: Month): Plan {
  const plan = planOf(book, month) ?? { month, incomes: [], allocations: {}, livingCarry: 0 };
  const allocations = { ...plan.allocations };
  for (const c of book.categories) if (c.kind !== 'fund' && isActive(c, month)) allocations[c.id] ??= { amount: 0, carry: 0 };
  return { ...plan, allocations };
}

/** '불러오기' 를 누르면 채울 지난달 남은 돈. 지난달 기록이 없으면 null(버튼 비활성) */
export function lastMonthLeft(book: Book, month: Month, target: 'living' | (string & {})): number | null {
  const last = shiftMonth(month, -1);
  const summary = summarize(book, last, `${month}-01`);
  if (!summary) return null;
  if (target === 'living') return summary.living.left;
  return summary.categories.find((c) => c.category.id === target)?.left ?? null;
}

/** 이 달이나 그 뒤에 쓰는 이름과 겹치는지. 항목과 겹쳐도 쓴 돈 적기에서 구별할 수 없어 막는다 */
export function nameTaken(book: Book, month: Month, name: string, selfId?: string): boolean {
  const names = [
    '생활비',
    ...book.categories.filter((c) => c.id !== selfId && (!c.until || month <= c.until)).map((c) => c.name),
    ...book.items.filter((i) => i.id !== selfId && !i.hidden).map((i) => i.name),
  ];
  return names.includes(name.trim());
}

const replace = (book: Book, id: string, change: (c: Category) => Category): Book => ({ ...book, categories: book.categories.map((c) => (c.id === id ? change(c) : c)) });

/** 기록이 있으면 그 달까지만 쓰고, 이번 달 기록이 없으면 바로 뺀다. 지난달들의 기록은 남긴다 */
export function removeCategory(book: Book, month: Month, id: string): Book {
  const category = book.categories.find((c) => c.id === id);
  if (!category) return book;
  if (category.kind === 'fund') throw new Error('비상금은 지울 수 없어요');
  const used = book.expenses.filter((e) => e.target.type === 'category' && e.target.id === id).map((e) => monthOf(e.date));
  const lastUsed = used.sort().at(-1);
  if (lastUsed && lastUsed >= month) return replace(book, id, (c) => ({ ...c, until: lastUsed }));
  if (category.from < month) return replace(book, id, (c) => ({ ...c, until: shiftMonth(month, -1) }));
  return { ...book, categories: book.categories.filter((c) => c.id !== id) };
}

/** '계속 쓰기' */
export const keepCategory = (book: Book, id: string): Book =>
  replace(book, id, (c) => {
    const kept = { ...c };
    delete kept.until;
    return kept;
  });

const KINDS: Record<string, CategoryKind> = { 비상금: 'fund', 저금: 'saving' };

/** 카테고리를 만들고 그달에 돈을 넣는다. 이름이 '비상금' 이면 비상금이 되어 넣을 돈은 생활비에서 빼고, 지난달 남은 돈은 빼지 않는다 */
export function addCategory(book: Book, month: Month, input: { name: string; icon: string; amount: number; carry: number }, meta: { id: string; createdAt: string }): Book {
  const name = input.name.trim();
  if (!name) throw new Error('이름을 적어 주세요');
  if (nameTaken(book, month, name)) throw new Error('이미 있는 이름이에요');
  const kind = KINDS[name] ?? 'normal';
  const category: Category = { id: meta.id, name, icon: input.icon, kind, order: Math.max(-1, ...book.categories.map((c) => c.order)) + 1, from: month };
  const next = { ...book, categories: [...book.categories, category] };
  if (kind === 'fund') {
    const put = (amount: number, fromLiving: boolean): FundMove[] =>
      amount > 0 ? [{ id: `${meta.id}-${fromLiving ? 'put' : 'carry'}`, month, type: 'put', amount, fromLiving, createdAt: meta.createdAt }] : [];
    return { ...next, fundMoves: [...book.fundMoves, ...put(input.carry, false), ...put(input.amount, true)] };
  }
  const plan = startPlan(next, month);
  plan.allocations[category.id] = { amount: input.amount, carry: input.carry };
  return { ...next, plans: withPlan(book, plan) };
}

export function editCategory(book: Book, month: Month, id: string, input: { name: string; icon: string; amount: number; carry: number }): Book {
  const name = input.name.trim();
  if (!name) throw new Error('이름을 적어 주세요');
  if (nameTaken(book, month, name, id)) throw new Error('이미 있는 이름이에요');
  if (KINDS[name] === 'fund') throw new Error('비상금은 카테고리 추가에서 만들어 주세요');
  const plan = startPlan(book, month);
  plan.allocations[id] = { amount: input.amount, carry: input.carry };
  return { ...replace(book, id, (c) => ({ ...c, name, icon: input.icon, kind: KINDS[name] ?? c.kind })), plans: withPlan(book, plan) };
}

/** 그 달의 돈 나누기를 바꿔 끼운다 */
export const withPlan = (book: Book, plan: Plan): Plan[] => [...book.plans.filter((p) => p.month !== plan.month), plan];
