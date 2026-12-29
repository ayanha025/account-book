import { describe, expect, it } from 'vitest';
import { backupFileName, makeBackup, readBackup } from './backup';
import { november, put, spend } from './sample';
import type { Book } from './types';

const book = () => november([spend('item', 'food', 8_500), spend('category', 'auto', 400_000, '2026-11-01', '월세')], { fundMoves: [put(200_000), { id: 'pull', month: '2026-11', type: 'pull', amount: 3, toLiving: 1, toCategories: { train: 2 }, createdAt: '2026-11-02T00:00:00.000Z' }] });
const withBook = (change: (b: Book) => unknown) => {
  const file = JSON.parse(makeBackup(book(), '2026-11-18')) as { book: Book };
  change(file.book);
  return JSON.stringify(file);
};

describe('백업 파일', () => {
  it('저장한 파일을 다시 읽으면 모든 기록과 백업한 날이 그대로다', () => {
    const b = book();
    expect(readBackup(makeBackup(b, '2026-11-18'))).toEqual({ day: '2026-11-18', book: b });
  });
  it('파일 이름에 날짜가 들어간다', () => {
    expect(backupFileName('2026-11-18')).toBe('가계부-백업-2026-11-18.json');
  });
  it('가계부 백업이 아니면 읽지 않는다', () => {
    for (const text of ['', '사진', 'null', '[]', '{}', '{"app":"habit","day":"2026-11-18","book":{}}', makeBackup(book(), '2026-13-40')]) expect(readBackup(text)).toBeNull();
  });
  it.each<[string, (b: Book) => unknown]>([
    ['목록이 빠졌을 때', (b) => delete (b as Partial<Book>).plans],
    ['금액이 숫자가 아닐 때', (b) => ((b.expenses[0] as { amount: unknown }).amount = '8500')],
    ['금액이 0보다 작을 때', (b) => (b.expenses[0]!.amount = -1)],
    ['없는 날짜일 때', (b) => (b.expenses[0]!.date = '2026-02-30')],
    ['없는 항목에 쓴 돈일 때', (b) => (b.expenses[0]!.target.id = 'nope')],
    ['카테고리 종류를 모를 때', (b) => ((b.categories[0] as { kind: string }).kind = 'x')],
    ['나눈 돈이 비었을 때', (b) => ((b.plans[0]!.allocations as Record<string, unknown>).auto = {})],
    ['비상금 기록이 잘못됐을 때', (b) => ((b.fundMoves[0] as { type: string }).type = 'x')],
    ['같은 id 가 둘일 때', (b) => b.expenses.push(b.expenses[0]!)],
    ['더 새로운 모양일 때', (b) => ((b as { version: number }).version = 2)],
  ])('%s 읽지 않는다', (_, change) => {
    expect(readBackup(withBook(change))).toBeNull();
  });
});
