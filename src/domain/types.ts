/** 달 'YYYY-MM' */
export type Month = string;
/** 날 'YYYY-MM-DD' */
export type Day = string;

/** fund = 비상금, saving = 저금(문구가 '보냈어요' 로 바뀐다) */
export type CategoryKind = 'normal' | 'fund' | 'saving';

export type Category = {
  id: string;
  name: string;
  icon: string;
  kind: CategoryKind;
  order: number;
  /** 처음 보이는 달 */
  from: Month;
  /** 마지막으로 보이는 달. 없으면 계속 보인다 */
  until?: Month;
};

/** 생활비 안의 항목(식비 · 카페) */
export type Item = {
  id: string;
  name: string;
  icon: string;
  order: number;
  /** 지운 항목. 기록은 남고 고르는 목록에서만 사라진다 */
  hidden?: boolean;
};

export type Expense = {
  id: string;
  date: Day;
  /** 생활비 항목에 쓴 돈인지, 카테고리에서 쓴 돈인지 */
  target: { type: 'item' | 'category'; id: string };
  memo: string;
  amount: number;
  /** 적은 시각(ISO). 같은 날 안의 순서와 블록이 쌓이는 순서에 쓴다 */
  createdAt: string;
};

export type Income = { id: string; name: string; amount: number };

/** 한 달 돈 나누기 */
export type Plan = {
  month: Month;
  incomes: Income[];
  /** 카테고리마다 넣을 돈과 지난달 남은 돈. 비상금은 여기 없고 FundMove 로 센다 */
  allocations: Record<string, { amount: number; carry: number }>;
  /** 생활비에 더한 지난달 남은 돈 */
  livingCarry: number;
};

/** 비상금에 넣거나 뺀 기록. 비상금은 달이 바뀌어도 이어진다 */
export type FundMove =
  | { id: string; month: Month; type: 'put'; amount: number; /** 돈 나누기에서 넣으면 그달 생활비에서 뺀다 */ fromLiving: boolean; createdAt: string }
  | { id: string; month: Month; type: 'pull'; amount: number; /** 어디에 더했는지. 합은 amount 와 같다 */ toLiving: number; toCategories: Record<string, number>; createdAt: string };

/** 가계부 전체 자료. 백업도 이 모양 그대로 쓴다 */
export type Book = {
  version: 1;
  categories: Category[];
  items: Item[];
  expenses: Expense[];
  plans: Plan[];
  fundMoves: FundMove[];
};

export const emptyBook = (): Book => ({ version: 1, categories: [], items: [], expenses: [], plans: [], fundMoves: [] });
