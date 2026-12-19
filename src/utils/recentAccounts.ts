import type { UserRole } from '@/types/auth';

const RECENT_ACCOUNTS_KEY = 'repoig_recent_accounts_v1';
const MAX_RECENT_ACCOUNTS = 5;

export interface RecentAccount {
  email: string;
  fullName: string;
  role: UserRole;
  lastLoginAt: string;
}

/**
 * Loads non-sensitive recently logged-in account metadata from localStorage.
 * Passwords are never stored.
 */
export function loadRecentAccounts(): RecentAccount[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(RECENT_ACCOUNTS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is RecentAccount =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as RecentAccount).email === 'string' &&
          (item as RecentAccount).email.trim().length > 0
      )
      .slice(0, MAX_RECENT_ACCOUNTS);
  } catch {
    return [];
  }
}

/**
 * Inserts or promotes a recently logged-in account (max 5 unique emails).
 */
export function saveRecentAccount(account: {
  email: string;
  fullName: string;
  role: UserRole;
}): RecentAccount[] {
  const email = account.email.trim().toLowerCase();
  if (!email) {
    return loadRecentAccounts();
  }
  const entry: RecentAccount = {
    email,
    fullName: account.fullName.trim(),
    role: account.role,
    lastLoginAt: new Date().toISOString(),
  };
  const next = [
    entry,
    ...loadRecentAccounts().filter((item) => item.email.toLowerCase() !== email),
  ].slice(0, MAX_RECENT_ACCOUNTS);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore localStorage quota/privacy errors.
    }
  }
  return next;
}

/**
 * Removes an account from the local recommended accounts list.
 */
export function removeRecentAccount(email: string): RecentAccount[] {
  const target = email.trim().toLowerCase();
  const next = loadRecentAccounts().filter((item) => item.email.toLowerCase() !== target);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore localStorage errors.
    }
  }
  return next;
}
