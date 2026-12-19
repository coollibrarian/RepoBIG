export interface RegionItem {
  id: string;
  name: string;
}

const API_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/api';

// Fallback list of all 38 Indonesian provinces so province selection works even offline
const FALLBACK_PROVINCES: RegionItem[] = [
  { id: '11', name: 'ACEH' },
  { id: '12', name: 'SUMATERA UTARA' },
  { id: '13', name: 'SUMATERA BARAT' },
  { id: '14', name: 'RIAU' },
  { id: '15', name: 'JAMBI' },
  { id: '16', name: 'SUMATERA SELATAN' },
  { id: '17', name: 'BENGKULU' },
  { id: '18', name: 'LAMPUNG' },
  { id: '19', name: 'KEPULAUAN BANGKA BELITUNG' },
  { id: '21', name: 'KEPULAUAN RIAU' },
  { id: '31', name: 'DKI JAKARTA' },
  { id: '32', name: 'JAWA BARAT' },
  { id: '33', name: 'JAWA TENGAH' },
  { id: '34', name: 'DI YOGYAKARTA' },
  { id: '35', name: 'JAWA TIMUR' },
  { id: '36', name: 'BANTEN' },
  { id: '51', name: 'BALI' },
  { id: '52', name: 'NUSA TENGGARA BARAT' },
  { id: '53', name: 'NUSA TENGGARA TIMUR' },
  { id: '61', name: 'KALIMANTAN BARAT' },
  { id: '62', name: 'KALIMANTAN TENGAH' },
  { id: '63', name: 'KALIMANTAN SELATAN' },
  { id: '64', name: 'KALIMANTAN TIMUR' },
  { id: '65', name: 'KALIMANTAN UTARA' },
  { id: '71', name: 'SULAWESI UTARA' },
  { id: '72', name: 'SULAWESI TENGAH' },
  { id: '73', name: 'SULAWESI SELATAN' },
  { id: '74', name: 'SULAWESI TENGGARA' },
  { id: '75', name: 'GORONTALO' },
  { id: '76', name: 'SULAWESI BARAT' },
  { id: '81', name: 'MALUKU' },
  { id: '82', name: 'MALUKU UTARA' },
  { id: '91', name: 'PAPUA' },
  { id: '92', name: 'PAPUA BARAT' },
  { id: '93', name: 'PAPUA SELATAN' },
  { id: '94', name: 'PAPUA TENGAH' },
  { id: '95', name: 'PAPUA PEGUNUNGAN' },
  { id: '96', name: 'PAPUA BARAT DAYA' },
];

let provincesCache: RegionItem[] | null = null;
const regenciesCache = new Map<string, RegionItem[]>();
const districtsCache = new Map<string, RegionItem[]>();
const villagesCache = new Map<string, RegionItem[]>();

/**
 * Converts uppercase API region names (e.g. "KABUPATEN BOGOR") into readable Title Case.
 */
export function formatRegionName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word) => {
      if (word === 'dki' || word === 'di') {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

async function fetchJsonArray(url: string): Promise<RegionItem[] | null> {
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    const response = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeoutId);
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) {
      return null;
    }
    return data
      .filter(
        (item): item is RegionItem =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as RegionItem).id === 'string' &&
          typeof (item as RegionItem).name === 'string'
      )
      .map((item) => ({
        id: item.id,
        name: formatRegionName(item.name),
      }));
  } catch {
    return null;
  }
}

export async function getProvinces(): Promise<{ items: RegionItem[]; isFallback: boolean }> {
  if (provincesCache) {
    return { items: provincesCache, isFallback: false };
  }
  const fetched = await fetchJsonArray(`${API_BASE}/provinces.json`);
  if (fetched && fetched.length > 0) {
    provincesCache = fetched;
    return { items: fetched, isFallback: false };
  }
  return {
    items: FALLBACK_PROVINCES.map((p) => ({ id: p.id, name: formatRegionName(p.name) })),
    isFallback: true,
  };
}

export async function getRegencies(provinceId: string): Promise<RegionItem[]> {
  if (!provinceId) {
    return [];
  }
  const cached = regenciesCache.get(provinceId);
  if (cached) {
    return cached;
  }
  const fetched = await fetchJsonArray(`${API_BASE}/regencies/${encodeURIComponent(provinceId)}.json`);
  if (fetched) {
    regenciesCache.set(provinceId, fetched);
    return fetched;
  }
  return [];
}

export async function getDistricts(regencyId: string): Promise<RegionItem[]> {
  if (!regencyId) {
    return [];
  }
  const cached = districtsCache.get(regencyId);
  if (cached) {
    return cached;
  }
  const fetched = await fetchJsonArray(`${API_BASE}/districts/${encodeURIComponent(regencyId)}.json`);
  if (fetched) {
    districtsCache.set(regencyId, fetched);
    return fetched;
  }
  return [];
}

export async function getVillages(districtId: string): Promise<RegionItem[]> {
  if (!districtId) {
    return [];
  }
  const cached = villagesCache.get(districtId);
  if (cached) {
    return cached;
  }
  const fetched = await fetchJsonArray(`${API_BASE}/villages/${encodeURIComponent(districtId)}.json`);
  if (fetched) {
    villagesCache.set(districtId, fetched);
    return fetched;
  }
  return [];
}
