import { ChevronLeft, Inbox, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Dialog, EmptyState, IconButton, TopNavigation } from 'white-ds';
import { daysInMonth, monthOf } from '../domain/dates';
import { eulReul } from '../domain/josa';
import { editExpense, editItem, hideItem, itemNameError, recordsOf, removeExpense } from '../domain/ledger';
import { formatWon } from '../domain/money';
import { percentOf, summarize } from '../domain/summary';
import type { Book, Day, Expense, Month } from '../domain/types';
import { iconFor } from '../icons/icons';
import { useBook } from '../state/BookProvider';
import { notify, notifyRemoveFailed, notifySaveFailed } from '../ui/notify';
import { RecordRow } from '../ui/RecordRow';
import { monthName } from '../ui/text';
import { useSheet } from '../ui/useSheet';
import { ItemSheet } from './ItemSheet';
import { RecordSheet } from './RecordSheet';
import { SpendSheet } from './SpendSheet';
import './ledger.css';

type Props = {
  month: Month;
  target: Expense['target'];
  /** 카테고리에서 쓴 돈은 메모(월세)마다 본다 */
  memo?: string;
  onBack: () => void;
};

/** 한 항목(식비)이나 카테고리의 한 메모(월세)에 적은 기록. 고치기와 지우기는 여기서만 한다 */
export function DetailScreen({ month, target, memo, onBack }: Props) {
  const { book, today, apply } = useBook();
  const [swiped, setSwiped] = useState<string | null>(null);
  const spendSheet = useSheet<true>();
  const itemSheet = useSheet<true>();
  const recordSheet = useSheet<Expense>();
  const ask = useSheet<Expense | 'item'>();

  const summary = summarize(book, month, today);
  const item = target.type === 'item' ? book.items.find((i) => i.id === target.id) : undefined;
  const category = target.type === 'category' ? book.categories.find((c) => c.id === target.id) : undefined;
  const owner = item ?? category;
  const block = item ? summary?.living : summary?.categories.find((c) => c.category.id === target.id);
  if (!owner) return null;

  const title = memo ?? owner.name;
  // 카테고리의 메모는 이름에 맞는 아이콘(월세 = 집)을, 없으면 카테고리의 아이콘을 쓴다
  const memoIcon = memo === undefined ? '기타' : iconFor(memo);
  const icon = memoIcon === '기타' ? owner.icon : memoIcon;
  const records = recordsOf(book, month, target, memo);
  const spent = records.reduce((n, e) => n + e.amount, 0);
  const percent = block ? percentOf(spent, block) : 0;
  const whole = item ? '한 달 생활비' : owner.name;
  const verb = category?.kind === 'saving' ? '보냈어요' : '썼어요';
  const share = percent > 0 ? `${whole}의 ${percent}%를 ${verb}` : `${whole}의 1%보다 적게 ${verb}`;
  // 이번 달까지만 쓰기로 한 카테고리의 기록은 그 뒤로 옮길 수 없다
  const end = category?.until ? `${category.until}-${daysInMonth(category.until)}` : today;

  const change = async (next: (b: Book) => Book, done: string, failed: () => void) => {
    try {
      await apply(next);
    } catch {
      failed();
      return false;
    }
    notify(done);
    return true;
  };

  const saveRecord = async (input: { memo: string; amount: number; date: Day }) => {
    const { id } = recordSheet.value!;
    const to = monthOf(input.date);
    if (await change((b) => editExpense(b, id, input), to === month ? '적은 내용을 고쳤어요' : `적은 내용을 ${monthName(to)}로 옮겼어요`, notifySaveFailed)) recordSheet.close();
  };

  const askRemove = (e: Expense) => {
    recordSheet.close();
    ask.show(e);
  };
  const asked = ask.value;
  const label = asked && asked !== 'item' ? `${asked.memo} ${formatWon(asked.amount)}을` : eulReul(owner.name);

  return (
    <main className="screen screen-white">
      <TopNavigation
        title={title}
        titleAs="h1"
        leading={<IconButton icon={<ChevronLeft />} aria-label="뒤로" onClick={onBack} />}
        actions={
          item &&
          !item.hidden && (
            <>
              <IconButton icon={<Pencil />} aria-label="항목 고치기" onClick={() => itemSheet.show(true)} />
              <IconButton icon={<Trash2 />} aria-label="항목 지우기" onClick={() => ask.show('item')} />
            </>
          )
        }
      />
      {records.length === 0 ? (
        <EmptyState className="screen-empty screen-empty--nav" icon={<Inbox />} title={category?.kind === 'saving' ? '아직 보낸 돈이 없어요' : '아직 쓴 돈이 없어요'} />
      ) : (
        <div className="screen-body">
          <div className="ledger-total">
            <span>{share}</span>
            <strong>{formatWon(spent)}</strong>
          </div>
          <div className="share" aria-hidden="true">
            <span style={{ flexGrow: percent }} />
            {percent < 100 && <span style={{ flexGrow: 100 - percent }} />}
          </div>
          <ul className="records">
            {records.map((e) => (
              <RecordRow
                key={e.id}
                expense={e}
                icon={icon}
                open={swiped === e.id}
                onOpen={(o) => setSwiped(o ? e.id : null)}
                onEdit={() => {
                  setSwiped(null);
                  recordSheet.show(e);
                }}
                onRemove={() => {
                  setSwiped(null);
                  ask.show(e);
                }}
              />
            ))}
          </ul>
        </div>
      )}
      <footer className="screen-foot">
        <Button size="lg" fullWidth onClick={() => spendSheet.show(true)}>
          쓴 돈 적기
        </Button>
      </footer>

      {spendSheet.value && <SpendSheet key={`s${spendSheet.key}`} open={spendSheet.open} month={month} start={owner.name} startMemo={memo} onClose={spendSheet.close} />}
      {recordSheet.value && (
        <RecordSheet
          key={`r${recordSheet.key}`}
          open={recordSheet.open}
          expense={recordSheet.value}
          name={owner.name}
          icon={owner.icon}
          first={category?.from ?? [...book.plans.map((p) => p.month), month].sort()[0]!}
          last={end < today ? end : today}
          onClose={recordSheet.close}
          onSave={saveRecord}
          onRemove={() => askRemove(recordSheet.value!)}
        />
      )}
      {item && itemSheet.value && (
        <ItemSheet
          key={`i${itemSheet.key}`}
          open={itemSheet.open}
          item={item}
          nameError={(name) => itemNameError(book, month, name, item.id)}
          onClose={itemSheet.close}
          onSave={async (input) => {
            if (await change((b) => editItem(b, month, item.id, input), '항목을 고쳤어요', notifySaveFailed)) itemSheet.close();
          }}
        />
      )}
      {asked && (
        <Dialog
          key={`a${ask.key}`}
          className="ask"
          tone="danger"
          open={ask.open}
          onOpenChange={(o) => !o && ask.close()}
          cancelLabel="닫기"
          confirmLabel="지우기"
          title={`${label} 지울까요?`}
          description={asked === 'item' ? '적은 기록은 남고 고르는 목록에서만 사라져요' : '지우면 되돌릴 수 없어요'}
          onConfirm={() => void change((b) => (asked === 'item' ? hideItem(b, target.id) : removeExpense(b, asked.id)), `${label} 지웠어요`, notifyRemoveFailed)}
        />
      )}
    </main>
  );
}
