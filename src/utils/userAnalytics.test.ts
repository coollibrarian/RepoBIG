import { describe, expect, it } from 'vitest';
import { EMPTY_SOCIAL_LINKS } from './socialLinks';
import { computeUserAnalytics } from './userAnalytics';
import type { UserProfile } from '@/types/auth';

function makeUser(overrides: Partial<UserProfile>): UserProfile {
  return {
    id: 'u1',
    email: 'user@big.go.id',
    fullName: '',
    nickname: '',
    nipUnit: '',
    unitKerja: '',
    jabatan: '',
    phone: '',
    gender: '',
    birthDate: '',
    citizenship: '',
    educationLevel: '',
    educationMajor: '',
    educationInstitution: '',
    graduationYear: '',
    address: '',
    province: '',
    city: '',
    district: '',
    subdistrict: '',
    socialLinks: { ...EMPTY_SOCIAL_LINKS },
    role: 'user',
    activeSessionToken: null,
    lastActiveAt: '2026-12-18T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
    ...overrides,
  };
}

describe('userAnalytics', () => {
  it('computes role counts, demographics (age, unit, position, region), and monthly curve', () => {
    const nowMs = Date.parse('2026-12-18T12:00:00.000Z');
    const users: UserProfile[] = [
      makeUser({
        id: '1',
        fullName: 'Admin PKIG',
        unitKerja: 'PKIG',
        jabatan: 'Pustakawan',
        birthDate: '1985-05-10',
        city: 'Kabupaten Bogor',
        role: 'admin',
        createdAt: '2026-11-10T00:00:00.000Z',
        lastActiveAt: '2026-12-17T10:00:00.000Z',
      }),
      makeUser({
        id: '2',
        fullName: '',
        unitKerja: '',
        jabatan: '',
        birthDate: '',
        city: '',
        role: 'user',
        createdAt: '2026-12-05T00:00:00.000Z',
        lastActiveAt: '2026-12-18T09:00:00.000Z',
      }),
      makeUser({
        id: '3',
        fullName: 'Staf Lama',
        unitKerja: 'PKIG',
        jabatan: 'Analis GIS',
        birthDate: '1998-01-15',
        city: 'Kota Depok',
        role: 'user',
        createdAt: '2026-12-12T00:00:00.000Z',
        lastActiveAt: '2026-11-01T00:00:00.000Z',
      }),
    ];

    const summary = computeUserAnalytics(users, nowMs);
    expect(summary.totalUsers).toBe(3);
    expect(summary.adminCount).toBe(1);
    expect(summary.readerCount).toBe(2);
    expect(summary.completedProfileCount).toBe(2);
    expect(summary.incompleteProfileCount).toBe(1);
    expect(summary.activeLast7DaysCount).toBe(2);
    expect(summary.unitBars.find((b) => b.label === 'PKIG')?.value).toBe(2);
    expect(summary.positionBars.find((b) => b.label === 'Pustakawan')?.value).toBe(1);
    expect(summary.regionBars.find((b) => b.label === 'Kabupaten Bogor')?.value).toBe(1);
    expect(summary.ageBars.find((b) => b.label === '35–44 Tahun')?.value).toBe(1);
    expect(summary.ageBars.find((b) => b.label === '25–34 Tahun')?.value).toBe(1);
    expect(summary.monthlyGrowthCurve).toEqual([
      { label: 'Nov 26', value: 1, detail: 'Pendaftaran 2026-11' },
      { label: 'Des 26', value: 2, detail: 'Pendaftaran 2026-12' },
    ]);
  });
});
