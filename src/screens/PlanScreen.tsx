import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button, Dialog, IconButton, TopNavigation } from 'white-ds';
import { monthOf, shiftMonth } from '../domain/dates';
import { diffBook, isEmptyChange } from '../domain/diff';
import { makePull, pullable } from '../domain/fund';
import { eulReul } from '../domain/josa';
import { formatWon } from '../domain/money';
import { addCategory, editCategory, keepCategory, lastMonthLeft, nameTaken, removeCategory, startPlan, withPlan } from '../domain/plan';
import { FUND_TARGET, isActive, planOf, summarize } from '../domain/summary';
import type { Book, Category, Income, Month, Plan } from '../domain/types';
import { useBook } from '../state/BookProvider';
import { newId } from '../store/id';
import { notify, notifySaveFailed } from '../ui/notify';
import { SpendIcon } from '../ui/SpendIcon';
import { monthName } from '../ui/text';
import { useSheet } from '../ui/useSheet';
import { CategorySheet, type CategoryInput } from './CategorySheet';
import { FundSheet } from './FundSheet';
import { IncomeSheet } from './IncomeSheet';
import { LivingSheet } from './LivingSheet';
import './plan.css';

type Ask = { type: 'income'; income: Income } | { type: 'category'; category: Category } | { type: 'leave' };

type Props = {
  month: Month;
  /** 뒤로 가기(버튼 · 밀기)를 눌렀을 때 나가도 되는지 묻는 함수를 맡긴다 */
  setGuard: (canLeave: (() => boolean) | null) => void;
  onBack: () => void;
};

