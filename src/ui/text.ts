import { formatWon } from '../domain/money';
import type { Block, Note } from '../domain/summary';
import type { Day, Month } from '../domain/types';

/** '2026-11' → '11월' */
export const monthName = (month: Month) => `${Number(month.slice(5))}월`;
/** '2026-11-17' → '11월 17일' */
export const dayName = (day: Day) => `${monthName(day.slice(0, 7))} ${Number(day.slice(8))}일`;
export const fullMonthName = (month: Month) => `${Number(month.slice(0, 4))}년 ${monthName(month)}`;

export function noteText(note: Note): string {
  switch (note.type) {
    case 'perDay':
      return `${note.days}일 동안 하루 ${formatWon(note.amount)}씩`;
    case 'spentPerDay':
      return `하루 ${formatWon(note.amount)}씩 썼어요`;
    case 'pull':
      return '비상금에서 금액을 빼 주세요';
    case 'added':
      return `비상금에서 ${formatWon(note.amount)}을 더했어요`;
    case 'refill':
      return '비상금을 다 썼어요. 비상금에 돈을 더 넣어 주세요';
  }
}

/** 접힌 카드의 둘째 줄. 저금은 '보냈어요' 로 쓴다 */
export function spentText({ spent, left }: Pick<Block, 'spent' | 'left'>, saving: boolean): string {
  if (!saving) return spent ? `쓴 돈 ${formatWon(spent)}` : '아직 안 썼어요';
  if (!spent) return '아직 안 보냈어요';
  return `${formatWon(spent)}${left ? '' : ' 모두'} 보냈어요`;
}
