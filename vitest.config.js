// Unit tests: rules and data, no browser. The tests in tests/*.mjs drive a real browser and are started by hand.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/unit/**/*.test.js'], environment: 'node' },
});
