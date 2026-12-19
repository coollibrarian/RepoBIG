import { useEffect, useState } from 'react';
import garudaPancasila from '@/assets/branding/garuda-pancasila.jpg';
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  EducationCapIcon2D,
  LocationPinIcon2D,
  ProfileBadgeIcon2D,
  SecurityLockIcon2D,
  SocialGlobeIcon2D,
} from '@/components/brand/FeatureIcons2D';
import { IndonesiaRegionFields } from '@/components/forms/IndonesiaRegionFields';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField, INPUT_CLASS_NAME, TEXTAREA_CLASS_NAME } from '@/components/ui/FormField';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/utils/cn';
import { formatBytes, formatDateTimeId } from '@/utils/formatters';
import { EMPTY_SOCIAL_LINKS, normalizeSocialUrl } from '@/utils/socialLinks';
import type { FormEvent, ReactElement } from 'react';
import type {
  CitizenshipStatus,
  EducationLevel,
  UserGender,
  UserSocialLinks,
} from '@/types/auth';
import type { ProfilePhotoData } from '@/types/ipc';
import type { SocialPlatform } from '@/utils/socialLinks';

export interface ProfilePageProps {
  onOpenChangePassword: () => void;
  onSignOut?: () => void | Promise<void>;
  onProfileSaved?: () => void;
  hideAccountActions?: boolean;
}

const EDUCATION_LEVEL_OPTIONS: EducationLevel[] = [
  'SMA/SMK',
  'D1',
  'D2',
  'D3',
  'D4/S1',
  'S2',
  'S3',
  'Lainnya',
];

