import { afterEach, expect, it, vi } from 'vitest';
import { saveFile } from './saveFile';

afterEach(() => vi.unstubAllGlobals());
const withShare = (share: () => Promise<void>) => vi.stubGlobal('navigator', { canShare: () => true, share });

it('공유 창에서 저장하면 saved, 닫으면 cancelled', async () => {
  withShare(() => Promise.resolve());
  expect(await saveFile('a.json', '{}')).toBe('saved');
  withShare(() => Promise.reject(new DOMException('', 'AbortError')));
  expect(await saveFile('a.json', '{}')).toBe('cancelled');
});
it('공유하지 못하면 오류를 던진다', async () => {
  withShare(() => Promise.reject(new Error('x')));
  await expect(saveFile('a.json', '{}')).rejects.toThrow();
});
