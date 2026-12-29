import type { Book, Category, Expense, FundMove, Item, Plan } from '../domain/types';

/** 한 번에 저장할 것들. 모두 저장되거나 하나도 저장되지 않는다 */
export type Change = {
  put?: { categories?: Category[]; items?: Item[]; expenses?: Expense[]; plans?: Plan[]; fundMoves?: FundMove[] };
  /** 지울 것의 id */
  remove?: { categories?: string[]; expenses?: string[] };
};

/** 화면은 이 창구만 부른다. 지금은 휴대폰 안(IndexedDB), 나중에 온라인 저장을 더할 때는 이 모양의 구현을 하나 더 만든다 */
export interface BookStore {
  read(): Promise<Book>;
  commit(change: Change): Promise<void>;
  /** 지금 자료를 모두 갈아 끼운다(백업 되돌리기) */
  restore(book: Book): Promise<void>;
}
