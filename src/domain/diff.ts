import type { Change } from '../store/BookStore';
import type { Book } from './types';

/** 고치기 전과 뒤를 견주어 저장할 것만 고른다 */
export function diffBook(before: Book, after: Book) {
  const changed = <T>(a: T[], b: T[], key: (x: T) => string) => {
    const old = new Map(a.map((x) => [key(x), JSON.stringify(x)]));
    return b.filter((x) => old.get(key(x)) !== JSON.stringify(x));
  };
  const gone = (a: { id: string }[], b: { id: string }[]) => a.filter((x) => !b.some((y) => y.id === x.id)).map((x) => x.id);
  const id = (x: { id: string }) => x.id;
  return {
    put: {
      categories: changed(before.categories, after.categories, id),
      items: changed(before.items, after.items, id),
      expenses: changed(before.expenses, after.expenses, id),
      plans: changed(before.plans, after.plans, (p) => p.month),
      fundMoves: changed(before.fundMoves, after.fundMoves, id),
    },
    remove: { categories: gone(before.categories, after.categories), expenses: gone(before.expenses, after.expenses) },
  } satisfies Change;
}

export const isEmptyChange = ({ put = {}, remove = {} }: Change) => [...Object.values(put), ...Object.values(remove)].every((list) => list.length === 0);
