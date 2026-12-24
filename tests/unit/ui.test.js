// How the interface is put together; what it looks like is for the browser tests.
import { expect, test } from 'vitest';
import { combine } from '../../src/ui/page.js';

test('groups of methods become one object, and what is worked out on asking stays so', () => {
  let open = 0;
  const windows = {
    get busy() {
      return open > 0;
    },
  };
  const ui = combine(windows, { title: () => 'title' });
  expect(ui.busy).toBe(false);
  open = 1;
  expect(ui.busy).toBe(true);
  expect(ui.title()).toBe('title');
});

test('two screens with one name are refused', () => {
  expect(() => combine({ pause() {} }, { pause() {} })).toThrow('pause');
});
