import { describe, expect, it } from 'vitest';
import { formatWon, parseWon } from './money';

describe('금액', () => {
  it('쉼표와 원을 붙인다', () => {
    expect(formatWon(0)).toBe('0원');
    expect(formatWon(2_550_000)).toBe('2,550,000원');
  });
  it('숫자만 읽는다. 비어 있으면 0원', () => {
    expect(parseWon('5,900원')).toBe(5900);
    expect(parseWon('')).toBe(0);
    expect(parseWon('원')).toBe(0);
  });
  it('안전하게 셀 수 없는 큰 수는 999,999,999,999원에서 멈춘다', () => {
    expect(parseWon('9'.repeat(30))).toBe(999_999_999_999);
  });
});
