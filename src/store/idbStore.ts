import type { Book, Category, Expense, FundMove, Item, Plan } from '../domain/types';
import type { BookStore, Change } from './BookStore';

const TABLES = ['categories', 'items', 'expenses', 'plans', 'fundMoves'] as const;

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
  });

function open(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(name, 1);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error('다른 창에서 앱이 열려 있어 저장소를 열 수 없어요.'));
    r.onupgradeneeded = () => {
      for (const table of TABLES) r.result.createObjectStore(table, { keyPath: table === 'plans' ? 'month' : 'id' });
    };
  });
}

/** 쓰는 일을 한 번에 한다. 하나라도 실패하면 모두 되돌린다 */
async function write(db: IDBDatabase, job: (tx: IDBTransaction) => void): Promise<void> {
  const tx = db.transaction(TABLES, 'readwrite');
  const finished = done(tx);
  try {
    job(tx);
  } catch (e) {
    finished.catch(() => {}); // 되돌리면서 생기는 거부. 진짜 오류는 아래에서 던진다
    tx.abort();
    throw e;
  }
  await finished;
}

const byOrder = (a: { order: number }, b: { order: number }) => a.order - b.order;
const byCreated = (a: { createdAt: string }, b: { createdAt: string }) => a.createdAt.localeCompare(b.createdAt);

async function read(db: IDBDatabase): Promise<Book> {
  const tx = db.transaction(TABLES);
  const all = <T>(table: (typeof TABLES)[number]) => req(tx.objectStore(table).getAll() as IDBRequest<T[]>);
  const [categories, items, expenses, plans, fundMoves] = await Promise.all([all<Category>('categories'), all<Item>('items'), all<Expense>('expenses'), all<Plan>('plans'), all<FundMove>('fundMoves')]);
  return { version: 1, categories: categories.sort(byOrder), items: items.sort(byOrder), expenses: expenses.sort(byCreated), plans, fundMoves: fundMoves.sort(byCreated) };
}

function putAll(tx: IDBTransaction, put: NonNullable<Change['put']>) {
  for (const table of TABLES) for (const row of put[table] ?? []) tx.objectStore(table).put(row);
}

/** 휴대폰이 앱을 뒤에 오래 두면 저장소 연결을 끊는 일이 있다. 그때 나는 오류 */
const isLost = (e: unknown) => e instanceof DOMException && (e.name === 'InvalidStateError' || e.name === 'UnknownError');

/** 연결이 끊겼으면 한 번 다시 열어 같은 일을 다시 한다. 끊긴 저장은 통째로 되돌려지고 id 도 같아 두 번 저장되지 않는다 */
export async function openIdbStore(name = 'account-book'): Promise<BookStore> {
  const connect = async () => {
    const db = await open(name);
    db.onversionchange = () => db.close();
    return db;
  };
  let current = await connect();
  let reopening: Promise<void> | null = null;
  const reopen = (dead: IDBDatabase) => {
    if (current !== dead) return Promise.resolve(); // 다른 호출이 이미 다시 열었다
    reopening ??= connect()
      .then((db) => {
        dead.close();
        current = db;
      })
      .finally(() => (reopening = null));
    return reopening;
  };
  const retry = async <T>(job: (db: IDBDatabase) => Promise<T>): Promise<T> => {
    const used = current;
    try {
      return await job(used);
    } catch (e) {
      if (!isLost(e)) throw e;
      await reopen(used);
      return job(current);
    }
  };

  return {
    read: () => retry(read),
    commit: ({ put = {}, remove = {} }) =>
      retry((db) =>
        write(db, (tx) => {
          putAll(tx, put);
          for (const table of ['categories', 'expenses'] as const) for (const id of remove[table] ?? []) tx.objectStore(table).delete(id);
        }),
      ),
    restore: (book) =>
      retry((db) =>
        write(db, (tx) => {
          for (const table of TABLES) tx.objectStore(table).clear();
          putAll(tx, book);
        }),
      ),
  };
}
