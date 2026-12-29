import { dayOf, daysInMonth, monthOf, shiftMonth } from './dates';
import type { Book, Category, Day, Expense, Item, Month } from './types';

/** 비상금의 기준 금액. 이보다 적으면 '채울 돈' 을 보여 준다 */
export const FUND_TARGET = 200_000;

/** 블록 아래에 붙는 설명. 문구는 화면이 만든다 */
export type Note =
  | { type: 'perDay'; days: number; amount: number } // 12일 동안 하루 30,600원씩
  | { type: 'spentPerDay'; amount: number } // 하루 24,800원씩 썼어요
  | { type: 'pull' } // 비상금에서 금액을 빼 주세요
  | { type: 'added'; amount: number } // 비상금에서 30,000원을 더했어요
  | { type: 'refill' }; // 비상금을 다 썼어요. 비상금에 돈을 더 넣어 주세요

/** 생활비나 카테고리 하나의 돈 */
export type Block = {
  /** 이번 달에 정한 돈(지난달 남은 돈 포함) */
  given: number;
  /** 이번 달에 비상금에서 더한 돈 */
  pulled: number;
  spent: number;
  /** 남은 돈. 0원보다 작아지지 않는다 */
  left: number;
  /** 아직 메우지 못한 돈 */
  short: number;
  /** 정한 돈보다 더 썼는지. 비상금으로 메워도 그달에는 계속 true(주황) */
  over: boolean;
  note: Note | null;
};

export type MonthSummary = {
  month: Month;
  income: number;
  /** 수입보다 얼마나 많이 나눴는지. 0 보다 크면 저장할 수 없다 */
  overIncome: number;
  living: Block;
  /** 보이는 순서대로. 비상금은 fund 에 따로 있다 */
  categories: (Block & { category: Category })[];
  fund: { balance: number; toFill: number };
};

const sum = <T>(list: readonly T[], amount: (x: T) => number) => list.reduce((total, x) => total + amount(x), 0);
const floor100 = (n: number) => Math.floor(n / 100) * 100;

export const isActive = (c: Category, month: Month) => c.from <= month && (!c.until || month <= c.until);
export const expensesIn = (book: Book, month: Month) => book.expenses.filter((e) => monthOf(e.date) === month);
export const planOf = (book: Book, month: Month) => book.plans.find((p) => p.month === month);

/** 그달 말의 비상금. 달이 바뀌어도 이어진다 */
export const fundBalance = (book: Book, month: Month) => sum(book.fundMoves, (m) => (m.month > month ? 0 : m.type === 'put' ? m.amount : -m.amount));

function block(given: number, pulled: number, spent: number, balance: number): Block {
  const rest = given + pulled - spent;
  const over = spent > given;
  const left = Math.max(0, rest);
  const short = Math.max(0, -rest);
  let note: Note | null = null;
  if (over) {
    if (left === 0 && balance <= 0) note = { type: 'refill' };
    else note = short > 0 ? { type: 'pull' } : { type: 'added', amount: pulled };
  }
  return { given, pulled, spent, left, short, over, note };
}

function categoryBlocks(book: Book, month: Month): MonthSummary['categories'] {
  const plan = planOf(book, month);
  const spentIn = expensesIn(book, month).filter((e) => e.target.type === 'category');
  const balance = fundBalance(book, month);
  return book.categories
    .filter((c) => c.kind !== 'fund' && (isActive(c, month) || spentIn.some((e) => e.target.id === c.id)))
    .sort((a, b) => a.order - b.order)
    .map((category) => {
      const share = isActive(category, month) ? plan?.allocations[category.id] : undefined;
      const pulled = sum(book.fundMoves, (m) => (m.type === 'pull' && m.month === month ? (m.toCategories[category.id] ?? 0) : 0));
      const spent = sum(spentIn, (e) => (e.target.id === category.id ? e.amount : 0));
      return { category, ...block((share?.amount ?? 0) + (share?.carry ?? 0), pulled, spent, balance) };
    });
}

