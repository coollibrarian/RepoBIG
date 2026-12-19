import fs from 'fs';
import path from 'path';
import { app, safeStorage } from 'electron';

interface ServiceResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}

type StoredCredentialsMap = Record<string, string>;

function getCredentialsFilePath(): string {
  return path.join(app.getPath('userData'), 'remembered_credentials.json');
}

function readCredentialsFile(): StoredCredentialsMap {
  try {
    const filePath = getCredentialsFilePath();
    if (!fs.existsSync(filePath)) {
      return {};
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as StoredCredentialsMap;
  } catch {
    return {};
  }
}

function writeCredentialsFile(data: StoredCredentialsMap): void {
  const filePath = getCredentialsFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Encrypts and stores a password using OS-level DPAPI/Keychain via Electron safeStorage.
 * Refuses to persist plaintext if OS encryption is unavailable.
 */
export function saveRememberedCredential(
  rawEmail: string,
  password: string
): ServiceResponse<boolean> {
  try {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !password) {
      return {
        success: false,
        data: false,
        message: 'Email dan kata sandi wajib diisi.',
      };
    }

    if (!safeStorage.isEncryptionAvailable()) {
      return {
        success: false,
        data: false,
        message: 'Enkripsi sistem operasi tidak tersedia untuk menyimpan kata sandi dengan aman.',
      };
    }

    const encryptedBase64 = safeStorage.encryptString(password).toString('base64');
    const map = readCredentialsFile();
    map[email] = encryptedBase64;
    writeCredentialsFile(map);

    return {
      success: true,
      data: true,
      message: 'Kata sandi disimpan secara terenkripsi di perangkat ini.',
    };
  } catch (error) {
    return {
      success: false,
      data: false,
      message:
        error instanceof Error ? error.message : 'Gagal menyimpan kata sandi terenkripsi.',
    };
  }
}

/**
 * Decrypts and retrieves a previously remembered password for an email address.
 */
export function getRememberedCredential(rawEmail: string): ServiceResponse<string | null> {
  try {
    const email = rawEmail.trim().toLowerCase();
    if (!email) {
      return {
        success: true,
        data: null,
        message: 'Email kosong.',
      };
    }

    if (!safeStorage.isEncryptionAvailable()) {
      return {
        success: true,
        data: null,
        message: 'Enkripsi sistem operasi tidak tersedia.',
      };
    }

    const map = readCredentialsFile();
    const encoded = map[email];
    if (!encoded) {
      return {
        success: true,
        data: null,
        message: 'Tidak ada kata sandi tersimpan.',
      };
    }

    const decrypted = safeStorage.decryptString(Buffer.from(encoded, 'base64'));
    return {
      success: true,
      data: decrypted,
      message: 'Kata sandi berhasil dimuat.',
    };
  } catch {
    return {
      success: false,
      data: null,
      message: 'Gagal mendekripsi kata sandi tersimpan.',
    };
  }
}

/**
 * Removes any saved encrypted password for the given email address.
 */
export function removeRememberedCredential(rawEmail: string): ServiceResponse<boolean> {
  try {
    const email = rawEmail.trim().toLowerCase();
    if (!email) {
      return {
        success: true,
        data: true,
        message: 'Tidak ada data yang dihapus.',
      };
    }

    const map = readCredentialsFile();
    if (email in map) {
      delete map[email];
      writeCredentialsFile(map);
    }

    return {
      success: true,
      data: true,
      message: 'Kata sandi tersimpan berhasil dihapus.',
    };
  } catch (error) {
    return {
      success: false,
      data: false,
      message:
        error instanceof Error ? error.message : 'Gagal menghapus kata sandi tersimpan.',
    };
  }
}
