import { describe, expect, it } from 'vitest';
import { daysInMonth, monthOf, shiftMonth, todayString } from './dates';

describe('날짜', () => {
  it('해를 넘겨 앞뒤 달을 구한다', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
  it('달의 날 수를 센다(윤년 포함)', () => {
    expect(daysInMonth('2026-11')).toBe(30);
    expect(daysInMonth('2028-02')).toBe(29);
  });
  it('날에서 달을 뽑고, 오늘은 휴대폰 시각으로 읽는다', () => {
    expect(monthOf('2026-11-18')).toBe('2026-11');
    expect(todayString(new Date(2026, 10, 1, 0, 5))).toBe('2026-11-01');
  });
});
