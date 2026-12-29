import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ToastProvider } from 'white-ds';
import { monthOf } from './domain/dates';
import type { Day, Expense, Month } from './domain/types';
import { DetailScreen } from './screens/DetailScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LedgerScreen } from './screens/LedgerScreen';
import { PlanScreen } from './screens/PlanScreen';
import { BookProvider, useBook } from './state/BookProvider';
import type { BookStore } from './store/BookStore';
import { useKeyboardInset } from './ui/useKeyboardInset';

/** 홈 위에 쌓이는 화면 */
type Page = { page: 'plan'; month: Month } | { page: 'ledger'; month: Month } | { page: 'detail'; month: Month; target: Expense['target']; memo?: string };

function Shell() {
  const { today } = useBook();
  useKeyboardInset();
  const [picked, setPicked] = useState<Month | null>(null);
  const [open, setOpen] = useState<string | null>('living');
  const [pages, setPages] = useState<Page[]>([]);
  const depth = useRef(0);
  /** 화면마다 떠날 때의 스크롤. 돌아오면 그 자리로 간다 */
  const scrolls = useRef<number[]>([]);
  const guard = useRef<(() => boolean) | null>(null);
  const setGuard = useCallback((g: (() => boolean) | null) => {
    guard.current = g;
  }, []);
  const month = picked ?? monthOf(today);

  // 휴대폰의 뒤로 가기(밀기)로도 앞 화면으로 돌아간다. 저장하지 않은 것이 있으면 먼저 묻는다
  useEffect(() => {
    window.history.replaceState({ depth: 0 }, '');
    const onPop = (e: PopStateEvent) => {
      const to = Number((e.state as { depth?: number } | null)?.depth ?? 0);
      if (to >= depth.current) return;
      if (guard.current && !guard.current()) {
        window.history.pushState({ depth: depth.current }, '');
        return;
      }
      depth.current = to;
      setPages((p) => p.slice(0, to));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, scrolls.current[pages.length] ?? 0);
  }, [pages.length]);

  const go = (page: Page) => {
    scrolls.current = [...scrolls.current.slice(0, depth.current), window.scrollY];
    depth.current += 1;
    window.history.pushState({ depth: depth.current }, '');
    setPages((p) => [...p, page]);
  };
  const back = () => window.history.back();

  const top = pages.at(-1);
  if (top?.page === 'plan') return <PlanScreen month={top.month} setGuard={setGuard} onBack={back} />;
  if (top?.page === 'ledger') return <LedgerScreen month={top.month} onBack={back} onItem={(id) => go({ page: 'detail', month: top.month, target: { type: 'item', id } })} />;
  if (top?.page === 'detail') return <DetailScreen month={top.month} target={top.target} memo={top.memo} onBack={back} />;
  return (
    <HomeScreen
      key={month}
      month={month}
      open={open}
      setOpen={setOpen}
      onMonth={(m) => {
        if (m !== month) setOpen('living');
        setPicked(m === monthOf(today) ? null : m);
      }}
      onPlan={(m) => go({ page: 'plan', month: m })}
      onLedger={() => go({ page: 'ledger', month })}
      onDetail={(target, memo) => go({ page: 'detail', month, target, memo })}
    />
  );
}

export const App = ({ openStore, today }: { openStore: () => Promise<BookStore>; today?: Day }) => (
  <ToastProvider offset={96}>
    <BookProvider openStore={openStore} today={today}>
      <Shell />
    </BookProvider>
  </ToastProvider>
);
