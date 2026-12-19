import { beforeEach, describe, expect, it } from 'vitest';
import {
  loadRecentAccounts,
  removeRecentAccount,
  saveRecentAccount,
} from './recentAccounts';

describe('recentAccounts', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, val: string) => {
          store.set(key, val);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
      },
    });
  });

  it('saves unique accounts most-recent-first and caps at 5 entries', () => {
    for (let i = 1; i <= 6; i += 1) {
      saveRecentAccount({ email: `user${i}@big.go.id`, fullName: `User ${i}`, role: 'user' });
    }
    const list = loadRecentAccounts();
    expect(list).toHaveLength(5);
    expect(list[0].email).toBe('user6@big.go.id');

    saveRecentAccount({ email: 'USER2@big.go.id', fullName: 'User 2', role: 'admin' });
    const updated = loadRecentAccounts();
    expect(updated[0].email).toBe('user2@big.go.id');
    expect(updated[0].role).toBe('admin');
  });

  it('removes a selected account cleanly', () => {
    saveRecentAccount({ email: 'a@big.go.id', fullName: 'A', role: 'user' });
    saveRecentAccount({ email: 'b@big.go.id', fullName: 'B', role: 'super_admin' });
    const next = removeRecentAccount('a@big.go.id');
    expect(next).toHaveLength(1);
    expect(next[0].email).toBe('b@big.go.id');
  });
});
