import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOVEMBER, cat, november, spend } from '../domain/sample';
import { emptyBook, type Expense } from '../domain/types';
import type { BookStore } from './BookStore';
import { openIdbStore } from './idbStore';

let n = 0;
let name: string;
let store: BookStore;
beforeEach(async () => {
  name = `book-test-${n++}`;
  store = await openIdbStore(name);
});

describe('휴대폰 안에 저장', () => {
  it('처음에는 비어 있다', async () => {
    expect(await store.read()).toEqual(emptyBook());
  });

  it('저장한 것은 앱을 다시 열어도 남는다', async () => {
    const e = spend('item', 'food', 5900);
    await store.commit({ put: { expenses: [e], plans: [NOVEMBER] } });
    const again = await openIdbStore(name);
    expect(await again.read()).toEqual({ ...emptyBook(), expenses: [e], plans: [NOVEMBER] });
  });

  it('같은 id 는 덮어쓰고, 지우기는 그것만 지운다', async () => {
    const [a, b] = [spend('item', 'food', 1000), spend('item', 'food', 2000)];
    await store.commit({ put: { expenses: [a, b] } });
    await store.commit({ put: { expenses: [{ ...a, amount: 1500 }] }, remove: { expenses: [b.id] } });
    expect((await store.read()).expenses).toEqual([{ ...a, amount: 1500 }]);
  });

  it('카테고리와 항목은 순서대로, 쓴 돈은 적은 순서대로 읽는다', async () => {
    const [a, b] = [spend('item', 'food', 1), spend('item', 'food', 2)];
    await store.commit({ put: { categories: [cat('a', '나중', 1), cat('b', '먼저', 0)], expenses: [b, a] } });
    const book = await store.read();
    expect(book.categories.map((c) => c.name)).toEqual(['먼저', '나중']);
    expect(book.expenses.map((e) => e.amount)).toEqual([1, 2]);
  });

  it('하나라도 저장하지 못하면 모두 되돌린다', async () => {
    const broken = { ...spend('item', 'food', 1), id: undefined } as unknown as Expense;
    await expect(store.commit({ put: { categories: [cat('a', '여행', 0)], expenses: [broken] } })).rejects.toThrow();
    expect(await store.read()).toEqual(emptyBook());
  });

  it('되돌리기는 지금 자료를 모두 갈아 끼우고, 실패하면 지금 자료를 남긴다', async () => {
    await store.commit({ put: { categories: [cat('old', '옛것', 0)] } });
    const book = november([spend('item', 'food', 1)]);
    await store.restore(book);
    expect(await store.read()).toEqual(book);
    await expect(store.restore({ ...emptyBook(), plans: [{} as never] })).rejects.toThrow();
    expect(await store.read()).toEqual(book);
  });

  it('휴대폰이 저장소 연결을 끊어도 다시 열어 저장한다', async () => {
    const open = vi.spyOn(indexedDB, 'open');
    const s = await openIdbStore(name);
    const db = (open.mock.results[0]!.value as IDBOpenDBRequest).result;
    open.mockRestore();
    db.close();
    await s.commit({ put: { categories: [cat('a', '여행', 0)] } });
    expect((await s.read()).categories).toHaveLength(1);
  });
});
