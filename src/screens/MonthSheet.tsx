import { Check } from 'lucide-react';
import { BottomSheet } from 'white-ds';
import { formatWon } from '../domain/money';
import type { Month } from '../domain/types';
import { fullMonthName } from '../ui/text';

export const MonthSheet = ({ open, months, value, onClose, onPick }: { open: boolean; months: { month: Month; spent: number }[]; value: Month; onClose: () => void; onPick: (month: Month) => void }) => (
  <BottomSheet open={open} onOpenChange={(o) => !o && onClose()} title="어느 달을 볼까요?">
    <ul className="months">
      {months.map(({ month, spent }) => (
        <li key={month}>
          <button type="button" className="months__row" aria-current={month === value || undefined} onClick={() => onPick(month)}>
            <span className="months__name">{fullMonthName(month)}</span>
            <span className="months__spent">쓴 생활비 {formatWon(spent)}</span>
            {month === value && <Check aria-hidden="true" />}
          </button>
        </li>
      ))}
    </ul>
  </BottomSheet>
);