/** 지난달까지만 쓰기로 한 카테고리에 남은 돈. 이번 달 생활비에 저절로 더한다 */
function leftOfEnded(book: Book, month: Month): number {
  const last = shiftMonth(month, -1);
  if (!planOf(book, last)) return 0;
  return sum(categoryBlocks(book, last), (c) => (c.category.until === last ? c.left : 0));
}

/** 한 달의 돈을 모두 계산한다. 아직 돈을 나누지 않은 달은 null */
export function summarize(book: Book, month: Month, today: Day): MonthSummary | null {
  const plan = planOf(book, month);
  if (!plan) return null;
  const categories = categoryBlocks(book, month);
  const shown = new Set(categories.map((c) => c.category.id));
  const active = book.categories.filter((c) => c.kind !== 'fund' && isActive(c, month));

  const income = sum(plan.incomes, (i) => i.amount);
  const allocated = sum(active, (c) => plan.allocations[c.id]?.amount ?? 0);
  const filled = sum(book.fundMoves, (m) => (m.type === 'put' && m.fromLiving && m.month === month ? m.amount : 0));
  const rest = income - allocated - filled;

  const pulls = book.fundMoves.filter((m) => m.type === 'pull').filter((m) => m.month === month);
  // 기록과 함께 사라진 카테고리에 더했던 돈은 갈 곳이 없으니 생활비로 돌린다
  const pulled = sum(pulls, (m) => m.toLiving + sum(Object.entries(m.toCategories), ([id, amount]) => (shown.has(id) ? 0 : amount)));
  const livingExpenses = expensesIn(book, month).filter((e) => e.target.type === 'item');
  const balance = fundBalance(book, month);
  const living = block(rest + plan.livingCarry + leftOfEnded(book, month), pulled, sum(livingExpenses, (e) => e.amount), balance);

  return {
    month,
    income,
    overIncome: Math.max(0, -rest),
    living: { ...living, note: living.note ?? daily(living, month, today, livingExpenses) },
    categories,
    fund: { balance, toFill: Math.max(0, FUND_TARGET - balance) },
  };
}

function daily(living: Block, month: Month, today: Day, expenses: Expense[]): Note {
  const days = daysInMonth(month);
  if (month < monthOf(today)) return { type: 'spentPerDay', amount: floor100(living.spent / days) };
  // 오늘 이미 썼으면 내일부터 센다
  const used = month > monthOf(today) ? 0 : dayOf(today) - (expenses.some((e) => e.date === today) ? 0 : 1);
  const left = Math.max(1, days - used);
  return { type: 'perDay', days: left, amount: floor100(living.left / left) };
}

function group<K>(expenses: Expense[], keyOf: (e: Expense) => K): Map<K, number> {
  const out = new Map<K, number>();
  for (const e of [...expenses].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) out.set(keyOf(e), (out.get(keyOf(e)) ?? 0) + e.amount);
  return out;
}

/** 생활비 항목마다 쓴 돈. 그달에 먼저 적은 항목이 앞에 온다(생활비 내역의 블록이 쌓이는 순서) */
export function spentByItem(book: Book, month: Month): { item: Item; spent: number }[] {
  const items = new Map(book.items.map((i) => [i.id, i]));
  return [...group(expensesIn(book, month).filter((e) => e.target.type === 'item'), (e) => e.target.id)].flatMap(([id, spent]) => {
    const item = items.get(id);
    return item ? [{ item, spent }] : [];
  });
}

/** 펼친 카테고리의 줄(월세 · 휴대폰). 메모마다 더한다 */
export function spentByMemo(book: Book, month: Month, categoryId: string): { memo: string; spent: number }[] {
  const mine = expensesIn(book, month).filter((e) => e.target.type === 'category' && e.target.id === categoryId);
  return [...group(mine, (e) => e.memo)].map(([memo, spent]) => ({ memo, spent }));
}

/** 한 달 돈의 몇 %인지. 넘게 썼으면 쓴 돈 전체 기준 */
export function percentOf(amount: number, { given, pulled, spent }: Pick<Block, 'given' | 'pulled' | 'spent'>): number {
  const whole = Math.max(given + pulled, spent);
  return whole > 0 ? Math.round((amount / whole) * 100) : 0;
}
