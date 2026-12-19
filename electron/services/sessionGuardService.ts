export type SessionRole = 'super_admin' | 'admin' | 'user' | 'guest';

export interface ActiveSessionContext {
  role: SessionRole;
  actorEmail: string;
  actorName: string;
}

export interface IpcSenderCheckInput {
  sender: unknown;
  senderFrame: unknown;
}

export interface WindowSenderRef {
  webContents: {
    mainFrame: unknown;
  };
}

const ROLE_RANK: Record<SessionRole, number> = {
  guest: 0,
  user: 1,
  admin: 2,
  super_admin: 3,
};

let activeSession: ActiveSessionContext = {
  role: 'guest',
  actorEmail: '',
  actorName: 'Pengunjung Offline',
};

/**
 * Verifies that an IPC invocation originated from the primary application window's
 * main frame (blocking embedded iframes, blob PDFs, or unexpected WebContents).
 */
export function isTrustedIpcSender(
  event: IpcSenderCheckInput | null | undefined,
  mainWindow: WindowSenderRef | null | undefined
): boolean {
  if (!event || !mainWindow) {
    return false;
  }
  return (
    event.sender === mainWindow.webContents &&
    event.senderFrame === mainWindow.webContents.mainFrame
  );
}

/**
 * Returns true when transitioning from `previousRole` to `nextRole` increases privilege level.
 */
export function isRoleEscalation(previousRole: SessionRole, nextRole: SessionRole): boolean {
  return ROLE_RANK[nextRole] > ROLE_RANK[previousRole];
}

/**
 * Updates the Electron main-process session context used to guard privileged IPC handlers.
 */
export function setActiveSessionContext(input: unknown): ActiveSessionContext {
  if (typeof input === 'object' && input !== null) {
    const raw = input as Partial<ActiveSessionContext>;
    const role: SessionRole =
      raw.role === 'super_admin'
        ? 'super_admin'
        : raw.role === 'admin'
          ? 'admin'
          : raw.role === 'user'
            ? 'user'
            : 'guest';
    activeSession = {
      role,
      actorEmail: typeof raw.actorEmail === 'string' ? raw.actorEmail.slice(0, 200) : '',
      actorName: typeof raw.actorName === 'string' ? raw.actorName.slice(0, 200) : '',
    };
  }
  return activeSession;
}

/**
 * Returns the current session context tracked by the Electron main process.
 */
export function getActiveSessionContext(): ActiveSessionContext {
  return activeSession;
}

/**
 * Allows 'admin' and 'super_admin'; denies 'user' and 'guest'.
 */
export function requireAdminAccess<T>(): { success: false; data: T | null; message: string } | null {
  if (activeSession.role === 'admin' || activeSession.role === 'super_admin') {
    return null;
  }
  return {
    success: false,
    data: null,
    message: 'Akses ditolak: tindakan ini hanya diizinkan untuk Admin atau Super Admin.',
  };
}

/**
 * Allows only 'super_admin'; denies 'admin', 'user', and 'guest'.
 */
export function requireSuperAdminAccess<T>():
  | { success: false; data: T | null; message: string }
  | null {
  if (activeSession.role === 'super_admin') {
    return null;
  }
  return {
    success: false,
    data: null,
    message: 'Akses ditolak: tindakan ini hanya diizinkan untuk Super Admin.',
  };
}
