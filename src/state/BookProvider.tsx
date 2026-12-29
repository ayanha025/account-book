import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { todayString } from '../domain/dates';
import { diffBook, isEmptyChange } from '../domain/diff';
import { emptyBook, type Book, type Day } from '../domain/types';
import type { BookStore } from '../store/BookStore';

export interface BookApi {
  status: 'loading' | 'ready' | 'failed';
  retry(): void;
  book: Book;
  today: Day;
  /** 바뀐 것만 저장하고, 저장된 뒤에 화면을 바꾼다. 실패하면 아무것도 바뀌지 않고 오류를 던진다 */
  apply(change: (book: Book) => Book): Promise<void>;
  /** 기록을 통째로 갈아 끼운다(백업 불러오기). 실패하면 지금 기록이 그대로 남는다 */
  restore(book: Book): Promise<void>;
}

const Ctx = createContext<BookApi | null>(null);

export function useBook(): BookApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBook 은 BookProvider 안에서만 써요.');
  return v;
}

/** 자정을 넘기거나 앱이 다시 보이면 오늘을 새로 읽는다 */
function useToday(fixed?: Day): Day {
  const [clock, setClock] = useState(() => todayString());
  useEffect(() => {
    if (fixed) return;
    const refresh = () => setClock(todayString());
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [fixed]);
  return fixed ?? clock;
}

export function BookProvider({ openStore, today: fixed, children }: { openStore: () => Promise<BookStore>; today?: Day; children: ReactNode }) {
  const [status, setStatus] = useState<BookApi['status']>('loading');
  const [book, setBook] = useState<Book>(emptyBook);
  const store = useRef<BookStore | null>(null);
  const latest = useRef(book);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const today = useToday(fixed);

  const show = (next: Book) => {
    latest.current = next;
    setBook(next);
  };

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      store.current ??= await openStore();
      show(await store.current.read());
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }, [openStore]);

  useEffect(() => {
    void load();
  }, [load]);

  /** 연달아 저장해도 앞의 저장이 끝난 자료 위에 더한다 */
  const enqueue = useCallback((work: (store: BookStore) => Promise<void>) => {
    const job = queue.current.then(() => {
      if (!store.current) throw new Error('저장소를 열지 못했어요');
      return work(store.current);
    });
    queue.current = job.catch(() => {});
    return job;
  }, []);

  const apply = useCallback(
    (change: (book: Book) => Book) =>
      enqueue(async (to) => {
        const next = change(latest.current);
        const diff = diffBook(latest.current, next);
        if (isEmptyChange(diff)) return;
        await to.commit(diff);
        show(next);
      }),
    [enqueue],
  );

  const restore = useCallback(
    (next: Book) =>
      enqueue(async (to) => {
        await to.restore(next);
        show(next);
      }),
    [enqueue],
  );

  const api = useMemo<BookApi>(() => ({ status, retry: () => void load(), book, today, apply, restore }), [status, load, book, today, apply, restore]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
