import { useEffect } from 'react';

/** 아이폰은 글자판이 화면 아래에 붙은 창을 덮는다. 가려진 높이를 --book-keyboard 에 적어 창을 그만큼 올린다 */
export function useKeyboardInset() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const root = document.documentElement;
    const update = () => {
      // 손가락으로 확대한 것은 글자판이 아니다
      const hidden = view.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - view.height - view.offsetTop);
      root.style.setProperty('--book-keyboard', `${Math.round(hidden)}px`);
      root.toggleAttribute('data-keyboard', hidden > 80);
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, []);
}
