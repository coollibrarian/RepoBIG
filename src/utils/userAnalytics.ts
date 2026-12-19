import type { BarDatum, CurveDataPoint, DonutSegment } from '@/components/charts/SystemCharts';
import type { UserProfile } from '@/types/auth';

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const DISTRIBUTION_COLORS = ['#0B4F9E', '#1F7A3A', '#0095D9', '#F5A623', '#4F5D6B', '#2C3744'];

export interface UserAnalyticsSummary {
  totalUsers: number;
  adminCount: number;
  readerCount: number;
  completedProfileCount: number;
  incompleteProfileCount: number;
  activeLast7DaysCount: number;
  monthlyGrowthCurve: CurveDataPoint[];
  roleSegments: DonutSegment[];
  statusBars: BarDatum[];
  ageBars: BarDatum[];
  unitBars: BarDatum[];
  positionBars: BarDatum[];
  regionBars: BarDatum[];
}

function calculateAgeFromBirthDate(birthDate: string, nowMs: number): number | null {
  if (!birthDate) {
    return null;
  }
  const parsed = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const now = new Date(nowMs);
  let age = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

function buildTopCategoryBars(
  counts: Map<string, number>,
  keyPrefix: string,
  emptyFallback: string
): BarDatum[] {
  const entries = Array.from(counts.entries()).sort((a, b) => {
    if (a[0] === emptyFallback) {
      return 1;
    }
    if (b[0] === emptyFallback) {
      return -1;
    }
    return b[1] - a[1];
  });

  const top = entries.slice(0, 5);
  const restCount = entries.slice(5).reduce((sum, [, count]) => sum + count, 0);
  if (restCount > 0) {
    top.push(['Lainnya', restCount]);
  }

  return top.map(([label, value], index) => ({
    key: `${keyPrefix}-${label}`,
    label,
    value,
    secondaryLabel: '',
    color:
      label === emptyFallback
        ? '#94A3B8'
        : DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length],
  }));
}

/**
 * Computes user growth curves, role proportions, and demographic distributions
 * across age brackets, work units, job positions, and residential regions.
 */
export function computeUserAnalytics(
  users: UserProfile[],
  nowMs: number = Date.now()
): UserAnalyticsSummary {
  const monthCounts = new Map<string, number>();
  const unitCounts = new Map<string, number>();
  const positionCounts = new Map<string, number>();
  const regionCounts = new Map<string, number>();
  const ageBuckets: Record<string, number> = {
    '< 25 Tahun': 0,
    '25–34 Tahun': 0,
    '35–44 Tahun': 0,
    '45–54 Tahun': 0,
    '≥ 55 Tahun': 0,
    'Belum Diisi': 0,
  };

  let adminCount = 0;
  let readerCount = 0;
  let completedProfileCount = 0;
  let activeLast7DaysCount = 0;

  for (const user of users) {
    if (user.role === 'admin' || user.role === 'super_admin') {
      adminCount += 1;
    } else {
      readerCount += 1;
    }

    const hasIdentity = user.fullName.trim().length > 0;
    const hasDetails =
      user.unitKerja.trim().length > 0 ||
      user.jabatan.trim().length > 0 ||
      user.city.trim().length > 0 ||
      user.province.trim().length > 0;
    if (hasIdentity && hasDetails) {
      completedProfileCount += 1;
    }

    const lastActiveMs = user.lastActiveAt ? Date.parse(user.lastActiveAt) : 0;
    if (Number.isFinite(lastActiveMs) && lastActiveMs > 0 && nowMs - lastActiveMs <= SEVEN_DAYS_MS) {
      activeLast7DaysCount += 1;
    }

    const ym = user.createdAt?.slice(0, 7);
    if (ym && /^\d{4}-\d{2}$/.test(ym)) {
      monthCounts.set(ym, (monthCounts.get(ym) ?? 0) + 1);
    }

    // Age bracket
    const age = calculateAgeFromBirthDate(user.birthDate, nowMs);
    if (age === null) {
      ageBuckets['Belum Diisi'] += 1;
    } else if (age < 25) {
      ageBuckets['< 25 Tahun'] += 1;
    } else if (age <= 34) {
      ageBuckets['25–34 Tahun'] += 1;
    } else if (age <= 44) {
      ageBuckets['35–44 Tahun'] += 1;
    } else if (age <= 54) {
      ageBuckets['45–54 Tahun'] += 1;
    } else {
      ageBuckets['≥ 55 Tahun'] += 1;
    }

    // Unit Kerja
    const unitLabel = user.unitKerja.trim() || 'Belum Diisi';
    unitCounts.set(unitLabel, (unitCounts.get(unitLabel) ?? 0) + 1);

    // Posisi / Jabatan
    const posLabel = user.jabatan.trim() || 'Belum Diisi';
    positionCounts.set(posLabel, (positionCounts.get(posLabel) ?? 0) + 1);

    // Wilayah Tinggal (Kota/Kab atau Provinsi)
    const regionLabel = user.city.trim() || user.province.trim() || 'Belum Diisi';
    regionCounts.set(regionLabel, (regionCounts.get(regionLabel) ?? 0) + 1);
  }

  const totalUsers = users.length;
  const incompleteProfileCount = Math.max(0, totalUsers - completedProfileCount);

  const sortedMonths = Array.from(monthCounts.keys()).sort().slice(-10);
  const monthlyGrowthCurve: CurveDataPoint[] = sortedMonths.map((ym) => {
    const [year, monthStr] = ym.split('-');
    const monthIndex = Math.max(0, Math.min(11, Number(monthStr) - 1));
    return {
      label: `${MONTH_SHORT_ID[monthIndex]} ${year.slice(2)}`,
      value: monthCounts.get(ym) ?? 0,
      detail: `Pendaftaran ${ym}`,
    };
  });

  const roleSegments: DonutSegment[] = [
    {
      label: 'Admin Perpustakaan',
      value: adminCount,
      color: '#0B4F9E',
    },
    {
      label: 'Pembaca / Pengguna',
      value: readerCount,
      color: '#1F7A3A',
    },
  ];

  const statusBars: BarDatum[] = [
    {
      key: 'complete_profile',
      label: 'Biodata Sudah Lengkap',
      value: completedProfileCount,
      secondaryLabel: 'Profil terisi',
      color: '#1F7A3A',
    },
    {
      key: 'incomplete_profile',
      label: 'Menunggu Isi Biodata',
      value: incompleteProfileCount,
      secondaryLabel: 'Diisi mandiri user',
      color: '#F5A623',
    },
    {
      key: 'active_7d',
      label: 'Aktif 7 Hari Terakhir',
      value: activeLast7DaysCount,
      secondaryLabel: 'Sesi terbaru',
      color: '#0095D9',
    },
  ];

  const ageBars: BarDatum[] = Object.entries(ageBuckets)
    .filter(([, count]) => count > 0 || totalUsers === 0)
    .map(([label, value], index) => ({
      key: `age-${label}`,
      label,
      value,
      secondaryLabel: '',
      color:
        label === 'Belum Diisi'
          ? '#94A3B8'
          : DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length],
    }));

  return {
    totalUsers,
    adminCount,
    readerCount,
    completedProfileCount,
    incompleteProfileCount,
    activeLast7DaysCount,
    monthlyGrowthCurve,
    roleSegments,
    statusBars,
    ageBars,
    unitBars: buildTopCategoryBars(unitCounts, 'unit', 'Belum Diisi'),
    positionBars: buildTopCategoryBars(positionCounts, 'pos', 'Belum Diisi'),
    regionBars: buildTopCategoryBars(regionCounts, 'reg', 'Belum Diisi'),
  };
}