/** 고치는 동안에는 draft 만 바뀌고, 저장하기를 눌러야 실제로 저장된다 */
export function PlanScreen({ month, setGuard, onBack }: Props) {
  const { book, today, apply } = useBook();
  const [start] = useState<Book>(() => ({ ...book, plans: withPlan(book, startPlan(book, month)) }));
  const [draft, setDraft] = useState(start);
  const [saving, setSaving] = useState(false);
  const [lastEdited, setLastEdited] = useState<string | null>(null);
  const [filled, setFilled] = useState(false);
  const incomeSheet = useSheet<{ income: Income | null }>();
  const categorySheet = useSheet<{ category: Category | null }>();
  const livingSheet = useSheet<true>();
  const fundSheet = useSheet<true>();
  const ask = useSheet<Ask>();

  const plan = planOf(draft, month)!;
  const summary = summarize(draft, month, today)!;
  const { living, fund, overIncome, income } = summary;
  const dirty = useMemo(() => !isEmptyChange(diffBook(start, draft)), [start, draft]);
  const rows = draft.categories.filter((c) => isActive(c, month)).sort((a, b) => a.order - b.order);

  const { show: showAsk } = ask;
  useEffect(() => {
    setGuard(() => {
      if (!dirty) return true;
      showAsk({ type: 'leave' });
      return false;
    });
    return () => setGuard(null);
  }, [dirty, setGuard, showAsk]);

  const leave = () => {
    setGuard(null);
    onBack();
  };

  const save = async () => {
    setSaving(true);
    try {
      await apply(() => draft);
    } catch {
      setSaving(false);
      notifySaveFailed();
      return;
    }
    leave();
    notify(`${monthName(month)} 돈을 나눴어요`);
  };

  const setPlan = (change: (p: Plan) => Plan) => setDraft((d) => ({ ...d, plans: withPlan(d, change(planOf(d, month)!)) }));

  const saveIncome = (input: { name: string; amount: number }) => {
    const old = incomeSheet.value?.income;
    setPlan((p) => ({ ...p, incomes: old ? p.incomes.map((i) => (i.id === old.id ? { ...i, ...input } : i)) : [...p.incomes, { id: newId(), ...input }] }));
    incomeSheet.close();
    notify(old ? `${eulReul(input.name)} 고쳤어요` : `${eulReul(input.name)} 추가했어요`);
  };

  const saveCategory = (input: CategoryInput) => {
    const old = categorySheet.value?.category;
    const id = old?.id ?? newId();
    setDraft((d) => (old ? editCategory(d, month, id, input) : addCategory(d, month, input, { id, createdAt: new Date().toISOString() })));
    setLastEdited(id);
    categorySheet.close();
    notify(old ? `${eulReul(input.name)} 고쳤어요` : `${eulReul(input.name)} 추가했어요`);
  };

  const nameError = (selfId?: string) => (name: string) => {
    if (nameTaken(draft, month, name, selfId)) return '이미 있는 이름이에요. 다른 이름을 적어 주세요';
    if (selfId && name === '비상금') return '비상금은 카테고리 추가에서 만들어 주세요';
    return undefined;
  };

  const saveFund = async ({ pull, put }: { pull: number; put: number }) => {
    const createdAt = new Date().toISOString();
    const moves = [...draft.fundMoves];
    if (pull > 0) moves.push(makePull(draft, month, pull, { id: newId(), createdAt }));
    if (put > 0) moves.push({ id: newId(), month, type: 'put', amount: put, fromLiving: true, createdAt });
    setDraft({ ...draft, fundMoves: moves });
    setFilled(put > 0);
    fundSheet.close();
    const full = put > 0 && fund.balance - pull + put >= FUND_TARGET;
    notify(pull && put ? `비상금에서 ${formatWon(pull)}을 빼고 ${formatWon(put)}을 넣었어요` : pull ? `비상금에서 ${formatWon(pull)}을 뺐어요` : full ? `비상금 ${formatWon(FUND_TARGET)}을 다 채웠어요` : `비상금 ${formatWon(put)}을 채웠어요`);
    return true;
  };

  /** 둘째 줄: 지우기로 함 → 지난달 남은 돈 → 저금이면 보내는 곳 */
  const subtitle = (c: Category): string | undefined => {
    if (c.kind === 'fund') return fund.toFill > 0 ? `채울 돈 ${formatWon(fund.toFill)}` : filled ? `${formatWon(FUND_TARGET)}을 다 채웠어요` : undefined;
    if (c.until) return `${monthName(c.until)}까지만 써요`;
    const carry = plan.allocations[c.id]?.carry ?? 0;
    if (carry > 0) return `지난달 남은 돈 ${formatWon(carry)}`;
    if (c.kind !== 'saving') return undefined;
    return [...new Set(draft.expenses.filter((e) => e.target.id === c.id).map((e) => e.memo))].slice(0, 3).join(' · ') || undefined;
  };

  /** 지우면 어떻게 되는지. 이 달이나 뒷달에 기록이 있으면 그 달까지 쓴다 */
  const removal = (c: Category) => {
    const after = removeCategory(draft, month, c.id).categories.find((x) => x.id === c.id);
    const until = after?.until && after.until >= month ? after.until : null;
    return { until, spent: draft.expenses.filter((e) => e.target.id === c.id && monthOf(e.date) === until).reduce((n, e) => n + e.amount, 0) };
  };

  const askProps = () => {
    const a = ask.value;
    if (a?.type === 'income')
      return {
        title: `${eulReul(a.income.name)} 지울까요?`,
        description: `생활비가 ${formatWon(a.income.amount)} 줄어요\n지우면 되돌릴 수 없어요`,
        confirmLabel: '지우기',
        onConfirm: () => {
          setPlan((p) => ({ ...p, incomes: p.incomes.filter((i) => i.id !== a.income.id) }));
          notify(`${eulReul(a.income.name)} 지웠어요`);
        },
      };
    if (a?.type === 'category') {
      const c = a.category;
      const { until, spent } = removal(c);
      const amount = plan.allocations[c.id]?.amount ?? 0;
      const next = until && monthName(shiftMonth(until, 1));
      const left = until ? (summarize(draft, until, today)?.categories.find((x) => x.category.id === c.id)?.left ?? 0) : 0;
      return {
        title: next ? `${eulReul(c.name)} ${next}부터 지울까요?` : `${eulReul(c.name)} 지울까요?`,
        description: until
          ? `${monthName(until)}에 쓴 ${formatWon(spent)}은 그대로 남아요${left ? `\n남은 ${formatWon(left)}은 ${next} 생활비에 더해요` : ''}`
          : amount
            ? `넣어 둔 ${formatWon(amount)}은 ${monthName(month)} 생활비에 더해요`
            : undefined,
        confirmLabel: '지우기',
        onConfirm: () => {
          setDraft((d) => removeCategory(d, month, c.id));
          notify(next ? `${eulReul(c.name)} ${next}부터 지워요` : `${eulReul(c.name)} 지웠어요`);
        },
      };
    }
    return { title: '저장하지 않고 나갈까요?', description: '고친 금액은 사라져요', confirmLabel: '나가기', onConfirm: leave };
  };

  const editing = categorySheet.value?.category ?? null;
  return (
    <main className="screen screen-plan">
      <TopNavigation title={`${monthName(month)} 돈 나누기`} titleAs="h1" leading={<IconButton icon={<ChevronLeft />} aria-label="뒤로" onClick={onBack} />} />
      <div className="screen-body plan">
        <div className="plan-total">
          <span>총 수입</span>
          <strong>{formatWon(income)}</strong>
        </div>

        <div className="plan-incomes">
          {plan.incomes.map((i) => (
            <button type="button" key={i.id} onClick={() => incomeSheet.show({ income: i })}>
              <span>{i.name}</span>
              <strong>{formatWon(i.amount)}</strong>
            </button>
          ))}
          <button type="button" className="plan-add" onClick={() => incomeSheet.show({ income: null })}>
            <Plus aria-hidden="true" />
            수입 추가
          </button>
        </div>

        <div className="cards">
          {rows.map((c) => {
            const isFund = c.kind === 'fund';
            const text = subtitle(c);
            return (
              <button type="button" key={c.id} className="closed-card plan-card" data-two={text ? true : undefined} data-tone={overIncome > 0 && c.id === lastEdited ? 'over' : undefined} onClick={() => (isFund ? fundSheet.show(true) : categorySheet.show({ category: c }))}>
                <SpendIcon name={c.icon} />
                <span className="closed-card__words">
                  <span className="closed-card__name">{c.name}</span>
                  {text && (
                    <span className="closed-card__text" data-danger={(isFund && fund.toFill > 0) || undefined}>
                      {text}
                    </span>
                  )}
                </span>
                <span className="closed-card__amount">{formatWon(isFund ? fund.balance : (plan.allocations[c.id]?.amount ?? 0))}</span>
              </button>
            );
          })}
          <button type="button" className="plan-add plan-add--card" onClick={() => categorySheet.show({ category: null })}>
            <Plus aria-hidden="true" />
            카테고리 추가
          </button>
        </div>

        {overIncome > 0 ? (
          <div className="plan-living" data-over role="status">
            <span>수입보다</span>
            <strong>{formatWon(overIncome)} 많아요</strong>
            <span>금액을 고쳐 주세요</span>
          </div>
        ) : (
          <button type="button" className="plan-living" onClick={() => livingSheet.show(true)}>
            <span>나머지는 생활비</span>
            <strong>{formatWon(living.given)}</strong>
            {plan.livingCarry > 0 && <span>지난달 남은 돈 {formatWon(plan.livingCarry)}을 더했어요</span>}
            <ChevronRight aria-hidden="true" />
          </button>
        )}
      </div>
      <footer className="screen-foot">
        <Button size="lg" fullWidth loading={saving} disabled={overIncome > 0 || income + plan.livingCarry === 0} onClick={save}>
          저장하기
        </Button>
      </footer>

      {incomeSheet.value && (
        <IncomeSheet
          key={`i${incomeSheet.key}`}
          open={incomeSheet.open}
          income={incomeSheet.value.income}
          onClose={incomeSheet.close}
          onSave={saveIncome}
          onRemove={() => {
            incomeSheet.close();
            ask.show({ type: 'income', income: incomeSheet.value!.income! });
          }}
        />
      )}
      {categorySheet.value && (
        <CategorySheet
          key={`c${categorySheet.key}`}
          open={categorySheet.open}
          category={editing}
          share={(editing && plan.allocations[editing.id]) || { amount: 0, carry: 0 }}
          left={editing ? lastMonthLeft(draft, month, editing.id) : null}
          ending={editing?.until ? `${monthName(editing.until)}까지만 써요. ${monthName(shiftMonth(editing.until, 1))}부터는 보이지 않아요` : undefined}
          nameError={nameError(editing?.id)}
          onClose={categorySheet.close}
          onSave={saveCategory}
          onRemove={() => {
            categorySheet.close();
            ask.show({ type: 'category', category: editing! });
          }}
          onKeep={() => {
            setDraft((d) => keepCategory(d, editing!.id));
            categorySheet.close();
            notify(`${eulReul(editing!.name)} 계속 써요`);
          }}
        />
      )}
      {livingSheet.value && (
        <LivingSheet
          key={`l${livingSheet.key}`}
          open={livingSheet.open}
          carry={plan.livingCarry}
          left={lastMonthLeft(draft, month, 'living')}
          onClose={livingSheet.close}
          onSave={(livingCarry) => {
            setPlan((p) => ({ ...p, livingCarry }));
            livingSheet.close();
            notify(livingCarry ? '지난달 남은 생활비를 더했어요' : '지난달 남은 생활비를 뺐어요');
          }}
        />
      )}
      {fundSheet.value && (
        <FundSheet
          key={`f${fundSheet.key}`}
          open={fundSheet.open}
          balance={fund.balance}
          max={pullable(draft, month)}
          toFill={fund.toFill}
          short={[living, ...summary.categories].reduce((n, b) => n + b.short, 0)}
          onClose={fundSheet.close}
          onSave={saveFund}
        />
      )}
      {ask.value && <Dialog key={`a${ask.key}`} className="ask" tone="danger" open={ask.open} onOpenChange={(o) => !o && ask.close()} cancelLabel="닫기" {...askProps()} />}
    </main>
  );
}
