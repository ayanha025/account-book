import { useEffect, useRef, useState } from 'react';
import { Calendar } from 'white-ds';
import { monthOf } from '../domain/dates';
import type { Day, Month } from '../domain/types';
import './day-picker.css';

type Props = {
  value: Day;
  today: Day;
  /** 돈을 처음 나눈 달. 그 앞은 볼 수 없다 */
  first: Month;
  onPick: (day: Day) => void;
};

/** 날짜를 누르면 고른 표시를 잠깐 보여 준 뒤 알린다 */
export function DayPicker({ value, today, first, onPick }: Props) {
  const [month, setMonth] = useState(monthOf(value));
  const [picked, setPicked] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="day-picker" data-first={month <= first || undefined} data-last={month >= monthOf(today) || undefined}>
      <Calendar
        month={month}
        onMonthChange={(m) => m >= first && m <= monthOf(today) && setMonth(m)}
        value={picked}
        today={today}
        max={today}
        onValueChange={(day) => {
          setPicked(day);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onPick(day), 180);
        }}
      />
    </div>
  );
}
