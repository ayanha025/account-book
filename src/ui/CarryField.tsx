import { Button } from 'white-ds';
import { WonField } from './WonField';

/** 지난달 남은 돈 + 불러오기. left 가 null 이면 지난달 기록이 없어 불러올 수 없다 */
export const CarryField = ({ value, onValue, left, hint }: { value: number; onValue: (n: number) => void; left: number | null; hint?: string }) => (
  <div className="carry-field">
    <WonField label="지난달 남은 돈" value={value} onValue={onValue} helperText={left === null ? hint : undefined} />
    <Button size="lg" variant="tertiary" disabled={left === null} onClick={() => left !== null && onValue(left)}>
      불러오기
    </Button>
  </div>
);
