import { useState } from 'react';
import { BottomSheet, Button, TextField } from 'white-ds';
import type { Day, Expense, Month } from '../domain/types';
import { DayPicker } from '../ui/DayPicker';
import { SpendIcon } from '../ui/SpendIcon';
import { dayName } from '../ui/text';
import { WonField } from '../ui/WonField';

type Props = {
  open: boolean;
  expense: Expense;
  /** 고칠 수 없는 항목(또는 카테고리)의 이름과 아이콘 */
  name: string;
  icon: string;
  /** 고를 수 있는 첫 달과 마지막 날 */
  first: Month;
  last: Day;
  onClose: () => void;
  onSave: (input: { memo: string; amount: number; date: Day }) => Promise<void>;
  onRemove: () => void;
};

/** 적은 내용 고치기. 날짜를 누르면 같은 창에서 달력으로 바뀐다 */
export function RecordSheet({ open, expense, name, icon, first, last, onClose, onSave, onRemove }: Props) {
  const [memo, setMemo] = useState(expense.memo);
  const [amount, setAmount] = useState(expense.amount);
  const [date, setDate] = useState(expense.date);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const changed = memo.trim() !== expense.memo || amount !== expense.amount || date !== expense.date;

  if (picking)
    return (
      <BottomSheet open={open} onOpenChange={(o) => !o && setPicking(false)} title="언제 썼나요?">
        <DayPicker
          value={date}
          today={last}
          first={first}
          onPick={(day) => {
            setDate(day);
            setPicking(false);
          }}
        />
      </BottomSheet>
    );

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="적은 내용 고치기"
      footer={
        <>
          <Button size="lg" variant="tertiary" disabled={saving} onClick={onRemove}>
            지우기
          </Button>
          <Button
            size="lg"
            loading={saving}
            disabled={!memo.trim() || amount <= 0}
            onClick={async () => {
              if (!changed) return onClose(); // 바뀐 게 없으면 고쳤다고 알리지 않고 닫기만 한다
              setSaving(true);
              await onSave({ memo, amount, date });
              setSaving(false);
            }}
          >
            저장하기
          </Button>
        </>
      }
    >
      <div className="fields">
        <div className="fixed-item">
          <SpendIcon name={icon} size="lg" />
          {name}
        </div>
        <TextField label="메모" placeholder="예: 라떼" maxLength={20} autoComplete="off" value={memo} onChange={(e) => setMemo(e.target.value)} />
        <WonField label="금액" value={amount} onValue={setAmount} />
        <div className="pick-field">
          <span aria-hidden="true">날짜</span>
          <button type="button" aria-label={`날짜 ${dayName(date)}`} onClick={() => setPicking(true)}>
            {dayName(date)}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
