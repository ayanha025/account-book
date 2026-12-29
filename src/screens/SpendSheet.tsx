import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { BottomSheet, Button, Chip, TextField, type BottomSheetProps } from 'white-ds';
import { daysInMonth, monthOf } from '../domain/dates';
import { addExpense, findTarget, recentMemos, spendTargets } from '../domain/expense';
import { formatWon } from '../domain/money';
import type { Day, Month } from '../domain/types';
import { iconFor } from '../icons/icons';
import { useBook } from '../state/BookProvider';
import { newId } from '../store/id';
import { DayPicker } from '../ui/DayPicker';
import { IconGrid, IconPickButton } from '../ui/IconPicker';
import { Keypad } from '../ui/Keypad';
import { notify, notifySaveFailed } from '../ui/notify';
import { dayName, monthName } from '../ui/text';
import './spend.css';

type Props = {
  open: boolean;
  /** 홈에서 보고 있는 달 */
  month: Month;
  /** 펼쳐 둔 카테고리 이름. 그 카테고리를 골라 둔 채 시작한다 */
  start: string | null;
  /** 메모까지 정해 두고 시작할 때(월세 내역에서) */
  startMemo?: string;
  onClose: () => void;
};
type Picked = { name: string; icon: string };

/** 쓴 돈 적기. 이름 · 메모 · 날짜는 같은 창 안에서 바뀌고, 닫기를 누르면 앞 화면으로 돌아온다 */
export function SpendSheet({ open, month, start, startMemo, onClose }: Props) {
  const { book, today, apply } = useBook();
  const [step, setStep] = useState<'main' | 'item' | 'memo' | 'day'>('main');
  const [date, setDate] = useState<Day>(() => (month === monthOf(today) ? today : `${month}-${daysInMonth(month)}`));
  const spendMonth = monthOf(date);
  const [target, setTarget] = useState<Picked | null>(() => (start === null ? null : findTarget(book, month, start)));
  /** 맨 앞에 둘 항목 · 메모(펼쳐 둔 카테고리나 방금 적은 이름) */
  const [lead, setLead] = useState<Picked | null>(target);
  const [memo, setMemo] = useState<string | null>(startMemo ?? null);
  const [leadMemo, setLeadMemo] = useState<string | null>(startMemo ?? null);
  const [amount, setAmount] = useState(0);
  /** 직접 적는 중인 이름과 직접 고른 아이콘 */
  const [text, setText] = useState('');
  const [pickedIcon, setPickedIcon] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState<'close' | 'more' | null>(null);

  const targets: Picked[] = spendTargets(book, spendMonth);
  const shown = lead ? [lead, ...targets.filter((t) => t.name !== lead.name)] : targets;
  const memos = recentMemos(book, spendMonth, target?.name ?? null);
  const shownMemos = leadMemo ? [leadMemo, ...memos.filter((m) => m !== leadMemo)] : memos;
  const ready = target !== null && memo !== null && amount > 0;

  const clearMemo = () => {
    setMemo(null);
    setLeadMemo(null);
  };

  const pickTarget = (next: Picked) => {
    // 다른 항목으로 바꾸면 그 항목에 적은 적 없는 메모는 푼다. 항목보다 메모를 먼저 골랐으면 그대로 둔다
    if (target && target.name !== next.name && memo && !recentMemos(book, spendMonth, next.name).includes(memo)) clearMemo();
    else if (memo) setLeadMemo((l) => l ?? (recentMemos(book, spendMonth, next.name).includes(memo) ? null : memo));
    setTarget(next);
  };

  const pickDay = (day: Day) => {
    const next = monthOf(day);
    // 그달에 쓰지 않는 카테고리는 고른 것을 푼다
    const isCategory = (p: Picked | null) => p !== null && findTarget(book, spendMonth, p.name)?.type === 'category';
    if (isCategory(target) && !findTarget(book, next, target!.name)) setTarget(null);
    if (isCategory(lead) && !findTarget(book, next, lead!.name)) setLead(null);
    setDate(day);
    setStep('main');
  };

  const save = async (then: 'close' | 'more') => {
    if (!target || !memo || saving) return;
    setSaving(then);
    try {
      await apply((b) => addExpense(b, { ...target, memo, amount, date }, { id: newId(), itemId: newId(), createdAt: new Date().toISOString() }));
    } catch {
      notifySaveFailed();
      return;
    } finally {
      setSaving(null);
    }
    // 보고 있는 달이 아니면 어느 달에 적었는지도 알린다
    notify(`${spendMonth === month ? '' : `${monthName(spendMonth)}에 `}${target.name} ${formatWon(amount)}을 적었어요`);
    if (then === 'close') return onClose();
    setTarget(null);
    setLead(null);
    clearMemo();
    setAmount(0);
  };

  const back = () => setStep('main');
  const openName = (next: 'item' | 'memo') => {
    setText('');
    setPickedIcon(null);
    setPicking(false);
    setStep(next);
  };

  const view = (): BottomSheetProps => {
    if (step === 'day')
      return {
        title: '언제 썼나요?',
        children: <DayPicker value={date} today={today} first={[...book.plans.map((p) => p.month), month].sort()[0]!} onPick={pickDay} />,
      };

    if (step !== 'main') {
      const isItem = step === 'item';
      const name = text.trim();
      const found = isItem ? findTarget(book, spendMonth, name) : null;
      // 이미 있는 이름이면 그 항목의 아이콘을 보여 주기만 한다
      const icon = found?.icon ?? pickedIcon ?? (name ? iconFor(name) : null);
      const error = isItem && name === '비상금' ? '비상금은 홈의 비상금에서 빼 주세요' : undefined;
      const grid = isItem && picking && !found;
      const done = () => {
        if (!name || error) return;
        if (isItem) {
          const next = { name, icon: icon ?? '기타' };
          setLead(next);
          pickTarget(next);
        } else {
          setMemo(name);
          setLeadMemo(name);
        }
        back();
      };
      return {
        title: '무엇에 썼나요?',
        className: grid ? 'sheet-picking' : undefined,
        footer: (
          <>
            <Button size="lg" fullWidth disabled={!name || !!error} onClick={done}>
              확인
            </Button>
            {grid && <IconGrid name={name} value={icon} onPick={setPickedIcon} />}
          </>
        ),
        children: (
          <form
            className="name-row"
            onSubmit={(e) => {
              e.preventDefault();
              done();
            }}
          >
            <TextField
              key={step}
              // 직접 적기를 눌러 들어왔으니 바로 적을 수 있게 글자판을 연다
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              label={isItem ? '항목 이름' : '메모'}
              placeholder={isItem ? '예: 카페' : '예: 라떼'}
              maxLength={20}
              autoComplete="off"
              enterKeyHint="done"
              value={text}
              errorText={error}
              onFocus={() => setPicking(false)}
              onChange={(e) => setText(e.target.value)}
            />
            {isItem && <IconPickButton icon={icon} open={grid} fixed={!!found} onClick={() => setPicking((p) => !p)} />}
          </form>
        ),
      };
    }

    return {
      title: '쓴 돈 적기',
      footer: (
        <>
          <Button size="lg" variant="tertiary" loading={saving === 'more'} disabled={!ready || saving === 'close'} onClick={() => save('more')}>
            저장하고 더 적기
          </Button>
          <Button size="lg" loading={saving === 'close'} disabled={!ready || saving === 'more'} onClick={() => save('close')}>
            저장하기
          </Button>
        </>
      ),
      children: (
        <div className="spend">
          <Choices label="항목" onWrite={() => openName('item')}>
            {shown.map((t) => (
              <Chip key={t.name} size="sm" selected={t.name === target?.name} onSelectedChange={() => pickTarget(t)}>
                {t.name}
              </Chip>
            ))}
          </Choices>
          <Choices label="메모" accent onWrite={() => openName('memo')}>
            {shownMemos.map((m) => (
              <Chip key={m} size="sm" selected={m === memo} onSelectedChange={() => setMemo(m)}>
                {m}
              </Chip>
            ))}
          </Choices>
          <div className="spend__amount">
            <output data-empty={amount === 0 || undefined}>{formatWon(amount)}</output>
            <button type="button" className="spend__day" onClick={() => setStep('day')}>
              {date === today ? '오늘' : dayName(date)}
              <ChevronDown aria-hidden="true" />
            </button>
          </div>
          <Keypad value={amount} onValue={setAmount} />
        </div>
      ),
    };
  };

  return <BottomSheet open={open} onOpenChange={(o) => !o && (step === 'main' ? onClose() : back())} {...view()} />;
}

const Choices = ({ label, accent, onWrite, children }: { label: string; accent?: boolean; onWrite: () => void; children: ReactNode }) => (
  <div className="spend__choices" data-accent={accent || undefined}>
    <span aria-hidden="true">{label}</span>
    <div role="group" aria-label={label}>
      {children}
      <Chip size="sm" selected={false} onSelectedChange={onWrite}>
        직접 적기
      </Chip>
    </div>
  </div>
);
