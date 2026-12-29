import { Pencil, Trash2 } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import { formatWon } from '../domain/money';
import type { Expense } from '../domain/types';
import { SpendIcon } from './SpendIcon';
import { dayName } from './text';

const OPEN = 124; // 버튼 48 둘 + 사이 8 + 금액과의 간격 20

type Props = {
  expense: Expense;
  icon: string;
  /** 옆으로 밀려 버튼이 보이는지. 한 번에 한 줄만 연다 */
  open: boolean;
  onOpen: (open: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
};

/** 적은 기록 한 줄. 누르면 고치기, 왼쪽으로 밀면 고치기 · 지우기 버튼이 나온다(누르기로도 같은 일을 할 수 있다) */
export function RecordRow({ expense, icon, open, onOpen, onEdit, onRemove }: Props) {
  const from = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const dragged = useRef(false);
  const [shift, setShift] = useState<number | null>(null);

  const move = (e: PointerEvent) => {
    const start = from.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (!start.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
      start.dragging = true;
      dragged.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    setShift(Math.min(OPEN, Math.max(0, (open ? OPEN : 0) - dx)));
  };
  const end = () => {
    if (from.current?.dragging && shift !== null) onOpen(shift > OPEN / 2);
    from.current = null;
    setShift(null);
  };

  return (
    <li
      className="record"
      data-dragging={shift !== null || undefined}
      onPointerDown={(e) => {
        dragged.current = false;
        from.current = { x: e.clientX, y: e.clientY, dragging: false };
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      // 밀고 난 뒤의 손 떼기는 누르기가 아니다
      onClickCapture={(e) => dragged.current && (e.stopPropagation(), (dragged.current = false))}
    >
      <button type="button" className="record__main" onClick={() => (open ? onOpen(false) : onEdit())}>
        <SpendIcon name={icon} size="lg" />
        <span className="record__words">
          <span className="record__name">{expense.memo}</span>
          <span className="record__day">{dayName(expense.date)}</span>
        </span>
        <span className="record__amount">{formatWon(expense.amount)}</span>
      </button>
      <span className="record__actions" inert={!open} style={{ width: shift ?? (open ? OPEN : 0) }}>
        <button type="button" aria-label={`${expense.memo} 고치기`} onClick={onEdit}>
          <Pencil aria-hidden="true" />
        </button>
        <button type="button" data-danger aria-label={`${expense.memo} 지우기`} onClick={onRemove}>
          <Trash2 aria-hidden="true" />
        </button>
      </span>
    </li>
  );
}
