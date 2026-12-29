import { ChevronDown, ChevronRight, ChevronUp, CircleAlert, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, EmptyState, Skeleton } from 'white-ds';
import { monthOf } from '../domain/dates';
import { makePull, pullable } from '../domain/fund';
import { formatWon } from '../domain/money';
import { expensesIn, isActive, spentByItem, spentByMemo, summarize, type Block, type MonthSummary } from '../domain/summary';
import type { Category, Expense, Month } from '../domain/types';
import { useBook } from '../state/BookProvider';
import { newId } from '../store/id';
import { notify, notifySaveFailed } from '../ui/notify';
import { SpendIcon } from '../ui/SpendIcon';
import { monthName, noteText, spentText } from '../ui/text';
import { useSheet } from '../ui/useSheet';
import { Backup } from './Backup';
import { FundSheet } from './FundSheet';
import { MonthSheet } from './MonthSheet';
import { SpendSheet } from './SpendSheet';
import './home.css';

type Props = {
  month: Month;
  /** 펼친 카드. 한 번에 하나만 펼치고, 다른 화면에 다녀와도 그대로 둔다 */
  open: string | null;
  setOpen: (open: string | null) => void;
  onMonth: (month: Month) => void;
  onPlan: (month: Month) => void;
  onLedger: () => void;
  onDetail: (target: Expense['target'], memo?: string) => void;
};

export function HomeScreen({ month, open, setOpen, onMonth, onPlan, onLedger, onDetail }: Props) {
  const { status, retry, book, today, apply } = useBook();
  const monthSheet = useSheet<true>();
  const fundSheet = useSheet<true>();
  const spendSheet = useSheet<{ start: string | null }>();
  const summary = status === 'ready' ? summarize(book, month, today) : null;
  const current = monthOf(today);
  const months = [...new Set([current, ...[...book.plans.map((p) => p.month), ...book.expenses.map((e) => monthOf(e.date))].filter((m) => m <= current)])].sort().reverse();
  const livingIn = (m: Month) => expensesIn(book, m).reduce((n, e) => n + (e.target.type === 'item' ? e.amount : 0), 0);

  const saveFund = async ({ pull, put }: { pull: number; put: number }) => {
    try {
      await apply((b) => {
        const createdAt = new Date().toISOString();
        const moves = [...b.fundMoves];
        if (pull > 0) moves.push(makePull(b, month, pull, { id: newId(), createdAt }));
        if (put > 0) moves.push({ id: newId(), month, type: 'put', amount: put, fromLiving: false, createdAt });
        return { ...b, fundMoves: moves };
      });
    } catch {
      notifySaveFailed();
      return false;
    }
    fundSheet.close();
    notify(pull && put ? `비상금에서 ${formatWon(pull)}을 빼고 ${formatWon(put)}을 넣었어요` : pull ? `비상금에서 ${formatWon(pull)}을 뺐어요` : `비상금에 ${formatWon(put)}을 넣었어요`);
    return true;
  };

  return (
    <main className="screen">
      <header className="home-head">
        <h1>
          <button type="button" className="home-head__month" disabled={status !== 'ready'} aria-label={`${monthName(month)}, 다른 달 보기`} onClick={() => monthSheet.show(true)}>
            {monthName(month)}
            <ChevronDown aria-hidden="true" />
          </button>
        </h1>
        {status === 'ready' && (
          <Backup
            onRestored={() => {
              setOpen('living');
              onMonth(current);
            }}
          />
        )}
      </header>

      {status === 'loading' && <HomeLoading month={month} />}
      {status === 'failed' && (
        <EmptyState
          className="screen-empty"
          role="alert"
          icon={<CircleAlert />}
          title="가계부를 불러오지 못했어요"
          description="잠시 뒤 다시 시도해 주세요"
          action={<Button onClick={retry}>다시 시도하기</Button>}
        />
      )}
      {status === 'ready' && !summary && (
        <>
          <EmptyState className="screen-empty" icon={<Inbox />} title="이번 달 돈을 나눠 볼까요?" description="수입을 카테고리에 나누고 남은 돈이 생활비예요" />
          <footer className="screen-foot">
            <Button size="lg" fullWidth onClick={() => onPlan(month)}>
              {monthName(month)} 돈 나누기
            </Button>
          </footer>
        </>
      )}
      {summary && (
        <>
          <MonthCards open={open} setOpen={setOpen} summary={summary} past={month < current} onFund={() => fundSheet.show(true)} onPlan={() => onPlan(month)} onLedger={onLedger} onDetail={onDetail} />
          <footer className="screen-foot">
            <Button size="lg" fullWidth onClick={() => spendSheet.show({ start: book.categories.find((c) => c.id === open)?.name ?? null })}>
              쓴 돈 적기
            </Button>
          </footer>
        </>
      )}

      <MonthSheet
        open={monthSheet.open}
        months={months.map((m) => ({ month: m, spent: livingIn(m) }))}
        value={month}
        onClose={monthSheet.close}
        onPick={(m) => {
          onMonth(m);
          monthSheet.close();
        }}
      />
      {summary && spendSheet.value && <SpendSheet key={`s${spendSheet.key}`} open={spendSheet.open} month={month} start={spendSheet.value.start} onClose={spendSheet.close} />}
      {summary && fundSheet.value && (
        <FundSheet
          key={fundSheet.key}
          open={fundSheet.open}
          balance={summary.fund.balance}
          max={pullable(book, month)}
          toFill={summary.fund.toFill}
          short={[summary.living, ...summary.categories].reduce((n, b) => n + b.short, 0)}
          onClose={fundSheet.close}
          onSave={saveFund}
        />
      )}
    </main>
  );
}

