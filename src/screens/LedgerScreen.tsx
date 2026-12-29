import { ChevronLeft, Inbox } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Button, EmptyState, IconButton, TopNavigation } from 'white-ds';
import { blockRows, type BlockRow } from '../domain/ledger';
import { formatWon } from '../domain/money';
import { percentOf, spentByItem, summarize } from '../domain/summary';
import type { Month } from '../domain/types';
import { useBook } from '../state/BookProvider';
import { SpendPicture } from '../ui/SpendIcon';
import { monthName } from '../ui/text';
import { useSheet } from '../ui/useSheet';
import { SpendSheet } from './SpendSheet';
import './ledger.css';

/** 화면 전체가 한 달 생활비. 쓴 만큼 블록이 아래에서부터 쌓이고 빈 곳이 남은 돈이다 */
export function LedgerScreen({ month, onBack, onItem }: { month: Month; onBack: () => void; onItem: (id: string) => void }) {
  const { book, today } = useBook();
  const spendSheet = useSheet<true>();
  const living = summarize(book, month, today)?.living;
  if (!living) return null;
  const rows = blockRows(spentByItem(book, month));
  const left = living.over ? 0 : living.left;
  // 빈 곳이 글자를 넣을 만큼 크지 않으면 남은 돈을 위에 적는다
  const roomy = left / (living.given + living.pulled) >= 0.1;
  const extra = living.over ? `${formatWon(living.spent - living.given)} 넘게 썼어요` : roomy ? '' : `${formatWon(left)} 남았어요`;

  return (
    <main className="screen screen-white">
      <TopNavigation title="생활비 내역" titleAs="h1" leading={<IconButton icon={<ChevronLeft />} aria-label="뒤로" onClick={onBack} />} />
      {rows.length === 0 ? (
        <EmptyState className="screen-empty screen-empty--nav" icon={<Inbox />} title="아직 쓴 돈이 없어요" description="쓴 돈을 적으면 항목별로 쌓여요" />
      ) : (
        <div className="screen-body ledger">
          <div className="ledger-total" data-over={living.over || undefined}>
            <span>{[`${monthName(month)}에 쓴 생활비`, extra].filter(Boolean).join(' · ')}</span>
            <strong>{formatWon(living.spent)}</strong>
          </div>
          <div className="stack">
            {left > 0 && (
              <div className="stack__left" style={{ flexGrow: left }}>
                {roomy && `${formatWon(left)} 남았어요`}
              </div>
            )}
            {rows.map((row) => (
              <StackRow key={row.cells[0]!.item.id} row={row} percent={(spent) => percentOf(spent, living)} onItem={onItem} />
            ))}
          </div>
        </div>
      )}
      <footer className="screen-foot">
        <Button size="lg" fullWidth onClick={() => spendSheet.show(true)}>
          쓴 돈 적기
        </Button>
      </footer>
      {spendSheet.value && <SpendSheet key={spendSheet.key} open={spendSheet.open} month={month} start={null} onClose={spendSheet.close} />}
    </main>
  );
}

const StackRow = ({ row, percent, onItem }: { row: BlockRow; percent: (spent: number) => number; onItem: (id: string) => void }) => (
  <div className="stack__row" style={{ flexGrow: row.spent }}>
    {row.cells.map(({ item, spent, shade }) => (
      <button
        type="button"
        key={item.id}
        className="block"
        data-shade={shade}
        data-alone={row.cells.length === 1 || undefined}
        style={{ '--grow': spent } as CSSProperties}
        aria-label={`${item.name} ${formatWon(spent)}, ${percent(spent)}%`}
        onClick={() => onItem(item.id)}
      >
        <span className="block__in">
          <SpendPicture name={item.icon} size={20} />
          <span className="block__name">{item.name}</span>
          <span className="block__amount">{formatWon(spent)}</span>
          <span className="block__percent">{percent(spent)}%</span>
        </span>
      </button>
    ))}
  </div>
);
