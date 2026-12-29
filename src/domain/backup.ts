import { daysInMonth } from './dates';
import type { Book, Day } from './types';

const APP = 'account-book';

export const backupFileName = (day: Day) => `가계부-백업-${day}.json`;
export const makeBackup = (book: Book, day: Day) => JSON.stringify({ app: APP, day, book });

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown) => typeof v === 'string' && v !== '';
const won = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
const order = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const month = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
const day = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && month(v.slice(0, 7)) && Number(v.slice(8)) >= 1 && Number(v.slice(8)) <= daysInMonth(v.slice(0, 7));
const every = (v: unknown, ok: (value: unknown) => boolean) => isRow(v) && Object.values(v).every(ok);

const rows = (v: unknown, key: string, ok: (row: Row) => boolean): v is Row[] => Array.isArray(v) && v.every((r) => isRow(r) && text(r[key]) && ok(r)) && new Set(v.map((r: Row) => r[key])).size === v.length;

function isBook(b: unknown): b is Book {
  if (!isRow(b) || b.version !== 1) return false;
  const { categories, items, expenses, plans, fundMoves } = b;
  if (!rows(categories, 'id', (c) => text(c.name) && text(c.icon) && ['normal', 'fund', 'saving'].includes(c.kind as string) && order(c.order) && month(c.from) && (c.until === undefined || month(c.until)))) return false;
  if (!rows(items, 'id', (i) => text(i.name) && text(i.icon) && order(i.order) && (i.hidden === undefined || typeof i.hidden === 'boolean'))) return false;
  const known = { item: new Set(items.map((i) => i.id)), category: new Set(categories.map((c) => c.id)) };
  return (
    rows(expenses, 'id', (e) => {
      const t = e.target;
      return day(e.date) && text(e.memo) && won(e.amount) && text(e.createdAt) && isRow(t) && (t.type === 'item' || t.type === 'category') && known[t.type].has(t.id);
    }) &&
    rows(plans, 'month', (p) => month(p.month) && rows(p.incomes, 'id', (i) => text(i.name) && won(i.amount)) && every(p.allocations, (a) => isRow(a) && won(a.amount) && won(a.carry)) && won(p.livingCarry)) &&
    rows(fundMoves, 'id', (m) => month(m.month) && won(m.amount) && text(m.createdAt) && (m.type === 'put' ? typeof m.fromLiving === 'boolean' : m.type === 'pull' && won(m.toLiving) && every(m.toCategories, won)))
  );
}

/** 백업 파일의 내용. 다른 파일이거나 내용이 깨졌으면 null — 반쯤 읽어 기록을 망가뜨리지 않는다 */
export function readBackup(content: string): { day: Day; book: Book } | null {
  try {
    const file: unknown = JSON.parse(content);
    return isRow(file) && file.app === APP && day(file.day) && isBook(file.book) ? { day: file.day, book: file.book } : null;
  } catch {
    return null;
  }
}
