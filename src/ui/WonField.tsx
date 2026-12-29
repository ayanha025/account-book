import { useLayoutEffect, useRef } from 'react';
import { TextField, type TextFieldProps } from 'white-ds';
import { formatWon, parseWon } from '../domain/money';

type Props = Omit<TextFieldProps, 'value' | 'onChange' | 'type' | 'inputMode' | 'ref'> & { value: number; onValue?: (amount: number) => void };

const digitsIn = (text: string) => text.replace(/\D/g, '').length;

/** 금액 칸. 적는 동안에도 '5,900원' 으로 보이고, 지우면 마지막 숫자가 지워진다. 0원이면 빈칸이라 플레이스홀더가 보인다 */
export function WonField({ value, onValue, placeholder = '0원', ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const after = useRef<number | null>(null); // 커서 오른쪽에 있던 숫자의 개수
  const text = value > 0 ? formatWon(value) : '';

  useLayoutEffect(() => {
    const input = ref.current;
    if (after.current === null || !input || document.activeElement !== input) return;
    let at = text.length - (text ? 1 : 0); // '원' 앞
    for (let left = after.current; left > 0 && at > 0; at--) if (/\d/.test(text[at - 1]!)) left--;
    input.setSelectionRange(at, at);
    after.current = null;
  });

  return (
    <TextField
      {...rest}
      ref={ref}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        const typed = e.target.value;
        const caret = e.target.selectionStart ?? typed.length;
        after.current = digitsIn(typed.slice(caret));
        const amount = parseWon(typed);
        // 맨 뒤에서 지우면 '원' 만 지워지므로 마지막 숫자를 대신 지운다
        const onlyWonGone = typed.length < text.length && amount === value && !typed.endsWith('원');
        onValue?.(onlyWonGone ? Math.floor(amount / 10) : amount);
      }}
    />
  );
}
