import { parseWon } from '../domain/money';
import './keypad.css';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '지우기'];

/** 숫자판. 금액 뒤에 숫자를 붙이고, 지우기는 마지막 숫자를 지운다 */
export const Keypad = ({ value, onValue }: { value: number; onValue: (amount: number) => void }) => (
  <div className="keypad" role="group" aria-label="금액">
    {KEYS.map((key) => (
      <button key={key} type="button" data-word={key === '지우기' || undefined} onClick={() => onValue(key === '지우기' ? Math.floor(value / 10) : append(value, key))}>
        {key}
      </button>
    ))}
  </div>
);

/** 너무 길어지면(12자리) 더 붙지 않는다 */
const append = (value: number, key: string) => {
  const text = `${value}${key}`;
  return text.length > 12 ? value : parseWon(text);
};
