import { useCallback, useState } from 'react';

/** 창에 보여 줄 것과 열림을 따로 들고 있어, 닫히는 움직임이 끝날 때까지 내용이 남는다. key 가 바뀌어 열 때마다 새로 시작한다 */
export function useSheet<T>() {
  const [state, setState] = useState<{ value: T | null; open: boolean; key: number }>({ value: null, open: false, key: 0 });
  const show = useCallback((value: T) => setState((s) => ({ value, open: true, key: s.key + 1 })), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  return { ...state, show, close };
}
