import type { Day, Month } from './types';

const pad = (n: number) => String(n).padStart(2, '0');
const split = (month: Month) => month.split('-').map(Number) as [number, number];

export const monthOf = (day: Day): Month => day.slice(0, 7);
export const dayOf = (day: Day) => Number(day.slice(8));

export function shiftMonth(month: Month, by: number): Month {
  const [y, m] = split(month);
  const t = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}`;
}

export function daysInMonth(month: Month): number {
  const [y, m] = split(month);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 휴대폰 시각 기준의 오늘 */
export const todayString = (now: Date = new Date()): Day => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
