import { expect, it } from 'vitest';
import { eulReul } from './josa';

it('받침에 따라 을 · 를을 붙인다', () => {
  expect(eulReul('기차비')).toBe('기차비를');
  expect(eulReul('용돈')).toBe('용돈을');
  expect(eulReul('PT')).toBe('PT를');
});
