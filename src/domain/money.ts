const MAX = 999_999_999_999;

export const formatWon = (amount: number) => `${amount.toLocaleString('ko-KR')}원`;

/** 적은 글자에서 숫자만 읽는다 */
export const parseWon = (text: string) => Math.min(Number(text.replace(/\D/g, '')), MAX);