const SOCIAL_FIELDS: Array<{
  key: SocialPlatform;
  label: string;
  placeholder: string;
}> = [
  {
    key: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'https://linkedin.com/in/username atau username',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: '@username atau https://instagram.com/username',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    placeholder: 'https://facebook.com/username atau username',
  },
  {
    key: 'twitterX',
    label: 'X / Twitter',
    placeholder: '@username atau https://x.com/username',
  },
  {
    key: 'website',
    label: 'Website / Portofolio',
    placeholder: 'https://situs-anda.go.id',
  },
];

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) {
    return 'RB';
  }
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function calculateAgeYears(birthDate: string): number | null {
  if (!birthDate) {
    return null;
  }
  const parsed = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

/**
 * Dedicated personal profile and biodata management page including nickname,
 * education history, citizenship (WNI/WNA), cascading Indonesian region selectors,
 * and clickable social media links.
 */
export function ProfilePage({
  onOpenChangePassword,
  onSignOut,
  onProfileSaved,
  hideAccountActions = false,
}: ProfilePageProps): ReactElement {
  const { profile, isOnline, updateBiodata } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [nickname, setNickname] = useState(profile?.nickname ?? '');
  const [nipUnit, setNipUnit] = useState(profile?.nipUnit ?? '');
  const [unitKerja, setUnitKerja] = useState(profile?.unitKerja ?? '');
  const [jabatan, setJabatan] = useState(profile?.jabatan ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [gender, setGender] = useState<UserGender>(profile?.gender ?? '');
  const [birthDate, setBirthDate] = useState(profile?.birthDate ?? '');
  const [citizenship, setCitizenship] = useState<CitizenshipStatus>(profile?.citizenship ?? '');

  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    profile?.educationLevel ?? ''
  );
  const [educationMajor, setEducationMajor] = useState(profile?.educationMajor ?? '');
  const [educationInstitution, setEducationInstitution] = useState(
    profile?.educationInstitution ?? ''
  );
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear ?? '');

  const [address, setAddress] = useState(profile?.address ?? '');
  const [province, setProvince] = useState(profile?.province ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [district, setDistrict] = useState(profile?.district ?? '');
  const [subdistrict, setSubdistrict] = useState(profile?.subdistrict ?? '');

  const [socialLinks, setSocialLinks] = useState<UserSocialLinks>(
    profile?.socialLinks ?? { ...EMPTY_SOCIAL_LINKS }
  );

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [photoData, setPhotoData] = useState<ProfilePhotoData | null>(null);
  const [isPhotoBusy, setIsPhotoBusy] = useState(false);
  const [savedPopup, setSavedPopup] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    if (!profile) {
      return;
    }
    setFullName(profile.fullName);
    setNickname(profile.nickname);
    setNipUnit(profile.nipUnit);
    setUnitKerja(profile.unitKerja);
    setJabatan(profile.jabatan);
    setPhone(profile.phone);
    setGender(profile.gender);
    setBirthDate(profile.birthDate);
    setCitizenship(profile.citizenship);
    setEducationLevel(profile.educationLevel);
    setEducationMajor(profile.educationMajor);
    setEducationInstitution(profile.educationInstitution);
    setGraduationYear(profile.graduationYear);
    setAddress(profile.address);
    setProvince(profile.province);
    setCity(profile.city);
    setDistrict(profile.district);
    setSubdistrict(profile.subdistrict);
    setSocialLinks(profile.socialLinks ?? { ...EMPTY_SOCIAL_LINKS });
  }, [profile]);

  useEffect(() => {
    const userId = profile?.id;
    if (!userId || !window.repoig?.profile?.getPhoto) {
      setPhotoData(null);
      return;
    }
    let isCancelled = false;
    void window.repoig.profile.getPhoto(userId).then((res) => {
      if (!isCancelled && res.success) {
        setPhotoData(res.data);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [profile?.id]);

  if (!profile) {
    return (
      <Card className="max-w-[760px] p-6">
        <div className="flex items-start gap-3">
          <ProfileBadgeIcon2D className="mt-0.5 h-6 w-6 shrink-0" />
          <div>
            <h2 className="text-lg font-bold text-[#1E1E1E]">Profil Belum Tersedia</h2>
            <p className="mt-1 text-sm text-[#3B4754]">
              Anda sedang berada pada mode pengunjung tanpa akun. Masuk menggunakan akun terdaftar
              untuk melihat dan mengelola biodata pribadi Anda.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const isBiodataIncomplete =
    !fullName.trim() ||
    !unitKerja.trim() ||
    !jabatan.trim() ||
    !phone.trim() ||
    !gender ||
    !citizenship ||
    !address.trim() ||
    !province.trim() ||
    !city.trim() ||
    !district.trim() ||
    !subdistrict.trim();

  const ageYears = calculateAgeYears(birthDate);

  const emitPhotoUpdated = (userId: string, dataUrl: string | null): void => {
    window.dispatchEvent(
      new CustomEvent('repobig:profile-photo-updated', {
        detail: { userId, dataUrl },
      })
    );
  };

  const handleUploadPhoto = async (): Promise<void> => {
    if (!profile?.id) {
      return;
    }
    if (!window.repoig?.profile?.uploadPhoto) {
      setErrorMessage('Fitur unggah foto lokal hanya tersedia pada aplikasi desktop RepoBIG.');
      return;
    }
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsPhotoBusy(true);
    try {
      const result = await window.repoig.profile.uploadPhoto(profile.id);
      if (result.success && result.data) {
        setPhotoData(result.data);
        emitPhotoUpdated(profile.id, result.data.dataUrl);
        setSuccessMessage(result.message);
      } else if (result.message !== 'Pemilihan foto dibatalkan.') {
        setErrorMessage(result.message);
      }
    } finally {
      setIsPhotoBusy(false);
    }
  };

  const handleDeletePhoto = async (): Promise<void> => {
    if (!profile?.id || !window.repoig?.profile?.deletePhoto) {
      return;
    }
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsPhotoBusy(true);
    try {
      const result = await window.repoig.profile.deletePhoto(profile.id);
      if (result.success) {
        setPhotoData(null);
        emitPhotoUpdated(profile.id, null);
        setSuccessMessage(result.message);
      } else {
        setErrorMessage(result.message);
      }
    } finally {
      setIsPhotoBusy(false);
    }
  };

  const handleOpenSocialLink = async (platform: SocialPlatform, rawValue: string): Promise<void> => {
    const url = normalizeSocialUrl(platform, rawValue);
    if (!url) {
      return;
    }
    if (typeof window !== 'undefined' && window.repoig?.storage?.openExternalUrl) {
      await window.repoig.storage.openExternalUrl(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (
      !fullName.trim() ||
      !unitKerja.trim() ||
      !jabatan.trim() ||
      !phone.trim() ||
      !gender ||
      !citizenship ||
      !address.trim() ||
      !province.trim() ||
      !city.trim() ||
      !district.trim() ||
      !subdistrict.trim()
    ) {
      setErrorMessage(
        'Mohon lengkapi seluruh kolom wajib bertanda (*) termasuk Status (WNI/WNA), Alamat, Provinsi, Kota/Kabupaten, Kecamatan, dan Kelurahan.'
      );
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateBiodata({
        fullName,
        nickname,
        nipUnit,
        unitKerja,
        jabatan,
        phone,
        gender,
        birthDate,
        citizenship,
        educationLevel,
        educationMajor,
        educationInstitution,
        graduationYear,
        address,
        province,
        city,
        district,
        subdistrict,
        socialLinks,
      });

      if (result.success) {
        setSuccessMessage(result.message);
        setSavedPopup({
          title: isBiodataIncomplete ? 'Profil Berhasil Disimpan' : 'Profil Berhasil Diperbarui',
          message:
            'Data biodata pribadi Anda telah berhasil disimpan. Admin perpustakaan juga akan menerima pemberitahuan pembaruan profil ini.',
        });
        onProfileSaved?.();
      } else {
        setErrorMessage(result.message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-[960px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E1E1E]">Profil &amp; Biodata Pribadi</h2>
          <p className="mt-1 text-sm text-[#3B4754]">
            Lengkapi identitas diri, nama panggilan, pendidikan, alamat wilayah Indonesia, dan
            tautan media sosial Anda.
          </p>
        </div>

        {!hideAccountActions ? (
          <div className="flex w-full flex-col gap-2 sm:w-48">
            <Button
              variant="outline"
              onClick={onOpenChangePassword}
              disabled={!isOnline}
              icon={<SecurityLockIcon2D className="h-4 w-4" />}
              className="w-full"
            >
              Ubah Kata Sandi
            </Button>
            {onSignOut ? (
              <Button
                variant="danger"
                onClick={() => void onSignOut()}
                icon={<LogOut className="h-4 w-4" />}
                className="w-full"
              >
                Keluar
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#96B8E2] bg-[#0B4F9E] text-xl font-bold text-[#F1F5F9]">
              {photoData?.dataUrl ? (
                <img
                  src={photoData.dataUrl}
                  alt={`Foto profil ${profile.nickname || profile.fullName || profile.email}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(profile.nickname || profile.fullName, profile.email)
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-[#1E1E1E]">
                  {profile.fullName || 'Pengguna Terdaftar'}
                </h3>
                {profile.nickname ? <Badge tone="warning">{profile.nickname}</Badge> : null}
                <Badge
                  tone={
                    profile.role === 'super_admin'
                      ? 'KARYA_STAF'
                      : profile.role === 'admin'
                        ? 'PETA'
                        : 'SERI_BIG'
                  }
                >
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  {profile.role === 'super_admin'
                    ? 'Super Admin'
                    : profile.role === 'admin'
                      ? 'Admin Perpustakaan'
                      : 'Pembaca / Pengguna'}
                </Badge>
                {citizenship === 'WNI' ? (
                  <span
                    className="inline-flex items-center gap-1.5"
                    title="Warga Negara Indonesia (WNI)"
                    aria-label="Warga Negara Indonesia"
                  >
                    <svg
                      viewBox="0 0 24 16"
                      className="h-4 w-6 rounded-[2px] border border-slate-300/80"
                      aria-hidden="true"
                    >
                      <rect width="24" height="8" fill="#CE1126" />
                      <rect y="8" width="24" height="8" fill="#FFFFFF" />
                    </svg>
                    <img
                      src={garudaPancasila}
                      alt="Garuda Pancasila"
                      className="h-6 w-auto select-none object-contain mix-blend-multiply"
                    />
                  </span>
                ) : citizenship === 'WNA' ? (
                  <span
                    className="inline-flex items-center"
                    title="Warga Negara Asing (WNA)"
                    aria-label="Warga Negara Asing"
                  >
                    <svg
                      viewBox="0 0 32 32"
                      className="h-6 w-6 select-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.18)]"
                      aria-hidden="true"
                    >
                      <defs>
                        <radialGradient id="wna-ocean" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stopColor="#1CA3D8" />
                          <stop offset="65%" stopColor="#0E6B8A" />
                          <stop offset="100%" stopColor="#083B52" />
                        </radialGradient>
                      </defs>
                      <circle cx="16" cy="16" r="14" fill="url(#wna-ocean)" />
                      <path
                        d="M11 6.5L15 5.2L19 6.2L17 8.4L12.5 8.1Z"
                        fill="#F1F5F9"
                        opacity="0.92"
                      />
                      <path
                        d="M13.2 12.6L16.8 11.4L19.4 13.6L21.5 13.1L23.5 15.8L22 18.6L19.2 17.5L17.4 20.8L16.2 24.4L14.5 23.2L14 19.6L11.8 16.5Z"
                        fill="#84CC16"
                      />
                      <path
                        d="M13 8.8L17.2 8.2L21.6 9.8L24.8 11.6L23.4 13.8L19.8 12.8L16.8 11.1L14.2 11.8Z"
                        fill="#A3E635"
                      />
                      <path
                        d="M5.4 11.8L8.2 13.2L9.4 16.6L8 19.4L9.2 23.2L7.4 24.2L5.6 20.6L4.6 16.2Z"
                        fill="#84CC16"
                      />
                      <path
                        d="M23.6 19.2L26.2 19.8L26.8 22.4L24.6 23.2L23.4 21.4Z"
                        fill="#A3E635"
                      />
                      <circle cx="16" cy="16" r="14" fill="none" stroke="#0B4F6C" strokeWidth="0.6" />
                    </svg>
                  </span>
                ) : citizenship ? (
                  <Badge tone="neutral">{citizenship}</Badge>
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4F5D6B]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#0B4F9E]" />
                  {profile.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#1F7A3A]" />
                  Terdaftar: {formatDateTimeId(profile.createdAt)}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPhotoBusy}
                  onClick={() => void handleUploadPhoto()}
                  icon={<Camera className="h-3.5 w-3.5" />}
                  className="h-8 px-3 text-xs"
                >
                  {isPhotoBusy
                    ? 'Memproses...'
                    : photoData
                      ? 'Ganti Foto Profil'
                      : 'Upload Foto Profil'}
                </Button>
                {photoData ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPhotoBusy}
                    onClick={() => void handleDeletePhoto()}
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    className="h-8 px-3 text-xs text-[#B91C1C]"
                  >
                    Hapus Foto
                  </Button>
                ) : null}
                <span className="text-[11px] text-[#4F5D6B]">
                  {photoData
                    ? `Lokal: ${photoData.relativePath} (${formatBytes(photoData.fileSizeBytes)})`
                    : 'JPG/PNG/WebP, maks. 5 MB. Disimpan di folder lokal profile_photos/.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {isBiodataIncomplete ? (
        <Card className="border-[#E6BD74] bg-[#F7EBD3] p-4 text-xs font-medium text-[#834E08]">
          Sebagian data biodata pribadi belum lengkap. Silakan lengkapi kolom bertanda bintang (*)
          lalu klik <strong>Simpan Perubahan Biodata</strong>.
        </Card>
      ) : null}

      {!isOnline ? (
        <Card className="border-[#E6BD74] bg-[#F7EBD3] p-4 text-xs font-medium text-[#834E08]">
          Anda sedang offline. Biodata pribadi tetap dapat dilihat, tetapi penyimpanan perubahan
          membutuhkan koneksi internet ke server akun.
        </Card>
      ) : null}

      {errorMessage ? (
        <Card className="flex items-start gap-2 border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </Card>
      ) : null}

      {successMessage ? (
        <Card className="flex items-start gap-2 border-[#9ED0AC] bg-[#DCEFE2] p-4 text-sm text-[#1A6B33]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </Card>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
        <Card className="p-6">
          <div className="mb-5 border-b border-[#AEBFD2] pb-3">
            <h3 className="text-lg font-bold text-[#1E1E1E]">1. Identitas &amp; Kepegawaian</h3>
            <p className="text-xs text-[#4F5D6B]">
              Data utama identitas diri, nama panggilan (tampil ringkas di header), NIP/ID saja,
              unit kerja, dan posisi jabatan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Nama Lengkap" htmlFor="profile-fullname" required>
              <input
                id="profile-fullname"
                type="text"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Nama lengkap sesuai identitas"
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField
              label="Nama Panggilan"
              htmlFor="profile-nickname"
              hint="Ditampilkan ringkas di pojok kanan atas menggantikan email."
            >
              <input
                id="profile-nickname"
                type="text"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="Contoh: Budi"
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField label="Email Akun (Login)" htmlFor="profile-email">
              <input
                id="profile-email"
                type="email"
                disabled
                value={profile.email}
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField
              label="NIP / ID Pegawai"
              htmlFor="profile-nip"
              hint="Isi angka NIP atau ID saja (tanpa nama unit kerja)."
            >
              <input
                id="profile-nip"
                type="text"
                value={nipUnit}
                onChange={(event) => setNipUnit(event.target.value)}
                placeholder="Contoh: 198501012010011001"
                className={cn(INPUT_CLASS_NAME, 'font-mono')}
              />
            </FormField>

            <FormField label="Unit Kerja / Instansi" htmlFor="profile-unit" required>
              <input
                id="profile-unit"
                type="text"
                required
                value={unitKerja}
                onChange={(event) => setUnitKerja(event.target.value)}
                placeholder="Contoh: PKIG / Pusat Pemetaan"
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField label="Posisi / Jabatan" htmlFor="profile-jabatan" required>
              <input
                id="profile-jabatan"
                type="text"
                required
                value={jabatan}
                onChange={(event) => setJabatan(event.target.value)}
                placeholder="Contoh: Pustakawan / Analis / Peserta Diklat"
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField label="Status Kewarganegaraan" htmlFor="profile-citizenship" required>
              <select
                id="profile-citizenship"
                required
                value={citizenship}
                onChange={(event) => {
                  const next = event.target.value as CitizenshipStatus;
                  if (next !== citizenship) {
                    setCitizenship(next);
                    setAddress('');
                    setProvince('');
                    setCity('');
                    setDistrict('');
                    setSubdistrict('');
                  }
                }}
                className={INPUT_CLASS_NAME}
              >
                <option value="">-- Pilih Kewarganegaraan --</option>
                <option value="WNI">WNI (Warga Negara Indonesia)</option>
                <option value="WNA">WNA (Warga Negara Asing)</option>
              </select>
            </FormField>

            <FormField label="Jenis Kelamin" htmlFor="profile-gender" required>
              <select
                id="profile-gender"
                required
                value={gender}
                onChange={(event) => setGender(event.target.value as UserGender)}
                className={INPUT_CLASS_NAME}
              >
                <option value="">-- Pilih Jenis Kelamin --</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </FormField>

            <FormField
              label="Tanggal Lahir"
              htmlFor="profile-birthdate"
              hint={ageYears !== null ? `Usia tercatat: ${ageYears} tahun` : undefined}
            >
              <input
                id="profile-birthdate"
                type="date"
                value={birthDate}
                onChange={(event) => setBirthDate(event.target.value)}
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField label="Nomor Telepon / WhatsApp" htmlFor="profile-phone" required>
              <input
                id="profile-phone"
                type="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Contoh: 081234567890"
                className={cn(INPUT_CLASS_NAME, 'font-mono')}
              />
            </FormField>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
            <EducationCapIcon2D className="h-5 w-5 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">2. Riwayat Pendidikan Terakhir</h3>
              <p className="text-xs text-[#4F5D6B]">
                Informasi jenjang pendidikan, jurusan/program studi, dan asal institusi pendidikan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Pendidikan Terakhir" htmlFor="profile-edu-level">
              <select
                id="profile-edu-level"
                value={educationLevel}
                onChange={(event) => setEducationLevel(event.target.value as EducationLevel)}
                className={INPUT_CLASS_NAME}
              >
                <option value="">-- Pilih Jenjang Pendidikan --</option>
                {EDUCATION_LEVEL_OPTIONS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Jurusan / Program Studi" htmlFor="profile-edu-major">
              <input
                id="profile-edu-major"
                type="text"
                value={educationMajor}
                onChange={(event) => setEducationMajor(event.target.value)}
                placeholder="Contoh: Geografi / Ilmu Perpustakaan / Teknik Geodesi"
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField label="Universitas / Sekolah" htmlFor="profile-edu-institution">
              <input
                id="profile-edu-institution"
                type="text"
                value={educationInstitution}
                onChange={(event) => setEducationInstitution(event.target.value)}
                placeholder="Contoh: Universitas Indonesia / Universitas Gadjah Mada"
                className={INPUT_CLASS_NAME}
              />
            </FormField>

            <FormField label="Tahun Lulus" htmlFor="profile-edu-year">
              <input
                id="profile-edu-year"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={graduationYear}
                onChange={(event) => setGraduationYear(event.target.value.replace(/\D/g, ''))}
                placeholder="Contoh: 2018"
                className={cn(INPUT_CLASS_NAME, 'font-mono')}
              />
            </FormField>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
            <LocationPinIcon2D className="h-5 w-5 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">3. Alamat &amp; Wilayah Tinggal</h3>
              <p className="text-xs text-[#4F5D6B]">
                Pilihan berjenjang otomatis untuk seluruh Provinsi, Kota/Kabupaten, Kecamatan, dan
                Kelurahan/Desa di Indonesia.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              label="Alamat Lengkap (Jalan / RT / RW)"
              htmlFor="profile-address"
              required
              className="md:col-span-2"
            >
              <textarea
                id="profile-address"
                rows={2}
                required
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Contoh: Jl. Raya Jakarta-Bogor Km. 46 No. 12, RT 02/RW 04"
                className={TEXTAREA_CLASS_NAME}
              />
            </FormField>

            <IndonesiaRegionFields
              idPrefix="profile"
              forceManual={citizenship === 'WNA'}
              province={province}
              city={city}
              district={district}
              subdistrict={subdistrict}
              required={true}
              onChange={(next) => {
                setProvince(next.province);
                setCity(next.city);
                setDistrict(next.district);
                setSubdistrict(next.subdistrict);
              }}
            />
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-[#AEBFD2] pb-3">
            <SocialGlobeIcon2D className="h-5 w-5 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-[#1E1E1E]">
                4. Media Sosial &amp; Tautan Akun (Opsional)
              </h3>
              <p className="text-xs text-[#4F5D6B]">
                Cantumkan username atau URL lengkap agar dapat diklik langsung menuju akun Anda.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SOCIAL_FIELDS.map((field) => {
              const rawVal = socialLinks[field.key];
              const resolvedUrl = normalizeSocialUrl(field.key, rawVal);
              return (
                <FormField
                  key={field.key}
                  label={field.label}
                  htmlFor={`profile-social-${field.key}`}
                  className={field.key === 'website' ? 'md:col-span-2' : undefined}
                >
                  <div className="flex items-center gap-2">
                    <input
                      id={`profile-social-${field.key}`}
                      type="text"
                      value={rawVal}
                      onChange={(event) =>
                        setSocialLinks((prev) => ({
                          ...prev,
                          [field.key]: event.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className={INPUT_CLASS_NAME}
                    />
                    {resolvedUrl ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handleOpenSocialLink(field.key, rawVal)}
                        icon={<ExternalLink className="h-3.5 w-3.5" />}
                        title={`Buka ${resolvedUrl}`}
                        className="shrink-0 px-3 text-xs"
                      >
                        Buka
                      </Button>
                    ) : null}
                  </div>
                </FormField>
              );
            })}
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={isSaving || !isOnline}
            icon={<Save className="h-4 w-4" />}
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan Biodata'}
          </Button>
        </div>
      </form>

      {savedPopup ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-saved-popup-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#9ED0AC] bg-[#E4EBF2] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#9ED0AC] bg-[#DCEFE2] px-5 py-3.5">
              <div className="flex items-center gap-2 text-[#1A6B33]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <h3 id="profile-saved-popup-title" className="text-base font-bold">
                  {savedPopup.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSavedPopup(null)}
                className="cursor-pointer rounded p-1 text-[#1A6B33] hover:bg-[#C6E6CE]"
                aria-label="Tutup notifikasi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm leading-relaxed text-[#1E1E1E]">{savedPopup.message}</p>
              <div className="flex justify-end border-t border-[#AEBFD2] pt-3.5">
                <Button type="button" variant="primary" onClick={() => setSavedPopup(null)}>
                  OK, Mengerti
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