function MonthCards({ open, setOpen, summary, past, onFund, onPlan, onLedger, onDetail }: { open: string | null; setOpen: (open: string | null) => void; summary: MonthSummary; past: boolean; onFund: () => void; onPlan: () => void } & Pick<Props, 'onLedger' | 'onDetail'>) {
  const { book } = useBook();
  const { month, living, fund } = summary;
  const items = spentByItem(book, month).sort((a, b) => b.spent - a.spent);
  const fundCategory = book.categories.find((c) => c.kind === 'fund' && isActive(c, month));
  const blocks = new Map(summary.categories.map((c) => [c.category.id, c]));
  const cards: Category[] = [...summary.categories.map((c) => c.category), ...(fundCategory ? [fundCategory] : [])].sort((a, b) => a.order - b.order);

  return (
    <div className="screen-body">
      {open === 'living' && (
        <button type="button" className="home-spent" onClick={onLedger}>
          <span className="home-spent__label">{past ? `${monthName(month)}에` : '이번 달'} 쓴 생활비</span>
          <span className="home-spent__amount">{formatWon(living.spent)}</span>
          <ChevronRight aria-hidden="true" />
        </button>
      )}
      <div className="cards">
        {open === 'living' ? (
          <section className="open-card" aria-label="남은 생활비">
            <OpenHead title="남은 생활비" amount={living.left} text={living.note && noteText(living.note)} over={living.over} tall onClose={() => setOpen(null)} />
            {items.length === 0 && <p className="open-card__empty">아직 쓴 돈이 없어요</p>}
            {items.map(({ item, spent }) => (
              <button type="button" key={item.id} className="open-row" style={{ height: rowHeight(spent, living.given) }} onClick={() => onDetail({ type: 'item', id: item.id })}>
                <SpendIcon name={item.icon} />
                <span className="open-row__name open-row__name--strong">{item.name}</span>
                <span className="open-row__amount">{formatWon(spent)}</span>
              </button>
            ))}
          </section>
        ) : (
          <ClosedCard icon="용돈" name="생활비" block={living} text={spentText(living, false)} onOpen={() => setOpen('living')} />
        )}

        {cards.map((c) => {
          if (c.kind === 'fund') {
            const pulled = book.fundMoves.reduce((n, m) => n + (m.type === 'pull' && m.month === month ? m.amount : 0), 0);
            const text = fund.toFill > 0 ? `채울 돈 ${formatWon(fund.toFill)}` : pulled ? `쓴 돈 ${formatWon(pulled)}` : '아직 안 썼어요';
            return <Closed key={c.id} icon={c.icon} name={c.name} text={text} amount={fund.balance} tone={fund.toFill > 0 ? 'danger' : undefined} onOpen={onFund} haspopup />;
          }
          const block = blocks.get(c.id)!;
          const saving = c.kind === 'saving';
          if (open !== c.id) return <ClosedCard key={c.id} icon={c.icon} name={c.name} block={block} text={spentText(block, saving)} onOpen={() => setOpen(c.id)} />;
          const rows = spentByMemo(book, month, c.id);
          return (
            <section key={c.id} className="open-card" aria-label={c.name}>
              <OpenHead name={c.name} title="남은 돈" amount={block.left} text={block.note ? noteText(block.note) : spentText(block, saving)} over={block.over} onClose={() => setOpen('living')} />
              {rows.length === 0 && <p className="open-card__empty">{saving ? '아직 보낸 돈이 없어요' : '아직 쓴 돈이 없어요'}</p>}
              {rows.map(({ memo, spent }) => (
                <button type="button" key={memo} className="open-row" onClick={() => onDetail({ type: 'category', id: c.id }, memo)}>
                  <span className="open-row__name">{memo}</span>
                  <span className="open-row__amount">{formatWon(spent)}</span>
                </button>
              ))}
            </section>
          );
        })}

        <button type="button" className="plan-link" onClick={onPlan}>
          {monthName(month)} 돈 나누기
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** 많이 쓴 항목일수록 줄이 높다(시안: 생활비의 4% = 48, 37%부터 100) */
const rowHeight = (spent: number, given: number) => Math.min(100, Math.max(48, Math.round(42 + 151 * (given > 0 ? spent / given : 1))));

function OpenHead({ name, title, amount, text, over, tall, onClose }: { name?: string; title: string; amount: number; text: string | null; over: boolean; tall?: boolean; onClose: () => void }) {
  return (
    <button type="button" className="open-head" data-over={over || undefined} data-tall={tall || undefined} aria-expanded="true" onClick={onClose}>
      {name && <span className="open-head__name">{name}</span>}
      <span className="open-head__title">{title}</span>
      <span className="open-head__amount">{formatWon(amount)}</span>
      {text && <span className="open-head__text">{text}</span>}
      <ChevronUp aria-hidden="true" />
    </button>
  );
}

const ClosedCard = ({ block, text, ...rest }: { icon: string; name: string; block: Block; text: string; onOpen: () => void }) => (
  <Closed {...rest} amount={block.left} text={block.over && block.note ? noteText(block.note) : text} tone={block.over ? 'over' : undefined} />
);

function Closed({ icon, name, text, amount, tone, onOpen, haspopup }: { icon: string; name: string; text: string; amount: number; tone?: 'over' | 'danger'; onOpen: () => void; haspopup?: boolean }) {
  return (
    <button type="button" className="closed-card" data-tone={tone} aria-expanded={haspopup ? undefined : false} aria-haspopup={haspopup ? 'dialog' : undefined} onClick={onOpen}>
      <SpendIcon name={icon} />
      <span className="closed-card__words">
        <span className="closed-card__name">{name}</span>
        <span className="closed-card__text">{text}</span>
      </span>
      <span className="closed-card__amount">{formatWon(amount)} 남음</span>
      <ChevronDown aria-hidden="true" />
    </button>
  );
}

function HomeLoading({ month }: { month: Month }) {
  const row = (key: number): ReactNode => (
    <div className="loading-row" key={key}>
      <Skeleton shape="circle" width={32} height={32} />
      <Skeleton width={48} height={16} />
      <Skeleton width={80} height={16} />
    </div>
  );
  return (
    <div className="screen-body" role="status" aria-label={`${monthName(month)} 기록을 불러오고 있어요`}>
      <div className="home-spent">
        <span className="home-spent__label">이번 달 쓴 생활비</span>
        <Skeleton shape="rect" width={96} height={24} />
      </div>
      <div className="cards">
        <div className="open-card">
          <div className="open-head" data-tall>
            <span className="open-head__title">남은 생활비</span>
            <Skeleton shape="rect" width={156} height={40} className="loading-amount" />
            <span className="open-head__text">{monthName(month)} 기록을 불러오고 있어요</span>
          </div>
          {[0, 1, 2, 3].map(row)}
        </div>
        {[4, 5, 6].map((n) => (
          <div className="loading-card" key={n}>
            {row(n)}
          </div>
        ))}
      </div>
    </div>
  );
}
