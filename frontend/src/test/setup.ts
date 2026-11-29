import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// vitest globals are disabled, so Testing Library's automatic cleanup
// must be registered explicitly to avoid DOM accumulating across tests.
afterEach(() => {
  cleanup();
});
