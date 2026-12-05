import { webcrypto } from 'node:crypto';

// Node 18 has no global crypto in every environment; browsers always do.
if (!globalThis.crypto?.getRandomValues) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
}
