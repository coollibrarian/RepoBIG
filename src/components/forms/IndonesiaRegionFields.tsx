import { useEffect, useState } from 'react';
import { FormField, INPUT_CLASS_NAME } from '@/components/ui/FormField';
import {
  getDistricts,
  getProvinces,
  getRegencies,
  getVillages,
} from '@/services/regionService';
import type { ReactElement } from 'react';
import type { RegionItem } from '@/services/regionService';

export interface IndonesiaRegionFieldsProps {
  idPrefix: string;
  province: string;
  city: string;
  district: string;
  subdistrict: string;
  required?: boolean;
  forceManual?: boolean;
  onChange: (next: {
    province: string;
    city: string;
    district: string;
    subdistrict: string;
  }) => void;
}

/**
 * Cascading Indonesian administrative region picker (Provinsi -> Kota/Kab -> Kecamatan -> Kelurahan)
 * powered by the Emsifa Wilayah Indonesia API with automatic manual-text fallback when offline.
 */
export function IndonesiaRegionFields({
  idPrefix,
  province,
  city,
  district,
  subdistrict,
  required = true,
  forceManual = false,
  onChange,
}: IndonesiaRegionFieldsProps): ReactElement {
  const [provinces, setProvinces] = useState<RegionItem[]>([]);
  const [regencies, setRegencies] = useState<RegionItem[]>([]);
  const [districts, setDistricts] = useState<RegionItem[]>([]);
  const [villages, setVillages] = useState<RegionItem[]>([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [selectedRegencyId, setSelectedRegencyId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');

  const [isLoadingRegencies, setIsLoadingRegencies] = useState(false);
  const [isLoadingDistricts, setIsLoadingDistricts] = useState(false);
  const [isLoadingVillages, setIsLoadingVillages] = useState(false);
  const manualMode = forceManual;

  // Reset cascading IDs when region fields are cleared (e.g., switching WNI <-> WNA)
  useEffect(() => {
    if (!province) {
      setSelectedProvinceId('');
      setSelectedRegencyId('');
      setSelectedDistrictId('');
    }
  }, [province]);

  // Load all 38 Indonesian provinces on mount
  useEffect(() => {
    let cancelled = false;
    void getProvinces().then(({ items }) => {
      if (cancelled) {
        return;
      }
      setProvinces(items);
      if (province) {
        const matched = items.find((p) => p.name.toLowerCase() === province.trim().toLowerCase());
        if (matched) {
          setSelectedProvinceId(matched.id);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [province]);

  // Load regencies/cities when province changes
  useEffect(() => {
    if (!selectedProvinceId) {
      setRegencies([]);
      return;
    }
    let cancelled = false;
    setIsLoadingRegencies(true);
    void getRegencies(selectedProvinceId).then((items) => {
      if (cancelled) {
        return;
      }
      setRegencies(items);
      setIsLoadingRegencies(false);
      if (city) {
        const matched = items.find((r) => r.name.toLowerCase() === city.trim().toLowerCase());
        if (matched) {
          setSelectedRegencyId(matched.id);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [city, selectedProvinceId]);

  // Load districts when regency/city changes
  useEffect(() => {
    if (!selectedRegencyId) {
      setDistricts([]);
      return;
    }
    let cancelled = false;
    setIsLoadingDistricts(true);
    void getDistricts(selectedRegencyId).then((items) => {
      if (cancelled) {
        return;
      }
      setDistricts(items);
      setIsLoadingDistricts(false);
      if (district) {
        const matched = items.find((d) => d.name.toLowerCase() === district.trim().toLowerCase());
        if (matched) {
          setSelectedDistrictId(matched.id);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [district, selectedRegencyId]);

  // Load villages/subdistricts when district changes
  useEffect(() => {
    if (!selectedDistrictId) {
      setVillages([]);
      return;
    }
    let cancelled = false;
    setIsLoadingVillages(true);
    void getVillages(selectedDistrictId).then((items) => {
      if (cancelled) {
        return;
      }
      setVillages(items);
      setIsLoadingVillages(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedDistrictId]);

  const handleProvinceChange = (provinceId: string): void => {
    setSelectedProvinceId(provinceId);
    setSelectedRegencyId('');
    setSelectedDistrictId('');
    setDistricts([]);
    setVillages([]);
    const found = provinces.find((p) => p.id === provinceId);
    onChange({
      province: found?.name ?? '',
      city: '',
      district: '',
      subdistrict: '',
    });
  };

  const handleRegencyChange = (regencyId: string): void => {
    setSelectedRegencyId(regencyId);
    setSelectedDistrictId('');
    setVillages([]);
    const found = regencies.find((r) => r.id === regencyId);
    onChange({
      province,
      city: found?.name ?? '',
      district: '',
      subdistrict: '',
    });
  };

  const handleDistrictChange = (districtId: string): void => {
    setSelectedDistrictId(districtId);
    const found = districts.find((d) => d.id === districtId);
    onChange({
      province,
      city,
      district: found?.name ?? '',
      subdistrict: '',
    });
  };

  const handleVillageChange = (villageName: string): void => {
    onChange({
      province,
      city,
      district,
      subdistrict: villageName,
    });
  };

  const useRegencyDropdown = !manualMode && regencies.length > 0;
  const useDistrictDropdown = !manualMode && districts.length > 0;
  const useVillageDropdown = !manualMode && villages.length > 0;

  return (
    <div className="contents">
      <FormField label="Provinsi" htmlFor={`${idPrefix}-province`} required={required}>
        {!manualMode && provinces.length > 0 ? (
          <select
            id={`${idPrefix}-province`}
            required={required}
            value={selectedProvinceId}
            onChange={(event) => handleProvinceChange(event.target.value)}
            className={INPUT_CLASS_NAME}
          >
            <option value="">-- Pilih Provinsi --</option>
            {provinces.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={`${idPrefix}-province`}
            type="text"
            required={required}
            value={province}
            onChange={(event) =>
              onChange({ province: event.target.value, city, district, subdistrict })
            }
            placeholder="Contoh: Jawa Barat"
            className={INPUT_CLASS_NAME}
          />
        )}
      </FormField>

      <FormField
        label="Kota / Kabupaten"
        htmlFor={`${idPrefix}-city`}
        required={required}
        hint={isLoadingRegencies ? 'Memuat daftar kota/kabupaten...' : undefined}
      >
        {useRegencyDropdown ? (
          <select
            id={`${idPrefix}-city`}
            required={required}
            value={selectedRegencyId}
            onChange={(event) => handleRegencyChange(event.target.value)}
            className={INPUT_CLASS_NAME}
          >
            <option value="">-- Pilih Kota / Kabupaten --</option>
            {regencies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={`${idPrefix}-city`}
            type="text"
            required={required}
            value={city}
            onChange={(event) =>
              onChange({ province, city: event.target.value, district, subdistrict })
            }
            placeholder={isLoadingRegencies ? 'Memuat...' : 'Contoh: Kabupaten Bogor'}
            className={INPUT_CLASS_NAME}
          />
        )}
      </FormField>

      <FormField
        label="Kecamatan"
        htmlFor={`${idPrefix}-district`}
        required={required}
        hint={isLoadingDistricts ? 'Memuat daftar kecamatan...' : undefined}
      >
        {useDistrictDropdown ? (
          <select
            id={`${idPrefix}-district`}
            required={required}
            value={selectedDistrictId}
            onChange={(event) => handleDistrictChange(event.target.value)}
            className={INPUT_CLASS_NAME}
          >
            <option value="">-- Pilih Kecamatan --</option>
            {districts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={`${idPrefix}-district`}
            type="text"
            required={required}
            value={district}
            onChange={(event) =>
              onChange({ province, city, district: event.target.value, subdistrict })
            }
            placeholder={isLoadingDistricts ? 'Memuat...' : 'Contoh: Cibinong'}
            className={INPUT_CLASS_NAME}
          />
        )}
      </FormField>

      <FormField
        label="Kelurahan / Desa"
        htmlFor={`${idPrefix}-subdistrict`}
        required={required}
        hint={isLoadingVillages ? 'Memuat daftar kelurahan/desa...' : undefined}
      >
        {useVillageDropdown ? (
          <select
            id={`${idPrefix}-subdistrict`}
            required={required}
            value={subdistrict}
            onChange={(event) => handleVillageChange(event.target.value)}
            className={INPUT_CLASS_NAME}
          >
            <option value="">-- Pilih Kelurahan / Desa --</option>
            {villages.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={`${idPrefix}-subdistrict`}
            type="text"
            required={required}
            value={subdistrict}
            onChange={(event) =>
              onChange({ province, city, district, subdistrict: event.target.value })
            }
            placeholder={isLoadingVillages ? 'Memuat...' : 'Contoh: Pakansari'}
            className={INPUT_CLASS_NAME}
          />
        )}
      </FormField>
    </div>
  );
}
