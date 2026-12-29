import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// 컴퓨터가 바쁘면 화면이 1초(기본값) 안에 다 그려지지 않는다
configure({ asyncUtilTimeout: 5000 });

// vitest 전역(globals)을 쓰지 않으므로 Testing Library 자동 정리가 동작하지 않는다. 테스트마다 직접 정리한다.
afterEach(() => {
  cleanup();
});

// jsdom 에는 ResizeObserver 가 없다. Radix 의 Checkbox·Switch·Radio 가 크기 측정에 쓴다.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// jsdom 에는 포인터 캡처가 없다. Radix Toast 가 밀어서 닫기(swipe)를 끝낼 때 부른다.
if (typeof Element !== 'undefined') {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
}

// jsdom 의 window.scrollTo 는 '아직 없음' 오류만 찍는다
if (typeof window !== 'undefined') window.scrollTo = () => {};

// jsdom 의 파일에는 text() 가 없다
if (typeof FileReader !== 'undefined')
  Blob.prototype.text ??= function (this: Blob) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error ?? new Error('파일을 읽지 못했어요'));
      reader.readAsText(this);
    });
  };
