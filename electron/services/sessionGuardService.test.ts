import { describe, expect, it } from 'vitest';
import {
  getActiveSessionContext,
  isRoleEscalation,
  isTrustedIpcSender,
  requireAdminAccess,
  requireSuperAdminAccess,
  setActiveSessionContext,
} from './sessionGuardService';

describe('sessionGuardService', () => {
  it('blocks mutations when role is guest or user', () => {
    setActiveSessionContext({ role: 'guest', actorEmail: '', actorName: 'Guest' });
    expect(requireAdminAccess()?.success).toBe(false);
    expect(requireSuperAdminAccess()?.success).toBe(false);

    setActiveSessionContext({ role: 'user', actorEmail: 'user@big.go.id', actorName: 'User' });
    expect(requireAdminAccess()?.success).toBe(false);
    expect(requireSuperAdminAccess()?.success).toBe(false);
  });

  it('allows admin operations for admin but restricts super admin operations', () => {
    setActiveSessionContext({ role: 'admin', actorEmail: 'admin@big.go.id', actorName: 'Admin' });
    expect(getActiveSessionContext().role).toBe('admin');
    expect(requireAdminAccess()).toBeNull();
    expect(requireSuperAdminAccess()?.success).toBe(false);
  });

  it('allows all guarded operations for super_admin', () => {
    setActiveSessionContext({
      role: 'super_admin',
      actorEmail: 'super@big.go.id',
      actorName: 'Super Admin',
    });
    expect(getActiveSessionContext().role).toBe('super_admin');
    expect(requireAdminAccess()).toBeNull();
    expect(requireSuperAdminAccess()).toBeNull();
  });

  it('validates IPC sender matches main window mainFrame', () => {
    const fakeFrame = { id: 1 };
    const fakeWebContents = { mainFrame: fakeFrame };
    const fakeWindow = { webContents: fakeWebContents };
    expect(isTrustedIpcSender({ sender: fakeWebContents, senderFrame: fakeFrame }, fakeWindow)).toBe(true);
    expect(isTrustedIpcSender({ sender: fakeWebContents, senderFrame: { id: 2 } }, fakeWindow)).toBe(false);
    expect(isTrustedIpcSender({ sender: {}, senderFrame: fakeFrame }, fakeWindow)).toBe(false);
    expect(isTrustedIpcSender(null, fakeWindow)).toBe(false);
  });

  it('detects privilege escalation transitions accurately', () => {
    expect(isRoleEscalation('guest', 'admin')).toBe(true);
    expect(isRoleEscalation('user', 'super_admin')).toBe(true);
    expect(isRoleEscalation('admin', 'user')).toBe(false);
    expect(isRoleEscalation('admin', 'admin')).toBe(false);
  });
});
